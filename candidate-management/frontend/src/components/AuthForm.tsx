import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AuthForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError(''); setMessage('')
    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else setMessage('Kiểm tra email để xác nhận!')
    }
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: '1rem',
    }}>
      {/* Card */}
      <div style={{
        background: 'var(--surface)', borderRadius: '20px',
        boxShadow: 'var(--shadow-lg)', width: '100%', maxWidth: '420px',
        overflow: 'hidden',
      }}>
        {/* Top bar */}
        <div style={{
          background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)',
          padding: '2rem 2rem 1.75rem',
        }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            background: 'rgba(255,255,255,0.15)', borderRadius: '999px',
            padding: '0.3rem 0.75rem', marginBottom: '1.25rem',
          }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#fff' }} />
            <span style={{ fontSize: '0.7rem', color: '#fff', letterSpacing: '0.1em', fontWeight: 600 }}>
              ATS SYSTEM
            </span>
          </div>
          <h1 style={{
            fontFamily: 'var(--font-display)', fontSize: '1.75rem',
            color: '#fff', fontWeight: 700, lineHeight: 1.2,
          }}>
            Candidate<br />Manager
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', marginTop: '0.5rem' }}>
            Hệ thống quản lý ứng viên
          </p>
        </div>

        {/* Form */}
        <div style={{ padding: '1.75rem 2rem 2rem' }}>
          {/* Tab switch */}
          <div style={{
            display: 'flex', background: 'var(--bg)',
            borderRadius: 'var(--radius-sm)', padding: '3px',
            marginBottom: '1.5rem',
          }}>
            {['Đăng nhập', 'Đăng ký'].map((tab, i) => (
              <button key={tab} onClick={() => setIsLogin(i === 0)} style={{
                flex: 1, padding: '0.55rem', border: 'none', cursor: 'pointer',
                borderRadius: 'var(--radius-xs)', fontSize: '0.85rem', fontWeight: 600,
                transition: 'var(--transition)',
                background: (i === 0) === isLogin ? 'var(--surface)' : 'transparent',
                color: (i === 0) === isLogin ? 'var(--text-primary)' : 'var(--text-hint)',
                boxShadow: (i === 0) === isLogin ? 'var(--shadow-sm)' : 'none',
              }}>
                {tab}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[
              { label: 'Email', type: 'email', val: email, set: setEmail, ph: 'you@company.com' },
              { label: 'Mật khẩu', type: 'password', val: password, set: setPassword, ph: '••••••••' },
            ].map(f => (
              <div key={f.label} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {f.label}
                </label>
                <input
                  type={f.type} value={f.val}
                  onChange={e => f.set(e.target.value)}
                  placeholder={f.ph} required
                  style={{
                    padding: '0.7rem 0.875rem',
                    border: '1.5px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.9rem', background: 'var(--surface2)',
                    color: 'var(--text-primary)', transition: 'var(--transition)',
                  }}
                />
              </div>
            ))}

            {error && (
              <div style={{
                padding: '0.65rem 0.875rem', background: 'var(--danger-light)',
                border: '1px solid #FCA5A5', borderRadius: 'var(--radius-xs)',
                fontSize: '0.8rem', color: 'var(--danger)',
              }}>
                {error}
              </div>
            )}
            {message && (
              <div style={{
                padding: '0.65rem 0.875rem', background: 'var(--success-light)',
                border: '1px solid #86EFAC', borderRadius: 'var(--radius-xs)',
                fontSize: '0.8rem', color: 'var(--success)',
              }}>
                {message}
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              padding: '0.8rem', marginTop: '0.25rem',
              background: loading ? 'var(--border)' : 'linear-gradient(135deg, #2563EB, #7C3AED)',
              color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)',
              fontSize: '0.9rem', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
              letterSpacing: '0.02em', transition: 'var(--transition)',
            }}>
              {loading ? 'Đang xử lý...' : isLogin ? 'Đăng nhập →' : 'Tạo tài khoản →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}