import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useJobRequirements } from '../hooks/useJobRequirements'

interface Recommendation {
  id: string
  full_name: string
  applied_position: string
  skills: string[]
  status: string
  resume_url?: string
  score: number
  matchedSkills: string[]
}

interface RecommendResult {
  job_title: string
  recommendations: Recommendation[]
}

const STATUS_CONFIG: Record<string, { bg: string; color: string; border: string }> = {
  New:          { bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' },
  Interviewing: { bg: '#FFFBEB', color: '#D97706', border: '#FCD34D' },
  Hired:        { bg: '#F0FDF4', color: '#16A34A', border: '#86EFAC' },
  Rejected:     { bg: '#FFF1F2', color: '#DC2626', border: '#FCA5A5' },
}

export default function RecommendPanel() {
  const { jobs } = useJobRequirements()
  const [selectedJobId, setSelectedJobId] = useState('')
  const [result, setResult] = useState<RecommendResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  const handleRecommend = async () => {
    if (!selectedJobId) return
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Chưa đăng nhập')

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/recommend?job_id=${selectedJobId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
        }
      )

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      background: 'var(--surface)', borderRadius: 'var(--radius)',
      border: '1px solid var(--border)', boxShadow: 'var(--shadow)',
      marginBottom: '1.25rem', overflow: 'hidden',
    }}>
      {/* Header — click để toggle */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', padding: '1rem 1.5rem',
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between',
          background: 'none', border: 'none',
          cursor: 'pointer', textAlign: 'left' as const,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '28px', height: '28px', borderRadius: '8px',
            background: 'linear-gradient(135deg, #7C3AED, #EC4899)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.8rem',
          }}>
            ✨
          </div>
          <div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Gợi ý ứng viên tiềm năng
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-hint)' }}>
              Top 3 ứng viên phù hợp nhất cho vị trí tuyển dụng
            </div>
          </div>
        </div>
        <span style={{ color: 'var(--text-hint)', fontSize: '0.85rem' }}>
          {open ? '▲' : '▼'}
        </span>
      </button>

      {/* Content */}
      {open && (
        <div style={{ padding: '0 1.5rem 1.5rem', borderTop: '1px solid var(--border)' }}>
          {/* Job selector */}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginTop: '1rem', marginBottom: '1rem' }}>
            <select
              style={{
                flex: 1, padding: '0.65rem 0.875rem',
                border: '1.5px solid var(--border)', borderRadius: 'var(--radius-sm)',
                fontSize: '0.875rem', background: 'var(--surface2)',
                color: 'var(--text-primary)',
              }}
              value={selectedJobId}
              onChange={e => { setSelectedJobId(e.target.value); setResult(null) }}
            >
              <option value="">-- Chọn vị trí cần tuyển --</option>
              {jobs.map(j => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>

            <button
              onClick={handleRecommend}
              disabled={!selectedJobId || loading}
              style={{
                padding: '0.65rem 1.5rem',
                background: !selectedJobId || loading
                  ? 'var(--border)'
                  : 'linear-gradient(135deg, #7C3AED, #EC4899)',
                color: '#fff', border: 'none',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.875rem', fontWeight: 700,
                cursor: !selectedJobId || loading ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap' as const,
              }}
            >
              {loading ? 'Đang tìm...' : '✨ Gợi ý'}
            </button>
          </div>

          {error && (
            <div style={{
              padding: '0.65rem 0.875rem', marginBottom: '1rem',
              background: 'var(--danger-light)', border: '1px solid #FCA5A5',
              borderRadius: 'var(--radius-xs)', fontSize: '0.8rem', color: 'var(--danger)',
            }}>
              {error}
            </div>
          )}

          {/* Results */}
          {result && (
            <div>
              <div style={{
                fontSize: '0.72rem', fontWeight: 700,
                color: 'var(--text-hint)', letterSpacing: '0.08em',
                marginBottom: '0.75rem',
              }}>
                TOP 3 ỨNG VIÊN PHÙ HỢP NHẤT — {result.job_title.toUpperCase()}
              </div>

              {result.recommendations.length === 0 ? (
                <div style={{
                  textAlign: 'center', padding: '2rem',
                  color: 'var(--text-hint)', fontSize: '0.875rem',
                  background: 'var(--surface2)', borderRadius: 'var(--radius-sm)',
                }}>
                  Chưa có ứng viên phù hợp với vị trí này
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {result.recommendations.map((r, index) => {
                    const cfg = STATUS_CONFIG[r.status] ?? { bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' }
                    const rankColors = ['#F59E0B', '#9CA3AF', '#CD7C32']
                    const rankLabels = ['🥇', '🥈', '🥉']

                    return (
                      <div key={r.id} style={{
                        display: 'flex', alignItems: 'center', gap: '1rem',
                        padding: '1rem 1.25rem',
                        background: index === 0 ? '#FFFBEB' : 'var(--surface2)',
                        borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${index === 0 ? '#FCD34D' : 'var(--border)'}`,
                      }}>
                        {/* Rank */}
                        <div style={{
                          width: '36px', height: '36px', borderRadius: '50%',
                          background: `${rankColors[index]}20`,
                          border: `2px solid ${rankColors[index]}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '1rem', flexShrink: 0,
                        }}>
                          {rankLabels[index]}
                        </div>

                        {/* Info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                              {r.full_name}
                            </span>
                            <span style={{
                              padding: '0.15rem 0.5rem',
                              background: cfg.bg, color: cfg.color,
                              border: `1px solid ${cfg.border}`,
                              borderRadius: '999px', fontSize: '0.68rem', fontWeight: 600,
                            }}>
                              {r.status}
                            </span>
                          </div>

                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                            {r.applied_position}
                          </div>

                          {/* Matched skills */}
                          <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: '0.3rem' }}>
                            {r.matchedSkills.map(s => (
                              <span key={s} style={{
                                padding: '0.15rem 0.5rem',
                                background: 'var(--success-light)',
                                border: '1px solid #86EFAC',
                                borderRadius: '999px', fontSize: '0.68rem',
                                color: 'var(--success)', fontWeight: 500,
                              }}>
                                ✓ {s}
                              </span>
                            ))}
                            {(r.skills || [])
                              .filter(s => !r.matchedSkills.map(m => m.toLowerCase()).includes(s.toLowerCase()))
                              .slice(0, 2)
                              .map(s => (
                                <span key={s} style={{
                                  padding: '0.15rem 0.5rem',
                                  background: 'var(--bg)',
                                  border: '1px solid var(--border)',
                                  borderRadius: '999px', fontSize: '0.68rem',
                                  color: 'var(--text-hint)', fontWeight: 500,
                                }}>
                                  {s}
                                </span>
                              ))
                            }
                          </div>
                        </div>

                        {/* Score + CV */}
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem', flexShrink: 0 }}>
                          <div style={{
                            fontSize: '1.25rem', fontWeight: 700,
                            color: r.score >= 70 ? 'var(--success)'
                              : r.score >= 40 ? 'var(--warning)' : 'var(--danger)',
                          }}>
                            {r.score.toFixed(0)}%
                          </div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-hint)' }}>
                            tương đồng
                          </div>
                          {r.resume_url && (
                            <a href={r.resume_url} target="_blank" rel="noreferrer" style={{
                              padding: '0.3rem 0.65rem',
                              background: 'var(--accent-light)', color: 'var(--accent)',
                              border: '1px solid #BFDBFE', borderRadius: 'var(--radius-xs)',
                              fontSize: '0.72rem', fontWeight: 600, textDecoration: 'none',
                            }}>
                              CV ↗
                            </a>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}