import { useEffect, useState } from 'react'

export default function Report({ navigate }) {
  const [reportType, setReportType] = useState('anonymous')
  const [form, setForm] = useState({ location: '', severity: 'medium', description: '', phone: '', name: '', email: '' })
  const [gpsLocation, setGpsLocation] = useState(null)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsError, setGpsError] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [authStep, setAuthStep] = useState('request')
  const [authLoading, setAuthLoading] = useState(false)
  const [sessionToken, setSessionToken] = useState('')

  useEffect(() => {
    const cached = localStorage.getItem('fireguard-session')
    if (!cached) return

    try {
      const parsed = JSON.parse(cached)
      if (parsed?.sessionToken && parsed?.expiresAt > Date.now()) {
        setPhone(parsed.phone || '')
        setSessionToken(parsed.sessionToken)
        setAuthStep('report')
        setForm((prev) => ({ ...prev, phone: parsed.phone || '' }))
      } else {
        localStorage.removeItem('fireguard-session')
      }
    } catch (err) {
      console.error(err)
    }
  }, [])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const getGPSLocation = () => {
    setGpsLoading(true)
    setGpsError('')

    if (!navigator.geolocation) {
      setGpsError('❌ Geolocation is not supported by your browser')
      setGpsLoading(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setGpsLocation({ latitude, longitude })
        setGpsError('')
        setGpsLoading(false)
      },
      (error) => {
        let errorMsg = '❌ Unable to get location. '
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMsg += 'Permission denied. Please enable location access.'
            break
          case error.POSITION_UNAVAILABLE:
            errorMsg += 'Location information is unavailable.'
            break
          case error.TIMEOUT:
            errorMsg += 'The request to get user location timed out.'
            break
          default:
            errorMsg += error.message
        }
        setGpsError(errorMsg)
        setGpsLoading(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const sendOtp = async (e) => {
    e.preventDefault()
    if (!phone.trim()) {
      setMessage('❌ Please enter your mobile number')
      return
    }

    setAuthLoading(true)
    setMessage('')
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim() })
      })
      const data = await res.json()
      if (res.ok) {
        setAuthStep('verify')
        setForm((prev) => ({ ...prev, phone: phone.trim() }))
        setMessage(`✅ OTP sent to ${phone.trim()}. Please enter the code you received.`)
        if (data.otp) {
          setMessage(`✅ Demo OTP sent to ${phone.trim()}: ${data.otp}`)
        }
      } else {
        setMessage(`❌ ${data.error || 'Unable to send OTP'}`)
      }
    } catch (err) {
      setMessage('❌ ' + err.message)
    } finally {
      setAuthLoading(false)
    }
  }

  const verifyOtp = async (e) => {
    e.preventDefault()
    if (!otp.trim()) {
      setMessage('❌ Please enter the OTP sent to your phone')
      return
    }

    setAuthLoading(true)
    setMessage('')
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), otp: otp.trim() })
      })
      const data = await res.json()
      if (res.ok) {
        const expiresAt = Date.now() + 30 * 60 * 1000
        const session = { phone: phone.trim(), sessionToken: data.session_token, expiresAt }
        localStorage.setItem('fireguard-session', JSON.stringify(session))
        setSessionToken(data.session_token)
        setAuthStep('report')
        setMessage('✅ OTP verified. You can now submit your report.')
      } else {
        setMessage(`❌ ${data.error || 'OTP verification failed'}`)
      }
    } catch (err) {
      setMessage('❌ ' + err.message)
    } finally {
      setAuthLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    try {
      const payload = {
        ...form,
        phone: phone.trim(),
        session_token: sessionToken,
        is_anonymous: reportType === 'anonymous',
        latitude: gpsLocation?.latitude,
        longitude: gpsLocation?.longitude
      }

      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(`✅ Report submitted! Tracking ID: ${data.id}`)
        setForm({ location: '', severity: 'medium', description: '', phone: '', name: '', email: '' })
        setGpsLocation(null)
        setOtp('')
        localStorage.setItem('lastTrackingId', data.id)
        setTimeout(() => navigate('track'), 1800)
      } else {
        setMessage(`❌ ${data.error || 'Error submitting report'}`)
      }
    } catch (err) {
      setMessage('❌ Error: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <section style={{ marginTop: '2rem', marginBottom: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🔥 Report a Fire</h1>
          <p style={{ color: 'var(--text-light)', fontSize: '1.1rem' }}>Verify your mobile number with OTP first, then submit the incident report.</p>
        </div>

        <div className="toggle-group" style={{ maxWidth: '600px', margin: '0 auto 2rem' }}>
          <button
            className={`toggle-btn ${reportType === 'anonymous' ? 'active' : ''}`}
            onClick={() => setReportType('anonymous')}
          >
            🔒 Anonymous Report
          </button>
          <button
            className={`toggle-btn ${reportType === 'detailed' ? 'active' : ''}`}
            onClick={() => setReportType('detailed')}
          >
            👤 Detailed Report
          </button>
        </div>

        <div className="card" style={{ padding: '2.5rem', maxWidth: '700px', margin: '0 auto', boxShadow: 'var(--shadow-lg)' }}>
          {message && (
            <div className={`alert ${message.includes('✅') ? 'alert-success' : 'alert-danger'}`} style={{ marginBottom: '1.5rem' }}>
              {message}
            </div>
          )}

          {authStep !== 'report' && (
            <div style={{ marginBottom: '2rem', padding: '1.25rem', background: '#eff6ff', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
              <p style={{ fontWeight: '700', color: '#1d4ed8', marginBottom: '0.5rem' }}>📱 Mobile Verification</p>
              {authStep === 'request' ? (
                <form onSubmit={sendOtp}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Enter your mobile number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    required
                    style={{ width: '100%', marginBottom: '1rem' }}
                  />
                  <button className="btn btn-primary" type="submit" disabled={authLoading}>
                    {authLoading ? '⏳ Sending OTP...' : '📲 Send OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={verifyOtp}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Enter OTP sent to {phone}</label>
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="6-digit OTP"
                    required
                    style={{ width: '100%', marginBottom: '1rem' }}
                  />
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button className="btn btn-primary" type="submit" disabled={authLoading}>
                      {authLoading ? '⏳ Verifying...' : '✅ Verify OTP'}
                    </button>
                    <button className="btn btn-secondary" type="button" onClick={() => setAuthStep('request')}>
                      Back
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {authStep === 'report' && (
            <form onSubmit={handleSubmit}>
              <div style={{
                padding: '1.5rem',
                background: '#fef3c7',
                borderRadius: '10px',
                border: '1px solid #fcd34d',
                marginBottom: '2rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div>
                    <p style={{ color: '#92400e', fontSize: '0.9rem', marginBottom: '0.3rem', fontWeight: '600' }}>📍 Live GPS Location</p>
                    {gpsLocation ? (
                      <p style={{ color: '#15803d', fontWeight: '700', fontSize: '1rem' }}>
                        ✅ Location captured: {gpsLocation.latitude.toFixed(6)}, {gpsLocation.longitude.toFixed(6)}
                      </p>
                    ) : (
                      <p style={{ color: '#92400e', fontSize: '0.95rem' }}>Click the button to capture your current GPS location</p>
                    )}
                  </div>
                </div>
                {gpsError && (
                  <p style={{ color: '#dc2626', fontSize: '0.9rem', marginBottom: '1rem' }}>{gpsError}</p>
                )}
                <button
                  type="button"
                  onClick={getGPSLocation}
                  disabled={gpsLoading}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: '#f59e0b',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: gpsLoading ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    fontSize: '0.95rem',
                    opacity: gpsLoading ? 0.6 : 1
                  }}
                >
                  {gpsLoading ? '⏳ Getting Location...' : '📍 Get My Location'}
                </button>
              </div>

              <div className="form-group">
                <label>📍 Fire Location *</label>
                <input
                  type="text"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Enter exact location (e.g., Whitefield, near Bangalore)"
                  required
                />
              </div>

              <div className="form-group">
                <label>⚠️ Severity Level *</label>
                <select
                  name="severity"
                  value={form.severity}
                  onChange={handleChange}
                  required
                >
                  <option value="low">Low - Small fire, controlled</option>
                  <option value="medium">Medium - Moderate fire, spreading</option>
                  <option value="high">High - Large fire, multiple buildings</option>
                  <option value="critical">Critical - Major fire, life-threatening</option>
                </select>
              </div>

              <div className="form-group">
                <label>📝 Description *</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the fire situation (e.g., location type, visible smoke, people in danger)"
                  required
                ></textarea>
              </div>

              {reportType === 'detailed' && (
                <>
                  <div className="form-group">
                    <label>👤 Your Name</label>
                    <input
                      type="text"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Your full name"
                    />
                  </div>
                  <div className="form-group">
                    <label>📧 Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="your@email.com"
                    />
                  </div>
                  <div className="form-group">
                    <label>📱 Mobile Number</label>
                    <input type="tel" value={phone} readOnly style={{ background: '#f3f4f6' }} />
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  style={{ flex: 1 }}
                >
                  {loading ? '⏳ Submitting...' : '🚨 Submit Report'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate('home')}
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  )
}
