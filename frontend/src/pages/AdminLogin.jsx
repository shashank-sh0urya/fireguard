import { useState } from 'react'

export default function AdminLogin({ navigate, onLogin }) {
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => setCredentials({ ...credentials, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      })
      const data = await res.json()
      if (res.ok) {
        // Store admin ID for GPS tracking
        if (data.admin_id) {
          localStorage.setItem('adminId', data.admin_id)
        }
        onLogin()
      } else {
        setError('Invalid username or password')
      }
    } catch (err) {
      setError('Error: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: 'calc(100vh - 200px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, rgba(15, 23, 46, 0.02) 0%, rgba(26, 40, 71, 0.02) 100%)' }}>
      <div className="container" style={{ width: '100%', maxWidth: '500px' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem', animation: 'slideDown 0.6s ease' }}>🔐</div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem', color: 'var(--primary)' }}>Admin Login</h1>
          <p style={{ color: 'var(--text-light)', fontSize: '1rem' }}>Access the FireGuard management dashboard</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="card" style={{ padding: '2.5rem', boxShadow: 'var(--shadow-lg)' }}>
            {error && (
              <div className="alert alert-danger" style={{ marginBottom: '1.5rem' }}>
                ❌ {error}
              </div>
            )}

            <div className="form-group">
              <label>👤 Username</label>
              <input 
                type="text" 
                name="username" 
                value={credentials.username} 
                onChange={handleChange} 
                placeholder="Enter your username" 
                required 
                autoFocus 
              />
            </div>

            <div className="form-group">
              <label>🔑 Password</label>
              <input 
                type="password" 
                name="password" 
                value={credentials.password} 
                onChange={handleChange} 
                placeholder="Enter your password" 
                required 
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={loading} 
              style={{ width: '100%', justifyContent: 'center', marginBottom: '1.5rem' }}
            >
              {loading ? '⏳ Logging in...' : '🔓 Login'}
            </button>

            <div style={{ padding: '1rem', background: 'var(--bg-light)', borderRadius: '10px', border: '1px solid var(--border)', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-light)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                Demo Credentials:
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text)' }}>
                <strong>Username:</strong> admin | <strong>Password:</strong> admin123
              </p>
            </div>
          </div>
        </form>

        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => navigate('home')} 
            style={{ width: '100%', justifyContent: 'center' }}
          >
            ← Back to Home
          </button>
        </div>
      </div>
    </div>
  )
}
