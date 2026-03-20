import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { JobRequirement } from '../types'

export function useJobRequirements() {
  const [jobs, setJobs] = useState<JobRequirement[]>([])

  const fetchJobs = useCallback(async () => {
    const { data } = await supabase
      .from('job_requirements')
      .select('*')
      .order('title')
    if (data) setJobs(data)
  }, [])

  useState(() => { fetchJobs() })

  return { jobs, refetch: fetchJobs }
}