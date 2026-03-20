import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS, PUT, DELETE",
};

// ============================================================
// 1. LEVENSHTEIN DISTANCE - đo độ khác biệt giữa 2 chuỗi
// ============================================================
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

// ============================================================
// 2. NORMALIZE - chuẩn hóa chuỗi (bỏ dấu tiếng Việt, lowercase)
// ============================================================
function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // bỏ dấu
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, "")
    .trim();
}

// ============================================================
// 3. N-GRAM - tạo tập n-gram từ chuỗi (bigram mặc định)
// ============================================================
function ngrams(str: string, n = 2): Set<string> {
  const result = new Set<string>();
  for (let i = 0; i <= str.length - n; i++) {
    result.add(str.slice(i, i + n));
  }
  return result;
}

// Tính Dice coefficient giữa 2 tập n-gram
function diceCoefficient(a: string, b: string): number {
  const gramsA = ngrams(a);
  const gramsB = ngrams(b);
  if (gramsA.size === 0 || gramsB.size === 0) return 0;
  let intersection = 0;
  for (const g of gramsA) {
    if (gramsB.has(g)) intersection++;
  }
  return (2 * intersection) / (gramsA.size + gramsB.size);
}

// ============================================================
// 4. FUZZY SCORE - tổng hợp nhiều thuật toán
// ============================================================
function fuzzyScore(text: string, keyword: string): number {
  const normText = normalize(text);
  const normKeyword = normalize(keyword);

  if (!normKeyword) return 0;

  // Exact match
  if (normText === normKeyword) return 100;

  // Substring match
  if (normText.includes(normKeyword)) return 90;

  // Word-level exact match (từng từ trong keyword)
  const keyWords = normKeyword.split(/\s+/).filter(Boolean);
  const textWords = normText.split(/\s+/).filter(Boolean);
  const wordMatches = keyWords.filter(kw =>
    textWords.some(tw => tw === kw || tw.includes(kw))
  );
  if (wordMatches.length === keyWords.length) return 80;
  if (wordMatches.length > 0) {
    return 60 * (wordMatches.length / keyWords.length);
  }

  // Dice coefficient (n-gram similarity)
  const diceScore = diceCoefficient(normText, normKeyword) * 70;
  if (diceScore > 30) return diceScore;

  // Levenshtein similarity
  const dist = levenshtein(normText, normKeyword);
  const maxLen = Math.max(normText.length, normKeyword.length);
  const levScore = maxLen > 0 ? (1 - dist / maxLen) * 50 : 0;

  return Math.max(diceScore, levScore);
}

// ============================================================
// 5. MULTI-FIELD WEIGHTED SCORE
// ============================================================
function scoreCandidate(
  candidate: Record<string, unknown>,
  keyword: string,
  skillFilter = ""  // thêm tham số này
): number {
  if (!keyword.trim() && !skillFilter) return 100

  const nameScore = fuzzyScore(candidate.full_name as string, keyword)
  const positionScore = fuzzyScore(candidate.applied_position as string, keyword)
  const skillScore = Math.max(
    0,
    ...((candidate.skills as string[]) || []).map(s => fuzzyScore(s, keyword || skillFilter))
  )

  // Nếu có skill filter riêng → chỉ tính skill score
  if (skillFilter && !keyword) {
    return skillScore
  }

  // CASE 1: Skill match tốt > 60 → skill dominant
  if (skillScore > 60) {
    return (skillScore * 0.7) + (nameScore * 0.2) + (positionScore * 0.1)
  }

  // CASE 2: Keyword ngắn ≤6, không match name/position → boost skill
  if (keyword.length <= 6 && nameScore < 30 && positionScore < 30) {
    return (skillScore * 0.6) + (nameScore * 0.25) + (positionScore * 0.15)
  }

  // CASE 3: Bình thường
  return (nameScore * 0.5) + (positionScore * 0.35) + (skillScore * 0.15)
}

// ============================================================
// MAIN HANDLER
// ============================================================
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization")!;
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const url = new URL(req.url);
    const keyword  = url.searchParams.get("keyword") ?? "";
    const status   = url.searchParams.get("status") ?? "";
    const position = url.searchParams.get("position") ?? "";
    const skill    = url.searchParams.get("skill") ?? "";
    const dateFrom = url.searchParams.get("date_from") ?? "";
    const dateTo   = url.searchParams.get("date_to") ?? "";
    const sortBy   = url.searchParams.get("sort_by") ?? "relevance";
    const order    = url.searchParams.get("order") ?? "desc";
    const cursor   = url.searchParams.get("cursor") ?? null;
    const limit    = Math.min(parseInt(url.searchParams.get("limit") ?? "10"), 50);

    // Build DB query với cursor-based pagination
    let query = supabase
      .from("candidates")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit + 1);

    if (cursor) query = query.lt("created_at", cursor);
    if (status) query = query.eq("status", status);
    if (position) query = query.ilike("applied_position", `%${position}%`);
    if (skill)    query = query.contains("skills", JSON.stringify([skill])) 
    if (dateFrom) query = query.gte("created_at", dateFrom);
    if (dateTo)   query = query.lte("created_at", dateTo);

    const { data: candidates, error } = await query;
    if (error) throw error;

    // Cursor pagination
    const hasMore = candidates.length > limit;
    const results = hasMore ? candidates.slice(0, limit) : candidates;
    const nextCursor = hasMore ? results[results.length - 1].created_at : null;

    // Tính relevance score cho từng candidate
    const scored = results.map((c) => ({
      ...c,
      relevanceScore: scoreCandidate(c, keyword, skill),
    }));

    // Lọc theo threshold nếu có keyword
    const filtered = keyword.trim()
      ? scored.filter((c) => c.relevanceScore > 15)
      : scored;

    // Sort thông minh
    const sorted = filtered.sort((a, b) => {
      if (sortBy === "relevance" || keyword.trim()) {
        return b.relevanceScore - a.relevanceScore;
      }
      if (sortBy === "matching_score") {
        return order === "desc"
          ? b.matching_score - a.matching_score
          : a.matching_score - b.matching_score;
      }
      if (sortBy === "created_at") {
        return order === "desc"
          ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          : new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === "full_name") {
        return order === "desc"
          ? b.full_name.localeCompare(a.full_name)
          : a.full_name.localeCompare(b.full_name);
      }
      return 0;
    });

    return new Response(
      JSON.stringify({
        data: sorted,
        hasMore,
        nextCursor,
        total: sorted.length,
        keyword,
        algorithms: ["levenshtein", "dice-coefficient", "ngram", "multi-field-weighted"],
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});