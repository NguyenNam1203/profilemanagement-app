import { useEffect, useState, useRef } from "react";
import { supabase } from "./lib/supabase";
import type { Session } from "@supabase/supabase-js";
import AuthForm from "./components/AuthForm";
import AddCandidateForm from "./components/AddCandidateForm";
import CandidateList from "./components/CandidateList";
import RecommendPanel from './components/RecommendPanel'
import SearchBar from "./components/SearchBar";
import AnalyticsPanel from "./components/AnalyticsPanel";
import { useCandidates } from "./hooks/useCandidates";
import { useFilterOptions } from "./hooks/useFilterOptions";
import type { Candidate } from "./types";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [showForm, setShowForm] = useState(false);

  const {
    candidates,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    refetch,
    search,
    removeCandidate,
    updateCandidate,
  } = useCandidates();
  const { positions, skills, refetch: refetchOptions } = useFilterOptions();

  // Ref để gọi refetch của AnalyticsPanel từ App
  const analyticsRefetchRef = useRef<(() => void) | null>(null);

  // Thêm state lưu current filters
  const [activeFilters, setActiveFilters] = useState<any>({});
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");

  const handleFilter = (filters: any) => {
    const merged = { ...activeFilters, ...filters };
    setActiveFilters(merged);
    search({ ...merged, sortBy, order: sortOrder });
  };

  const handleSortBy = (newSortBy: string) => {
    setSortBy(newSortBy);
    search({ ...activeFilters, sortBy: newSortBy, order: sortOrder });
  };

  const handleSortOrder = () => {
    const newOrder = sortOrder === "desc" ? "asc" : "desc";
    setSortOrder(newOrder);
    search({ ...activeFilters, sortBy, order: newOrder });
  };

  // Auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  // 1 Realtime channel duy nhất cho toàn app
  useEffect(() => {
    const channel = supabase
      .channel("app-global")
      // INSERT → refetch list + options + analytics
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "candidates",
        },
        () => {
          refetch();
          refetchOptions();
          analyticsRefetchRef.current?.();
        },
      )
      // UPDATE → chỉ update analytics (list đã update local rồi)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "candidates",
        },
        (payload) => {
          analyticsRefetchRef.current?.();
          // Update local state từ payload thay vì refetch
          updateCandidate(payload.new.id, payload.new as Partial<Candidate>);
        },
      )
      // DELETE → chỉ update analytics + filter options (list đã xóa local rồi)
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "candidates",
        },
        (payload) => {
          analyticsRefetchRef.current?.();
          refetchOptions();
          // Xóa local từ payload
          removeCandidate(payload.old.id);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetch, refetchOptions, updateCandidate, removeCandidate]);

  const handleSuccess = () => {
    refetch();
    refetchOptions();
    analyticsRefetchRef.current?.();
    setShowForm(false);
  };

  if (!session) return <AuthForm />;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      {/* Header */}
      <header
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
          padding: "0 2rem",
          height: "60px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          zIndex: 100,
          boxShadow: "var(--shadow-sm)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <div
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "8px",
              background: "linear-gradient(135deg, #2563EB, #7C3AED)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{ color: "#fff", fontSize: "0.8rem", fontWeight: 700 }}
            >
              C
            </span>
          </div>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1rem",
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            CandidateOS
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.35rem 0.75rem",
              background: "var(--bg)",
              borderRadius: "999px",
              border: "1px solid var(--border)",
            }}
          >
            <div
              style={{
                width: "20px",
                height: "20px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #2563EB, #7C3AED)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.6rem",
                color: "#fff",
                fontWeight: 700,
              }}
            >
              {session.user.email?.[0].toUpperCase()}
            </div>
            <span
              style={{
                fontSize: "0.78rem",
                color: "var(--text-secondary)",
                maxWidth: "160px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {session.user.email}
            </span>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            style={{
              padding: "0.5rem 1rem",
              background: showForm
                ? "var(--bg)"
                : "linear-gradient(135deg, #2563EB, #7C3AED)",
              color: showForm ? "var(--text-secondary)" : "#fff",
              border: showForm ? "1px solid var(--border)" : "none",
              borderRadius: "var(--radius-sm)",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "var(--transition)",
            }}
          >
            {showForm ? "✕ Đóng" : "+ Thêm ứng viên"}
          </button>

          <button
            onClick={() => supabase.auth.signOut()}
            style={{
              padding: "0.5rem 0.875rem",
              background: "transparent",
              color: "var(--text-hint)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              fontSize: "0.8rem",
              cursor: "pointer",
            }}
          >
            Đăng xuất
          </button>
        </div>
      </header>

      <main
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
          padding: "1.75rem 1.5rem",
        }}
      >
        <AnalyticsPanel refetchRef={analyticsRefetchRef} />

        {showForm && <AddCandidateForm onSuccess={handleSuccess} />}
        <RecommendPanel />
        <SearchBar
          onFilter={handleFilter}
          positions={positions}
          skills={skills}
        />

        {/* Sort bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            marginBottom: "1rem",
            padding: "0 0.25rem",
          }}
        >
          <span
            style={{
              fontSize: "0.75rem",
              color: "var(--text-hint)",
              fontWeight: 600,
              letterSpacing: "0.06em",
            }}
          >
            SẮP XẾP
          </span>
          {[
            { val: "created_at", label: "Ngày nộp" },
            { val: "matching_score", label: "Match score" },
            { val: "full_name", label: "Tên A-Z" },
          ].map((opt) => (
            <button
              key={opt.val}
              onClick={() => handleSortBy(opt.val)}
              style={{
                padding: "0.35rem 0.875rem",
                background:
                  sortBy === opt.val ? "var(--accent)" : "var(--surface)",
                color: sortBy === opt.val ? "#fff" : "var(--text-secondary)",
                border: sortBy === opt.val ? "none" : "1px solid var(--border)",
                borderRadius: "999px",
                fontSize: "0.78rem",
                fontWeight: 500,
                cursor: "pointer",
                transition: "var(--transition)",
              }}
            >
              {opt.label}
            </button>
          ))}
          <button
            onClick={handleSortOrder}
            style={{
              padding: "0.35rem 0.75rem",
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "999px",
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              cursor: "pointer",
              marginLeft: "auto",
            }}
          >
            {sortOrder === "desc" ? "↓ Giảm dần" : "↑ Tăng dần"}
          </button>
        </div>

        {loading ? (
          <div
            style={{
              textAlign: "center",
              padding: "4rem",
              color: "var(--text-hint)",
            }}
          >
            <div
              style={{
                width: "32px",
                height: "32px",
                border: "3px solid var(--border)",
                borderTopColor: "var(--accent)",
                borderRadius: "50%",
                margin: "0 auto 1rem",
                animation: "spin 0.8s linear infinite",
              }}
            />
            <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
            <div style={{ fontSize: "0.8rem", letterSpacing: "0.08em" }}>
              Đang tải...
            </div>
          </div>
        ) : (
          <>
            <CandidateList
              candidates={candidates}
              hasMore={hasMore}
              onLoadMore={loadMore}
              onUpdate={() => analyticsRefetchRef.current?.()}
              onRemove={removeCandidate}
              onStatusChange={(id, status) =>
                updateCandidate(id, { status: status as Candidate["status"] })
              }
              currentUserId={session.user.id}
            />
            {/* Loading more indicator — không unmount CandidateList */}
            {loadingMore && (
              <div
                style={{
                  textAlign: "center",
                  padding: "1rem",
                  color: "var(--text-hint)",
                }}
              >
                <div
                  style={{
                    width: "20px",
                    height: "20px",
                    border: "2px solid var(--border)",
                    borderTopColor: "var(--accent)",
                    borderRadius: "50%",
                    margin: "0 auto",
                    animation: "spin 0.8s linear infinite",
                  }}
                />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
