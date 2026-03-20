import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS, PUT, DELETE",
}

function normalizePosition(pos: string): string {
  let p = pos.trim()

  // Bước 1: Chuẩn hóa khoảng trắng và dấu đặc biệt
  p = p.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ')

  // Bước 2: Lowercase toàn bộ để dễ xử lý
  const lower = p.toLowerCase()

  // Bước 3: Map các pattern về chuẩn (xử lý trước Title Case)
  const patterns: [RegExp, string][] = [
    // Frontend variations
    [/^front\s*end(\s+dev(eloper)?)?$/, 'Frontend Developer'],
    [/^frontend(\s+dev(eloper)?)?$/,    'Frontend Developer'],
    [/^fe(\s+dev(eloper)?)?$/,          'Frontend Developer'],

    // Backend variations
    [/^back\s*end(\s+dev(eloper)?)?$/, 'Backend Developer'],
    [/^backend(\s+dev(eloper)?)?$/,    'Backend Developer'],
    [/^be(\s+dev(eloper)?)?$/,         'Backend Developer'],

    // Fullstack variations
    [/^full\s*stack(\s+dev(eloper)?)?$/, 'Full Stack Developer'],
    [/^fullstack(\s+dev(eloper)?)?$/,    'Full Stack Developer'],
    [/^fs(\s+dev(eloper)?)?$/,           'Full Stack Developer'],

    // Mobile variations
    [/^mobile(\s+dev(eloper)?)?$/, 'Mobile Developer'],
    [/^android(\s+dev(eloper)?)?$/, 'Android Developer'],
    [/^ios(\s+dev(eloper)?)?$/, 'iOS Developer'],

    // DevOps variations
    [/^devops(\s+eng(ineer)?)?$/, 'DevOps Engineer'],
    [/^dev\s*ops(\s+eng(ineer)?)?$/, 'DevOps Engineer'],

    // UI/UX variations
    [/^ui\s*\/?\s*ux(\s+design(er)?)?$/, 'UI/UX Designer'],
    [/^ui(\s+design(er)?)?$/, 'UI Designer'],
    [/^ux(\s+design(er)?)?$/, 'UX Designer'],

    // QA variations
    [/^qa(\s+eng(ineer)?)?$/, 'QA Engineer'],
    [/^quality\s+assurance(\s+eng(ineer)?)?$/, 'QA Engineer'],
    [/^tester?$/, 'QA Engineer'],

    // Data variations
    [/^data\s+eng(ineer)?$/, 'Data Engineer'],
    [/^data\s+sci(entist)?$/, 'Data Scientist'],
    [/^data\s+analyst?$/, 'Data Analyst'],

    // AI/ML variations
    [/^(ai|ml)(\s+eng(ineer)?)?$/, 'AI/ML Engineer'],
    [/^machine\s+learning(\s+eng(ineer)?)?$/, 'AI/ML Engineer'],
  ]

  // Kiểm tra pattern match
  for (const [pattern, normalized] of patterns) {
    if (pattern.test(lower)) return normalized
  }

  // Bước 4: Không match pattern → Title Case thông minh
  return p
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
    // Fix từ viết tắt sau Title Case
    .replace(/\bUi\b/g, 'UI')
    .replace(/\bUx\b/g, 'UX')
    .replace(/\bQa\b/g, 'QA')
    .replace(/\bSeo\b/g, 'SEO')
    .replace(/\bApi\b/g, 'API')
    .replace(/\bSql\b/g, 'SQL')
    .replace(/\bCss\b/g, 'CSS')
    .replace(/\bHtml\b/g, 'HTML')
    .replace(/\bDevops\b/g, 'DevOps')
    .replace(/\bIos\b/g, 'iOS')
    .replace(/\bAi\b/g, 'AI')
    .replace(/\bMl\b/g, 'ML')
    .replace(/\bSre\b/g, 'SRE')
    .replace(/\bDba\b/g, 'DBA')
    // Fix ghép từ sau Title Case
    .replace(/Front\s+End/g, 'Frontend')
    .replace(/Back\s+End/g, 'Backend')
    .replace(/Full\s+Stack/g, 'Full Stack')
}

function normalizeSkill(skill: string): string {
  const s = skill.trim()
  const lower = s.toLowerCase().replace(/[\s.-]/g, '')

  // Map các skill phổ biến về chuẩn
  const skillMap: Record<string, string> = {
    // JavaScript ecosystem
    'javascript': 'JavaScript',
    'js': 'JavaScript',
    'typescript': 'TypeScript',
    'ts': 'TypeScript',
    'nodejs': 'NodeJS',
    'nodej': 'NodeJS',
    'node': 'NodeJS',
    'reactjs': 'React',
    'react': 'React',
    'nextjs': 'NextJS',
    'next': 'NextJS',
    'vuejs': 'VueJS',
    'vue': 'VueJS',
    'nuxtjs': 'NuxtJS',
    'nuxt': 'NuxtJS',
    'angularjs': 'Angular',
    'angular': 'Angular',
    'expressjs': 'ExpressJS',
    'express': 'ExpressJS',
    'nestjs': 'NestJS',
    'nest': 'NestJS',

    // CSS
    'css': 'CSS',
    'css3': 'CSS3',
    'html': 'HTML',
    'html5': 'HTML5',
    'htmlcss': 'HTML/CSS',
    'tailwind': 'Tailwind CSS',
    'tailwindcss': 'Tailwind CSS',
    'bootstrap': 'Bootstrap',
    'sass': 'SASS',
    'scss': 'SCSS',

    // Backend languages
    'python': 'Python',
    'java': 'Java',
    'golang': 'Go',
    'go': 'Go',
    'rust': 'Rust',
    'php': 'PHP',
    'ruby': 'Ruby',
    'csharp': 'C#',
    'c#': 'C#',
    'dotnet': '.NET',
    'net': '.NET',
    'kotlin': 'Kotlin',
    'swift': 'Swift',

    // Database
    'mysql': 'MySQL',
    'postgresql': 'PostgreSQL',
    'postgres': 'PostgreSQL',
    'mongodb': 'MongoDB',
    'mongo': 'MongoDB',
    'redis': 'Redis',
    'sqlite': 'SQLite',
    'sql': 'SQL',
    'nosql': 'NoSQL',
    'firebase': 'Firebase',
    'supabase': 'Supabase',

    // DevOps & Cloud
    'docker': 'Docker',
    'kubernetes': 'Kubernetes',
    'k8s': 'Kubernetes',
    'aws': 'AWS',
    'gcp': 'GCP',
    'azure': 'Azure',
    'cicd': 'CI/CD',
    'git': 'Git',
    'github': 'GitHub',
    'gitlab': 'GitLab',
    'linux': 'Linux',
    'nginx': 'Nginx',

    // AI/ML
    'machinelearning': 'Machine Learning',
    'ml': 'Machine Learning',
    'deeplearning': 'Deep Learning',
    'dl': 'Deep Learning',
    'tensorflow': 'TensorFlow',
    'pytorch': 'PyTorch',

    // Mobile
    'reactnative': 'React Native',
    'flutter': 'Flutter',
    'android': 'Android',
    'ios': 'iOS',

    // Others
    'graphql': 'GraphQL',
    'restapi': 'REST API',
    'rest': 'REST API',
    'websocket': 'WebSocket',
    'microservices': 'Microservices',
    'agile': 'Agile',
    'scrum': 'Scrum',
    'figma': 'Figma',
  }

  // Kiểm tra trong map
  if (skillMap[lower]) return skillMap[lower]

  // Không có trong map → Title Case
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function normalizeSkills(skills: string[]): string[] {
  return [...new Set( // Dedup sau khi normalize
    skills
      .map(s => normalizeSkill(s))
      .filter(Boolean)
  )]
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: corsHeaders
    })
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization")!;
    const { data: { user }, error: authError } = await createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    ).auth.getUser(authHeader.replace("Bearer ", ""));

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { full_name, applied_position, status, resume_url, skills, job_id } = await req.json();

    if (!full_name?.trim()) {
      return new Response(JSON.stringify({ error: "full_name is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!applied_position?.trim()) {
      return new Response(JSON.stringify({ error: "applied_position is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let matching_score = 0;
    if (job_id && skills?.length > 0) {
      const { data: job } = await supabase
        .from("job_requirements")
        .select("required_skills")
        .eq("id", job_id)
        .single();

      if (job?.required_skills?.length > 0) {
        const candidateSkills = skills.map((s: string) => s.toLowerCase());
        const requiredSkills = job.required_skills.map((s: string) => s.toLowerCase());
        const matched = candidateSkills.filter((s: string) => requiredSkills.includes(s));
        matching_score = (matched.length / requiredSkills.length) * 100;
      }
    }

    const { data, error } = await supabase
      .from("candidates")
      .insert({
        user_id: user.id,
        full_name: full_name.trim(),
        applied_position: normalizePosition(applied_position),
        skills: normalizeSkills(skills ?? []),
        status: status ?? "New",
        resume_url: resume_url ?? null,
        job_id: job_id ?? null,
        matching_score,
      })
      .select()
      .single();

    if (error) throw error;

    return new Response(JSON.stringify({ data }), {
      status: 201,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});