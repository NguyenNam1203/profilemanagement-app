import { useAnalytics } from '../hooks/useAnalytics'
import type { Analytics } from '../types'

const STATUS_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  New:          { bg: 'var(--accent-light)',  color: 'var(--accent)',  border: '#BFDBFE' },
  Interviewing: { bg: 'var(--warning-light)', color: 'var(--warning)', border: '#FCD34D' },
  Hired:        { bg: 'var(--success-light)', color: 'var(--success)', border: '#86EFAC' },
  Rejected:     { bg: 'var(--danger-light)',  color: 'var(--danger)',  border: '#FCA5A5' },
}

interface Props {
  refetchRef: React.MutableRefObject<(() => void) | null>
}

export default function AnalyticsPanel({ refetchRef }: Props) {
  const { data, refetch } = useAnalytics()

  // Đăng ký refetch lên App để App gọi khi Realtime trigger
  refetchRef.current = refetch

  if (!data) return null

  const stats = [
    { label: 'Tổng ứng viên',    value: data.total,             icon: '👥', gradient: 'linear-gradient(135deg, #2563EB, #7C3AED)' },
    { label: 'Mới trong 7 ngày', value: data.recentCandidates,  icon: '🆕', gradient: 'linear-gradient(135deg, #059669, #10B981)' },
    ...data.top3Positions.map((p, i) => ({
      label: p.position, value: p.count,
      icon: ['🥇','🥈','🥉'][i],
      gradient: 'linear-gradient(135deg, #D97706, #F59E0B)',
    })),
  ]

  return (
    <div style={{ marginBottom: '1.75rem' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: '0.875rem', marginBottom: '0.875rem',
      }}>
        {stats.map((s, i) => (
          <div key={i} style={{
            background: 'var(--surface)', borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow)', padding: '1.1rem 1.25rem',
            display: 'flex', alignItems: 'center', gap: '0.875rem',
            border: '1px solid var(--border)',
          }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '10px',
              background: s.gradient, display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              fontSize: '1.1rem', flexShrink: 0,
            }}>
              {s.icon}
            </div>
            <div>
              <div style={{
                fontSize: '1.5rem', fontWeight: 700,
                fontFamily: 'var(--font-display)', lineHeight: 1,
              }}>
                {s.value}
              </div>
              <div style={{
                fontSize: '0.72rem', color: 'var(--text-hint)',
                marginTop: '0.2rem', fontWeight: 500,
              }}>
                {s.label}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{
        background: 'var(--surface)', borderRadius: 'var(--radius)',
        boxShadow: 'var(--shadow)', padding: '1rem 1.25rem',
        border: '1px solid var(--border)',
        display: 'flex', gap: '1rem',
        flexWrap: 'wrap' as const, alignItems: 'center',
      }}>
        <span style={{
          fontSize: '0.72rem', fontWeight: 600,
          color: 'var(--text-hint)', letterSpacing: '0.08em',
        }}>
          PHÂN BỐ TRẠNG THÁI
        </span>
        {data.statusRatio.map(s => {
          const cfg = STATUS_COLORS[s.status] ?? {
            bg: 'var(--bg)', color: 'var(--text-secondary)', border: 'var(--border)'
          }
          return (
            <div key={s.status} style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.3rem 0.75rem',
              background: cfg.bg, border: `1px solid ${cfg.border}`,
              borderRadius: '999px',
            }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: cfg.color }}>
                {s.status}
              </span>
              <span style={{ fontSize: '0.78rem', color: cfg.color, opacity: 0.8 }}>
                {s.count} ({s.percentage}%)
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}