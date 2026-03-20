import { useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import type { Candidate } from "../types";

interface Filters {
  keyword?: string;
  status?: string;
  position?: string;
  skill?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  order?: string;
}

interface Cursor {
  value: string; // giá trị của field đang sort
  id: string;
}

export function useCandidates() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [currentFilters, setCurrentFilters] = useState<Filters>({
    sortBy: "created_at",
    order: "desc",
  });

  const fetchCandidates = useCallback(
    async (filters: Filters, nextCursor?: Cursor | null, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setLoading(false);
        setLoadingMore(false);
        return;
      }

      const LIMIT = 10;
      const ascending = filters.order === "asc";
      const sortBy = filters.sortBy || "created_at";

      // Map sortBy sang column thực trong DB
      // Map sortBy sang column thực trong DB
      const sortField =
        sortBy === "matching_score" ? "matching_score" : "created_at";
      // full_name sort client-side nên DB vẫn dùng created_at

      let query = supabase
        .from("candidates")
        .select("*")
        .order(sortField, {
          ascending: sortBy === "full_name" ? true : ascending,
        })
        .order("id", { ascending: false })
        .limit(LIMIT + 1);

      // Composite cursor theo sort field hiện tại
      if (nextCursor) {
        if (ascending) {
          query = query.or(
            `${sortField}.gt.${nextCursor.value},` +
              `and(${sortField}.eq.${nextCursor.value},id.lt.${nextCursor.id})`,
          );
        } else {
          query = query.or(
            `${sortField}.lt.${nextCursor.value},` +
              `and(${sortField}.eq.${nextCursor.value},id.lt.${nextCursor.id})`,
          );
        }
      }

      // Apply filters
      if (filters.status) query = query.eq("status", filters.status);
      if (filters.position)
        query = query.ilike("applied_position", `%${filters.position}%`);
      if (filters.skill)
        query = query.contains("skills", JSON.stringify([filters.skill]));
      if (filters.dateFrom) query = query.gte("created_at", filters.dateFrom);
      if (filters.dateTo) query = query.lte("created_at", filters.dateTo);

      const { data, error } = await query;
      if (error || !data) {
        setLoading(false);
        setLoadingMore(false);
        return;
      }

      const hasNextPage = data.length > LIMIT;
      const results = hasNextPage ? data.slice(0, LIMIT) : data;

      // Cursor mới dựa trên sort field
      const newCursor: Cursor | null = hasNextPage
        ? {
            value: String(
              results[results.length - 1][sortField as keyof Candidate] ?? "",
            ),
            id: results[results.length - 1].id,
          }
        : null;

      // Keyword search client-side
      let finalResults = results;
      if (sortBy === "full_name") {
        finalResults = [...results].sort((a, b) => {
          const nameA = a.full_name.split(" ").pop() ?? a.full_name;
          const nameB = b.full_name.split(" ").pop() ?? b.full_name;
          const normA = nameA
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/đ/g, "d");
          const normB = nameB
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/đ/g, "d");
          return ascending
            ? normA.localeCompare(normB)
            : normB.localeCompare(normA);
        });
      }
      if (filters.keyword?.trim()) {
        const kw = filters.keyword
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/đ/g, "d");

        finalResults = results
          .map((c) => {
            const normName = c.full_name
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/đ/g, "d");
            const normPos = c.applied_position
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/đ/g, "d");
            const skillMatch = (c.skills || []).some((s: string) =>
              s.toLowerCase().includes(kw),
            );
            const score = normName.includes(kw)
              ? 80
              : normPos.includes(kw)
                ? 70
                : skillMatch
                  ? 60
                  : 0;
            return { ...c, _score: score };
          })
          .filter((c) => c._score > 0)
          .sort((a, b) => b._score - a._score);
      }

      if (append) {
        setCandidates((prev) => {
          const existingIds = new Set(prev.map((c) => c.id));
          return [
            ...prev,
            ...finalResults.filter((c) => !existingIds.has(c.id)),
          ];
        });
      } else {
        setCandidates(finalResults);
      }

      setHasMore(hasNextPage);
      setCursor(newCursor);
      setLoading(false);
      setLoadingMore(false);
    },
    [],
  );

  const search = useCallback(
    (filters: Filters) => {
      setCurrentFilters(filters);
      setCursor(null);
      fetchCandidates(filters, null, false);
    },
    [fetchCandidates],
  );

  const refetch = useCallback(() => {
    setCursor(null);
    fetchCandidates(currentFilters, null, false);
  }, [fetchCandidates, currentFilters]);

  const loadMore = useCallback(() => {
    if (cursor && hasMore) {
      fetchCandidates(currentFilters, cursor, true);
    }
  }, [cursor, hasMore, currentFilters, fetchCandidates]);

  const removeCandidate = useCallback((id: string) => {
    setCandidates((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const updateCandidate = useCallback(
    (id: string, update: Partial<Candidate>) => {
      setCandidates((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...update } : c)),
      );
    },
    [],
  );

  useState(() => {
    fetchCandidates({ sortBy: "created_at", order: "desc" });
  });

  return {
    candidates,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    refetch,
    search,
    removeCandidate,
    updateCandidate,
  };
}
