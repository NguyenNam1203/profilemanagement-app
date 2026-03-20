import { useState, useRef, useMemo } from "react";
import { supabase } from "../lib/supabase";
import { useFilterOptions } from "../hooks/useFilterOptions";
import { useJobRequirements } from "../hooks/useJobRequirements";

interface Props {
  onSuccess: () => void;
}

interface FileStatus {
  name: string;
  progress: number;
  status: "waiting" | "uploading" | "done" | "error";
  url?: string;
  error?: string;
}

async function uploadWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  max: number,
  onProgress?: (index: number, result: T | { error: string }) => void,
): Promise<(T | { error: string })[]> {
  const results: (T | { error: string })[] = [];
  let index = 0;
  async function worker() {
    while (index < tasks.length) {
      const i = index++;
      try {
        const result = await tasks[i]();
        results[i] = result;
        onProgress?.(i, result);
      } catch (err: any) {
        results[i] = { error: err.message };
        onProgress?.(i, { error: err.message });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(max, tasks.length) }, worker));
  return results;
}

function normalizeSkill(s: string): string {
  return s.toLowerCase().replace(/[\s.\-_]/g, "");
}

function calcMatchingScore(candidateSkills: string[], requiredSkills: string[]): number {
  if (!requiredSkills.length) return 0;
  const normCandidate = candidateSkills.map(normalizeSkill);
  const normRequired = requiredSkills.map(normalizeSkill);
  const matched = normRequired.filter((r) => normCandidate.includes(r));
  return Math.round((matched.length / normRequired.length) * 100);
}

function Combobox({
  value, onChange, options, placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);

  const filtered = options.filter((o) =>
    o.toLowerCase().includes(query.toLowerCase()),
  );

  const select = (val: string) => {
    setQuery(val); onChange(val); setOpen(false);
  };

  return (
    <div style={{ position: "relative" }}>
      <input
        style={inp}
        value={query}
        placeholder={placeholder}
        onChange={(e) => { setQuery(e.target.value); onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0,
          background: "var(--surface)", border: "1.5px solid var(--accent)",
          borderRadius: "var(--radius-sm)", boxShadow: "var(--shadow-lg)",
          zIndex: 100, maxHeight: "200px", overflowY: "auto",
        }}>
          {filtered.length > 0 ? (
            filtered.map((opt) => (
              <div key={opt} onMouseDown={() => select(opt)} style={{
                padding: "0.65rem 0.875rem", cursor: "pointer", fontSize: "0.875rem",
                color: opt === value ? "var(--accent)" : "var(--text-primary)",
                background: opt === value ? "var(--accent-light)" : "transparent",
                fontWeight: opt === value ? 600 : 400,
              }}>
                {opt}
              </div>
            ))
          ) : (
            <div style={{ padding: "0.65rem 0.875rem", fontSize: "0.8rem", color: "var(--text-hint)", fontStyle: "italic" }}>
              Vị trí mới: "<strong>{query}</strong>"
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const MAX_CONCURRENT = 3;

export default function AddCandidateForm({ onSuccess }: Props) {
  const [fullName, setFullName] = useState("");
  const [position, setPosition] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const { positions } = useFilterOptions();
  const { jobs } = useJobRequirements();

  const skillsArray = useMemo(
    () => skillsInput.split(",").map((s) => s.trim()).filter(Boolean),
    [skillsInput],
  );

  // Tự động tìm job requirement khớp với vị trí ứng tuyển
  const matchedJob = useMemo(() => {
    if (!position.trim()) return null;
    return jobs.find(
      (j) => normalizeSkill(j.title) === normalizeSkill(position)
    ) ?? null;
  }, [jobs, position]);

  // Tính matching score realtime
  const previewScore = useMemo(() => {
    if (!matchedJob || !skillsArray.length) return null;
    return calcMatchingScore(skillsArray, matchedJob.required_skills);
  }, [matchedJob, skillsArray]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setSelectedFiles(selected);
    setFileStatuses(selected.map((f) => ({ name: f.name, progress: 0, status: "waiting" as const })));
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setFileStatuses((prev) => prev.filter((_, i) => i !== index));
  };

  const updateFileStatus = (index: number, update: Partial<FileStatus>) => {
    setFileStatuses((prev) => prev.map((f, i) => (i === index ? { ...f, ...update } : f)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Chưa đăng nhập");

      let resume_url = "";

      if (selectedFiles.length > 0) {
        setFileStatuses(selectedFiles.map((f) => ({ name: f.name, progress: 0, status: "waiting" as const })));

        const tasks = selectedFiles.map((file, i) => async () => {
          updateFileStatus(i, { status: "uploading", progress: 10 });
          const path = `${session.user.id}/${Date.now()}_${file.name}`;

          const progressInterval = setInterval(() => {
            setFileStatuses((prev) => prev.map((f, idx) => {
              if (idx !== i || f.status !== "uploading") return f;
              return { ...f, progress: Math.min(f.progress + Math.random() * 20, 85) };
            }));
          }, 300);

          try {
            const { error: uploadError } = await supabase.storage
              .from("resumes").upload(path, file, { upsert: true });
            clearInterval(progressInterval);
            if (uploadError) throw uploadError;
            const { data: urlData } = supabase.storage.from("resumes").getPublicUrl(path);
            updateFileStatus(i, { status: "done", progress: 100, url: urlData.publicUrl });
            return urlData.publicUrl;
          } catch (err) {
            clearInterval(progressInterval);
            throw err;
          }
        });

        const results = await uploadWithConcurrency(tasks, MAX_CONCURRENT, (i, result) => {
          if (result && typeof result === "object" && "error" in result) {
            updateFileStatus(i, { status: "error", error: (result as { error: string }).error });
          }
        });

        const successUrls = results.filter((r) => typeof r === "string") as string[];
        if (successUrls.length === 0) throw new Error("Tất cả file upload thất bại");
        resume_url = successUrls[0];

        const failCount = results.filter((r) => r && typeof r === "object" && "error" in r).length;
        if (failCount > 0) setError(`${failCount}/${selectedFiles.length} file thất bại`);
      }

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/add-candidate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            full_name: fullName,
            applied_position: position,
            skills: skillsArray,
            resume_url,
            job_id: matchedJob?.id ?? null,
          }),
        },
      );

      const result = await res.json();
      if (!res.ok) throw new Error(result.error);

      setFullName(""); setPosition(""); setSkillsInput("");
      setFileStatuses([]); setSelectedFiles([]);
      if (fileRef.current) fileRef.current.value = "";
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const doneCount = fileStatuses.filter((f) => f.status === "done").length;
  const errorCount = fileStatuses.filter((f) => f.status === "error").length;
  const isUploading = fileStatuses.some((f) => f.status === "uploading");

  return (
    <div style={{
      background: "var(--surface)", borderRadius: "var(--radius)",
      border: "1px solid var(--border)", boxShadow: "var(--shadow)",
      padding: "1.5rem", marginBottom: "1.25rem",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
        <div style={{ width: "6px", height: "24px", borderRadius: "3px", background: "linear-gradient(135deg, #2563EB, #7C3AED)" }} />
        <h3 style={{ fontSize: "0.95rem", fontWeight: 700 }}>Thêm hồ sơ ứng viên</h3>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <Field label="HỌ TÊN *">
            <input style={inp} placeholder="Nguyễn Văn A"
              value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </Field>

          <Field label="VỊ TRÍ ỨNG TUYỂN *">
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <div style={{ flex: 1 }}>
                <Combobox
                  value={position} onChange={setPosition}
                  options={positions} placeholder="Frontend Developer..."
                />
              </div>
              {/* Matching score badge — hiện ngay khi tìm được job tương ứng */}
              {previewScore !== null && (
                <div style={{
                  padding: "0.45rem 0.75rem", borderRadius: "var(--radius-sm)",
                  background: previewScore >= 70 ? "var(--success-light)"
                    : previewScore >= 40 ? "var(--warning-light)" : "var(--danger-light)",
                  border: `1px solid ${previewScore >= 70 ? "#86EFAC"
                    : previewScore >= 40 ? "#FCD34D" : "#FCA5A5"}`,
                  fontSize: "0.8rem", fontWeight: 700, whiteSpace: "nowrap" as const,
                  color: previewScore >= 70 ? "var(--success)"
                    : previewScore >= 40 ? "var(--warning)" : "var(--danger)",
                  flexShrink: 0,
                }}>
                  {previewScore}% match
                </div>
              )}
            </div>

            {/* Required skills highlight */}
            {matchedJob && (
              <div style={{ marginTop: "0.5rem", display: "flex", flexWrap: "wrap" as const, gap: "0.3rem" }}>
                {matchedJob.required_skills.map((s) => {
                  const isMatched = skillsArray.map(normalizeSkill).includes(normalizeSkill(s));
                  return (
                    <span key={s} style={{
                      padding: "0.2rem 0.6rem", borderRadius: "999px",
                      fontSize: "0.72rem", fontWeight: 500, transition: "var(--transition)",
                      background: isMatched ? "var(--success-light)" : "var(--bg)",
                      border: `1px solid ${isMatched ? "#86EFAC" : "var(--border)"}`,
                      color: isMatched ? "var(--success)" : "var(--text-hint)",
                    }}>
                      {isMatched ? "✓ " : ""}{s}
                    </span>
                  );
                })}
              </div>
            )}
          </Field>
        </div>

        <Field label="KỸ NĂNG">
          <input style={inp} placeholder="React, TypeScript, Node.js..."
            value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} />
        </Field>

        <Field label={`CV / HỒ SƠ (tối đa ${MAX_CONCURRENT} file cùng lúc)`}>
          <input ref={fileRef} style={{ ...inp, cursor: "pointer" }}
            type="file" accept=".pdf,.doc,.docx" multiple onChange={handleFileChange} />
        </Field>

        {fileStatuses.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <div style={{
              display: "flex", justifyContent: "space-between",
              fontSize: "0.72rem", color: "var(--text-hint)", fontWeight: 600, letterSpacing: "0.08em",
            }}>
              <span>
                FILES ĐÃ CHỌN ({MAX_CONCURRENT} file song song)
                {isUploading && ` · ${doneCount}/${fileStatuses.length} xong`}
                {errorCount > 0 && ` · ${errorCount} lỗi`}
              </span>
              {!isUploading && !loading && (
                <button type="button" onClick={() => {
                  setFileStatuses([]); setSelectedFiles([]);
                  if (fileRef.current) fileRef.current.value = "";
                }} style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: "0.72rem", fontWeight: 600 }}>
                  Xóa tất cả
                </button>
              )}
            </div>

            {fileStatuses.map((f, i) => (
              <div key={i} style={{
                borderRadius: "var(--radius-xs)",
                border: `1px solid ${f.status === "done" ? "#86EFAC" : f.status === "error" ? "#FCA5A5" : f.status === "uploading" ? "#BFDBFE" : "var(--border)"}`,
                overflow: "hidden",
                background: f.status === "done" ? "var(--success-light)" : f.status === "error" ? "var(--danger-light)" : f.status === "uploading" ? "var(--accent-light)" : "var(--surface2)",
              }}>
                <div style={{
                  height: "3px",
                  background: f.status === "done" ? "#16A34A" : f.status === "error" ? "#DC2626" : "#2563EB",
                  width: `${f.progress}%`, transition: "width 0.3s ease",
                }} />
                <div style={{ padding: "0.4rem 0.75rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{
                    fontSize: "0.8rem", fontWeight: 500, flex: 1,
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    color: f.status === "done" ? "var(--success)" : f.status === "error" ? "var(--danger)" : f.status === "uploading" ? "var(--accent)" : "var(--text-secondary)",
                  }}>
                    {f.name}
                  </span>
                  <span style={{
                    fontSize: "0.75rem", fontWeight: 600, flexShrink: 0,
                    color: f.status === "done" ? "var(--success)" : f.status === "error" ? "var(--danger)" : f.status === "uploading" ? "var(--accent)" : "var(--text-hint)",
                  }}>
                    {f.status === "waiting" ? "Chờ..." : f.status === "uploading" ? `${Math.round(f.progress)}%` : f.status === "done" ? "✓ Xong" : "✗ Lỗi"}
                  </span>
                  {f.status === "waiting" && (
                    <button type="button" onClick={() => removeFile(i)} style={{
                      background: "none", border: "1px solid var(--border)", borderRadius: "4px",
                      color: "var(--text-hint)", cursor: "pointer", fontSize: "0.72rem",
                      padding: "0.1rem 0.4rem", flexShrink: 0, transition: "var(--transition)",
                    }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#FCA5A5"; e.currentTarget.style.color = "var(--danger)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--text-hint)"; }}
                    >✕</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div style={{ padding: "0.6rem 0.875rem", background: "var(--warning-light)", border: "1px solid #FCD34D", borderRadius: "var(--radius-xs)", fontSize: "0.8rem", color: "var(--warning)" }}>
            {error}
          </div>
        )}

        <button type="submit" disabled={loading || isUploading} style={{
          padding: "0.75rem", alignSelf: "flex-start", minWidth: "160px",
          background: loading || isUploading ? "var(--border)" : "linear-gradient(135deg, #2563EB, #7C3AED)",
          color: "#fff", border: "none", borderRadius: "var(--radius-sm)",
          fontSize: "0.85rem", fontWeight: 700,
          cursor: loading || isUploading ? "not-allowed" : "pointer",
        }}>
          {isUploading ? `Đang upload ${doneCount}/${fileStatuses.length}...` : loading ? "Đang xử lý..." : "Thêm ứng viên →"}
        </button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
      <label style={{ fontSize: "0.68rem", fontWeight: 700, color: "var(--text-hint)", letterSpacing: "0.1em" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

const inp: React.CSSProperties = {
  padding: "0.65rem 0.875rem",
  border: "1.5px solid var(--border)",
  borderRadius: "var(--radius-sm)",
  fontSize: "0.875rem",
  background: "var(--surface2)",
  color: "var(--text-primary)",
  transition: "var(--transition)",
  width: "100%",
};