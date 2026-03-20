import { useState } from 'react'

interface Filters {
  keyword: string; status: string; position: string
  skill: string; dateFrom: string; dateTo: string
}

interface Props {
  onFilter: (f: Filters) => void
  positions: string[]
  skills: string[]
}

export default function SearchBar({ onFilter, positions, skills }: Props) {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [position, setPosition] = useState('')
  const [skill, setSkill] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const go = () => onFilter({ keyword, status, position, skill, dateFrom, dateTo })
  const reset = () => {
    setKeyword(''); setStatus(''); setPosition('')
    setSkill(''); setDateFrom(''); setDateTo('')
    onFilter({ keyword:'', status:'', position:'', skill:'', dateFrom:'', dateTo:'' })
  }

  return (
    <div style={card}>
      <input
        style={searchInput}
        placeholder="🔍  Tìm kiếm tên, vị trí, skill..."
        value={keyword}
        onChange={e => setKeyword(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && go()}
      />

      <div style={row}>
        {[
          { label: 'TRẠNG THÁI', el:
            <select style={sel} value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">Tất cả</option>
              {['New','Interviewing','Hired','Rejected'].map(s => <option key={s}>{s}</option>)}
            </select>
          },
          { label: 'VỊ TRÍ', el:
            <select style={sel} value={position} onChange={e => setPosition(e.target.value)}>
              <option value="">Tất cả vị trí</option>
              {positions.map(p => <option key={p}>{p}</option>)}
            </select>
          },
          { label: 'KỸ NĂNG', el:
            <select style={sel} value={skill} onChange={e => setSkill(e.target.value)}>
              <option value="">Tất cả skill</option>
              {skills.map(s => <option key={s}>{s}</option>)}
            </select>
          },
          { label: 'TỪ NGÀY', el:
            <input style={sel} type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          },
          { label: 'ĐẾN NGÀY', el:
            <input style={sel} type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          },
        ].map(({ label, el }) => (
          <div key={label} style={group}>
            <span style={labelStyle}>{label}</span>
            {el}
          </div>
        ))}

        <div style={{ ...group, justifyContent: 'flex-end' }}>
          <span style={{ ...labelStyle, opacity: 0 }}>.</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button style={btnPrimary} onClick={go}>Tìm</button>
            <button style={btnGhost} onClick={reset}>Reset</button>
          </div>
        </div>
      </div>
    </div>
  )
}

const card: React.CSSProperties = {
  background: 'var(--surface)', borderRadius: 'var(--radius)',
  boxShadow: 'var(--shadow)', padding: '1.5rem',
  marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem',
}
const searchInput: React.CSSProperties = {
  width: '100%', padding: '0.875rem 1.25rem',
  border: '1.5px solid var(--border)', borderRadius: 'var(--radius-sm)',
  fontSize: '0.95rem', background: 'var(--bg)',
  color: 'var(--text-primary)', transition: 'var(--transition)',
}
const row: React.CSSProperties = {
  display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end',
}
const group: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1, minWidth: '130px',
}
const labelStyle: React.CSSProperties = {
  fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-hint)',
  letterSpacing: '0.1em',
}
const sel: React.CSSProperties = {
  padding: '0.6rem 0.75rem', border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)', fontSize: '0.85rem',
  background: 'var(--surface)', color: 'var(--text-primary)',
  cursor: 'pointer', width: '100%', transition: 'var(--transition)',
}
const btnPrimary: React.CSSProperties = {
  padding: '0.6rem 1.5rem', background: 'var(--text-primary)',
  color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)',
  fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer',
  letterSpacing: '0.03em', transition: 'var(--transition)',
}
const btnGhost: React.CSSProperties = {
  padding: '0.6rem 1rem', background: 'transparent',
  border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
  fontSize: '0.85rem', color: 'var(--text-secondary)', cursor: 'pointer',
}