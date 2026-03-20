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

    const url = new URL(req.url);
    const job_id = url.searchParams.get("job_id");

    if (!job_id) {
      return new Response(JSON.stringify({ error: "job_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Lấy job requirements
    const { data: job, error: jobError } = await supabase
      .from("job_requirements")
      .select("required_skills, title")
      .eq("id", job_id)
      .single();

    if (jobError || !job) {
      return new Response(JSON.stringify({ error: "Job not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Lấy tất cả candidates có skills
    const { data: candidates, error } = await supabase
      .from("candidates")
      .select("id, full_name, applied_position, skills, status, resume_url")
      .not("skills", "eq", "[]");

    if (error) throw error;

    const requiredSkills = job.required_skills.map((s: string) => s.toLowerCase());

    // Tính score cho từng candidate
    const scored = candidates
      .map((c) => {
        const candidateSkills = (c.skills as string[]).map((s) => s.toLowerCase());
        const matched = candidateSkills.filter((s) => requiredSkills.includes(s));

        // Jaccard similarity: matched / union
        const union = new Set([...candidateSkills, ...requiredSkills]).size;
        const jaccardScore = union > 0 ? (matched.length / union) * 100 : 0;

        // Bonus nếu applied_position trùng với job title
        const positionBonus = c.applied_position.toLowerCase().includes(
          job.title.toLowerCase()
        ) ? 10 : 0;

        return {
          ...c,
          score: Math.min(100, jaccardScore + positionBonus),
          matchedSkills: matched,
        };
      })
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return new Response(
      JSON.stringify({ job_title: job.title, recommendations: scored }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});