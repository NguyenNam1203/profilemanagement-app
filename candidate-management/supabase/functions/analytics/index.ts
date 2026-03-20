import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS, PUT, DELETE",
}
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { 
      status: 200,
      headers: corsHeaders 
    })
  }
  try {
    const authHeader = req.headers.get("Authorization")!;
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Lấy tất cả candidates của user (RLS tự filter)
    const { data: candidates, error } = await supabase
      .from("candidates")
      .select("status, applied_position, created_at");

    if (error) throw error;

    const total = candidates.length;

    // Tỷ lệ từng status
    const statusCount: Record<string, number> = {};
    for (const c of candidates) {
      statusCount[c.status] = (statusCount[c.status] ?? 0) + 1;
    }
    const statusRatio = Object.entries(statusCount).map(([status, count]) => ({
      status,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    }));

    // Top 3 vị trí nhiều ứng viên nhất
    const positionCount: Record<string, number> = {};
    for (const c of candidates) {
      positionCount[c.applied_position] = (positionCount[c.applied_position] ?? 0) + 1;
    }
    const top3Positions = Object.entries(positionCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([position, count]) => ({ position, count }));

    // Ứng viên mới trong 7 ngày
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentCandidates = candidates.filter(
      (c) => new Date(c.created_at) >= sevenDaysAgo
    ).length;

    return new Response(
      JSON.stringify({ total, statusRatio, top3Positions, recentCandidates }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});