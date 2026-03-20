export interface Candidate {
    id: string
    user_id: string
    job_id?: string
    full_name: string
    applied_position: string
    status: 'New' | 'Interviewing' | 'Hired' | 'Rejected'
    resume_url?: string
    skills: string[]
    matching_score: number
    created_at: string
  }
  
  export interface JobRequirement {
    id: string
    user_id: string
    title: string
    required_skills: string[]
    created_at: string
  }
  
  export interface Analytics {
    total: number
    statusRatio: { status: string; count: number; percentage: number }[]
    top3Positions: { position: string; count: number }[]
    recentCandidates: number
  }

  