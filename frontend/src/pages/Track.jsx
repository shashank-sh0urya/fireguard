import { useEffect, useState } from 'react'

export default function Track({ navigate }) {
  const [searchId, setSearchId] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [incident, setIncident] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [adminLocations, setAdminLocations] = useState([])

  useEffect(() => {
    const cachedId = localStorage.getItem('lastTrackingId')
    if (cachedId) setSearchId(cachedId)
  }, [])

  useEffect(() => {
    if (!incident) return

    const loadLocations = async () => {
      try {
        const res = await fetch('/api/admin/locations')
        if (res.ok) {
          const data = await res.json()
          setAdminLocations(data)
        }
      } catch (err) {
        console.error(err)
      }
    }

    loadLocations()
    const interval = setInterval(loadLocations, 10000)
    return () => clearInterval(interval)
  }, [incident])

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchId.trim() || !otp.trim()) {
      setError('Please enter the incident ID and OTP')
      return
    }

    setLoading(true)
    setError('')
    setIncident(null)

    try {
      const res = await fetch('/api/track/incident', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incident_id: searchId.trim().toUpperCase(),
          phone: phone.trim(),
          otp: otp.trim()
        })
      })
      const data = await res.json()
      if (res.ok) {
        setIncident(data.incident)
        setAdminLocations(data.admin_locations || [])
        localStorage.setItem('lastTrackingId', searchId.trim().toUpperCase())
      } else {
        setError(data.error || 'Tracking access denied')
      }
    } catch (err) {
      setError('Error searching: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const openGoogleMaps = (latitude, longitude) => {
    window.open(`https://www.google.com/maps?q=${latitude},${longitude}`, '_blank')
  }

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📋 Track Your Report</h1>
        <p style={{ color: 'var(--text-light)', fontSize: '1.1rem' }}>Enter your tracking ID and OTP to follow the incident and any live rescue updates.</p>
      </div>

      <form onSubmit={handleSearch} style={{ maxWidth: '700px', margin: '0 auto 2rem' }}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <input
            type="text"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value.toUpperCase())}
            placeholder="Enter tracking ID (e.g., FG-0001)"
            style={{ padding: '1rem', borderRadius: '10px', border: '1.5px solid var(--border)', fontSize: '1rem' }}
            autoFocus
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number (optional)"
            style={{ padding: '1rem', borderRadius: '10px', border: '1.5px solid var(--border)', fontSize: '1rem' }}
          />
          <input
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="OTP received during verification"
            style={{ padding: '1rem', borderRadius: '10px', border: '1.5px solid var(--border)', fontSize: '1rem' }}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? '⏳ Searching...' : '🔍 Track Incident'}
          </button>
        </div>
      </form>

      {error && (
        <div className="alert alert-danger" style={{ maxWidth: '700px', margin: '0 auto 2rem' }}>
          ❌ {error}
        </div>
      )}

      {incident && (
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div className="card" style={{ padding: '2.5rem', boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '2px solid var(--border)' }}>
              <div>
                <h2 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.8rem' }}>
                  Incident {incident.id}
                </h2>
                <p style={{ color: 'var(--text-light)', fontSize: '1rem' }}>📍 {incident.location}</p>
              </div>
              <span
                className={`badge badge-${incident.status}`}
                style={{ fontSize: '1rem', padding: '0.8rem 1.5rem', fontWeight: '700' }}
              >
                {incident.status?.toUpperCase()}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '2rem', marginBottom: '2rem' }}>
              <div>
                <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginBottom: '0.3rem', fontWeight: '600' }}>🕐 Reported At</p>
                <p style={{ fontWeight: '700', fontSize: '1.1rem', color: 'var(--text)' }}>{incident.reported_at || 'N/A'}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginBottom: '0.3rem', fontWeight: '600' }}>⚠️ Severity</p>
                <p style={{ fontWeight: '700', fontSize: '1.1rem', color: 'var(--accent)' }}>
                  {incident.severity?.toUpperCase()}
                </p>
              </div>
            </div>

            {incident.latitude && incident.longitude ? (
              <div style={{ marginBottom: '2rem', padding: '1.5rem', background: '#ecfdf5', borderRadius: '10px', border: '2px solid #86efac' }}>
                <p style={{ color: '#15803d', fontSize: '0.9rem', marginBottom: '0.8rem', fontWeight: '700' }}>📍 Incident GPS Coordinates</p>
                <div style={{ color: '#15803d', marginBottom: '1rem' }}>
                  <p style={{ marginBottom: '0.5rem', fontFamily: 'monospace' }}>
                    <strong>Latitude:</strong> {incident.latitude.toFixed(6)}
                  </p>
                  <p style={{ marginBottom: '0.5rem', fontFamily: 'monospace' }}>
                    <strong>Longitude:</strong> {incident.longitude.toFixed(6)}
                  </p>
                </div>
                <button
                  onClick={() => openGoogleMaps(incident.latitude, incident.longitude)}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '0.95rem'
                  }}
                >
                  🗺️ View on Google Maps
                </button>
              </div>
            ) : (
              <div style={{ marginBottom: '2rem', padding: '1.5rem', background: '#fef3c7', borderRadius: '10px', border: '1px solid #fcd34d' }}>
                <p style={{ color: '#92400e', fontSize: '0.9rem', marginBottom: 0, fontWeight: '600' }}>
                  📍 GPS location data not available for this incident
                </p>
              </div>
            )}

            <div style={{ marginBottom: '2rem', padding: '1.5rem', background: '#fef3c7', borderRadius: '10px', border: '1px solid #fcd34d' }}>
              <p style={{ color: '#92400e', fontSize: '0.9rem', marginBottom: '0.8rem', fontWeight: '700' }}>🚒 Live Rescue Team Tracking</p>
              {adminLocations.length > 0 ? (
                <div>
                  {adminLocations.slice(0, 5).map((location) => (
                    <div key={location.id} style={{ marginBottom: '0.7rem', padding: '0.75rem', background: 'white', borderRadius: '8px' }}>
                      <strong>{location.username || 'Rescue Team'}</strong>
                      <div style={{ color: '#92400e', fontSize: '0.95rem' }}>
                        {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ marginBottom: 0, color: '#92400e' }}>No live rescue team coordinates are available yet.</p>
              )}
            </div>

            <div style={{ marginBottom: '2rem', padding: '1.5rem', background: 'var(--bg-light)', borderRadius: '10px', border: '1px solid var(--border)' }}>
              <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginBottom: '0.5rem', fontWeight: '600' }}>📝 Description</p>
              <p style={{ fontWeight: '500', lineHeight: '1.6', color: 'var(--text)' }}>{incident.description}</p>
            </div>

            {!incident.is_anonymous && (
              <div style={{ marginBottom: '2rem', padding: '1.5rem', background: '#dbeafe', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                <p style={{ color: '#1e40af', fontSize: '0.9rem', marginBottom: '0.8rem', fontWeight: '700' }}>👤 Reporter Information</p>
                <div style={{ color: '#1e40af' }}>
                  <p style={{ marginBottom: '0.5rem' }}><strong>Name:</strong> {incident.name || 'Not provided'}</p>
                  <p style={{ marginBottom: '0.5rem' }}><strong>Phone:</strong> {incident.phone || 'Not provided'}</p>
                  <p><strong>Email:</strong> {incident.email || 'Not provided'}</p>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setSearchId('')
                  setPhone('')
                  setOtp('')
                  setIncident(null)
                  setAdminLocations([])
                }}
                style={{ flex: 1, justifyContent: 'center' }}
              >
                🔍 Search Another
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('home')}
                style={{ flex: 1, justifyContent: 'center' }}
              >
                🏠 Back to Home
              </button>
            </div>
          </div>
        </div>
      )}

      {!incident && !error && !loading && (
        <div style={{ textAlign: 'center', padding: '3rem', background: 'white', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: 'var(--shadow)', maxWidth: '700px', margin: '0 auto' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
          <p style={{ color: 'var(--text-light)', fontSize: '1.1rem', marginBottom: '1rem' }}>
            Use your tracking ID and OTP to view live status updates.
          </p>
          <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>
            The tracking ID is shared after your report is submitted.
          </p>
        </div>
      )}
    </div>
  )
}
