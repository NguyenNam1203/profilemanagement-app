import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useFilterOptions() {
  const [positions, setPositions] = useState<string[]>([])
  const [skills, setSkills] = useState<string[]>([])

  const refetch = useCallback(async () => {
    // Lấy positions từ job_requirements thay vì candidates
    const { data: jobs } = await supabase
      .from('job_requirements')
      .select('title')
      .order('title')

    if (jobs) {
      const uniquePositions = [...new Set(jobs.map(j => j.title))]
      setPositions(uniquePositions)
    }

    // Skills vẫn lấy từ candidates
    const { data: candidates } = await supabase
      .from('candidates')
      .select('skills')

    if (candidates) {
      const skillSet = new Set<string>()
      candidates.forEach(c => {
        (c.skills || []).forEach((s: string) => skillSet.add(s))
      })
      setSkills([...skillSet].sort())
    }
  }, [])

  useState(() => { refetch() })

  return { positions, skills, refetch }
}