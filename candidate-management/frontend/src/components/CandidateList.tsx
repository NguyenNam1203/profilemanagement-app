import { useState, useRef, useEffect } from "react";
import { supabase } from "../lib/supabase";
import type { Candidate } from "../types";

interface Props {
  candidates: Candidate[];
  hasMore: boolean;
  onLoadMore: () => void;
  onUpdate: () => void;
  onRemove: (id: string) => void;
  onStatusChange: (id: string, status: string) => void;
  currentUserId: string;
}

const STATUS_CONFIG: Record<
  string,
  { bg: string; color: string; border: string }
> = {
  New: { bg: "#EFF6FF", color: "#2563EB", border: "#BFDBFE" },
  Interviewing: { bg: "#FFFBEB", color: "#D97706", border: "#FCD34D" },
  Hired: { bg: "#F0FDF4", color: "#16A34A", border: "#86EFAC" },
  Rejected: { bg: "#FFF1F2", color: "#DC2626", border: "#FCA5A5" },
};

export default function CandidateList({
  candidates,
  hasMore,
  onLoadMore,
  onUpdate,
  onRemove,
  onStatusChange,
  currentUserId,
}: Props) {
  const [updating, setUpdating] = useState<string | null>(null);
  const scrollRef = useRef<number>(0);
  const isLoadingMore = useRef(false);

  useEffect(() => {
    if (isLoadingMore.current) {
      window.scrollTo({ top: scrollRef.current, behavior: "instant" });
      isLoadingMore.current = false;
    }
  }, [candidates]);

  const handleLoadMore = () => {
    scrollRef.current = window.scrollY;
    isLoadingMore.current = true;
    onLoadMore();
  };

  const updateStatus = async (id: string, status: string) => {
    setUpdating(id);
    onStatusChange(id, status);
    await supabase.from("candidates").update({ status }).eq("id", id);
    setUpdating(null);
    onUpdate();
  };

  const deleteCandidate = async (id: string) => {
    if (!confirm("Xóa ứng viên này?")) return;
    onRemove(id);
    await supabase.from("candidates").delete().eq("id", id);
  };

  if (candidates.length === 0) {
    return (
      <div
        style={{
          textAlign: "center",
          padding: "5rem 2rem",
          background: "var(--surface)",
          borderRadius: "var(--radius)",
          border: "1px dashed var(--border)",
        }}
      >
        <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>📋</div>
        <div
          style={{
            fontWeight: 600,
            color: "var(--text-primary)",
            marginBottom: "0.4rem",
          }}
        >
          Chưa có ứng viên nào
        </div>
        <div style={{ fontSize: "0.875rem", color: "var(--text-hint)" }}>
          Nhấn "+ Thêm ứng viên" để bắt đầu
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1.5fr 1fr 1.5fr auto",
          gap: "1rem",
          padding: "0.6rem 1.25rem",
          marginBottom: "0.5rem",
        }}
      >
        {["Ứng viên", "Vị trí", "Trạng thái", "Kỹ năng", "Thao tác"].map(
          (h) => (
            <span
              key={h}
              style={{
                fontSize: "0.68rem",
                fontWeight: 700,
                color: "var(--text-hint)",
                letterSpacing: "0.08em",
                textTransform: "uppercase" as const,
              }}
            >
              {h}
            </span>
          ),
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {candidates.map((c) => {
          const isOwner = c.user_id === currentUserId;
          const cfg = STATUS_CONFIG[c.status] ?? {
            bg: "#F1F5F9",
            color: "#475569",
            border: "#CBD5E1",
          };

          return (
            <div
              key={c.id}
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 1.5fr 1fr 1.5fr auto",
                gap: "1rem",
                alignItems: "center",
                background: isOwner ? "var(--surface)" : "var(--surface2)",
                borderRadius: "var(--radius)",
                padding: "1rem 1.25rem",
                border: "1px solid var(--border)",
                borderLeft: `3px solid ${isOwner ? "var(--accent)" : "#FCD34D"}`,
                boxShadow: "var(--shadow-sm)",
                transition: "var(--transition)",
                opacity: isOwner ? 1 : 0.9,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = "var(--shadow)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = "var(--shadow-sm)";
              }}
            >
              {/* Name + date + owner badge */}
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    marginBottom: "0.2rem",
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                    {c.full_name}
                  </span>
                  {!isOwner && (
                    <span
                      style={{
                        fontSize: "0.62rem",
                        fontWeight: 600,
                        padding: "0.1rem 0.45rem",
                        borderRadius: "999px",
                        background: "var(--warning-light)",
                        border: "1px solid #FCD34D",
                        color: "var(--warning)",
                        whiteSpace: "nowrap" as const,
                      }}
                    >
                      HR khác
                    </span>
                  )}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-hint)" }}>
                  {new Date(c.created_at).toLocaleDateString("vi-VN")}
                  {c.matching_score > 0 && (
                    <span
                      style={{
                        marginLeft: "0.5rem",
                        color: "var(--accent)",
                        fontWeight: 600,
                      }}
                    >
                      {c.matching_score.toFixed(0)}% match
                    </span>
                  )}
                </div>
              </div>

              {/* Position */}
              <div
                style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
              >
                {c.applied_position}
              </div>

              {/* Status */}
              <div>
                {isOwner ? (
                  <select
                    value={c.status}
                    disabled={updating === c.id}
                    onChange={(e) => updateStatus(c.id, e.target.value)}
                    style={{
                      padding: "0.35rem 0.5rem",
                      background: cfg.bg,
                      color: cfg.color,
                      border: `1px solid ${cfg.border}`,
                      borderRadius: "999px",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      appearance: "none" as const,
                      textAlign: "center" as const,
                    }}
                  >
                    {["New", "Interviewing", "Hired", "Rejected"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                ) : (
                  // Dùng cùng style với select nhưng disabled hoàn toàn
                  <select
                    value={c.status}
                    disabled
                    style={{
                      padding: "0.35rem 0.5rem",
                      background: cfg.bg,
                      color: cfg.color,
                      border: `1px solid ${cfg.border}`,
                      borderRadius: "999px",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      cursor: "not-allowed",
                      appearance: "none" as const,
                      textAlign: "center" as const,
                      opacity: 1,
                    }}
                  >
                    {["New", "Interviewing", "Hired", "Rejected"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Skills */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap" as const,
                  gap: "0.3rem",
                }}
              >
                {(c.skills || []).slice(0, 3).map((s) => (
                  <span
                    key={s}
                    style={{
                      padding: "0.2rem 0.5rem",
                      background: "var(--bg)",
                      border: "1px solid var(--border)",
                      borderRadius: "999px",
                      fontSize: "0.7rem",
                      color: "var(--text-secondary)",
                      fontWeight: 500,
                    }}
                  >
                    {s}
                  </span>
                ))}
                {c.skills?.length > 3 && (
                  <span
                    style={{
                      fontSize: "0.7rem",
                      color: "var(--text-hint)",
                      alignSelf: "center",
                    }}
                  >
                    +{c.skills.length - 3}
                  </span>
                )}
              </div>

              {/* Actions */}
              <div
                style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}
              >
                {c.resume_url && (
                  <a
                    href={c.resume_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: "0.4rem 0.75rem",
                      background: "var(--accent-light)",
                      color: "var(--accent)",
                      border: "1px solid #BFDBFE",
                      borderRadius: "var(--radius-xs)",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      textDecoration: "none",
                      whiteSpace: "nowrap" as const,
                    }}
                  >
                    CV ↗
                  </a>
                )}

                {isOwner ? (
                  <button
                    onClick={() => deleteCandidate(c.id)}
                    style={{
                      padding: "0.4rem 0.6rem",
                      background: "transparent",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-xs)",
                      cursor: "pointer",
                      fontSize: "0.8rem",
                      color: "var(--text-hint)",
                      transition: "var(--transition)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "var(--danger-light)";
                      e.currentTarget.style.borderColor = "#FCA5A5";
                      e.currentTarget.style.color = "var(--danger)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.borderColor = "var(--border)";
                      e.currentTarget.style.color = "var(--text-hint)";
                    }}
                  >
                    🗑
                  </button>
                ) : (
                  <div style={{ width: "32px" }} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {hasMore && (
        <button
          onClick={handleLoadMore}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            margin: "1.5rem auto 0",
            padding: "0.65rem 2rem",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            cursor: "pointer",
            fontSize: "0.85rem",
            color: "var(--text-secondary)",
            fontWeight: 500,
          }}
        >
          Tải thêm ↓
        </button>
      )}
    </div>
  );
}
