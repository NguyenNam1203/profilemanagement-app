import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Analytics } from '../types'

export function useAnalytics() {
  const [data, setData] = useState<Analytics | null>(null)

  const refetch = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    const res = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analytics`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({})
      }
    )
    const json = await res.json()
    setData(json)
  }, [])

  // Fetch lần đầu
  useState(() => { refetch() })

  return { data, refetch }
}