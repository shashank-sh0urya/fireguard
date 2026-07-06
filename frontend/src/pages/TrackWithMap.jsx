import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export default function TrackWithMap({ navigate }) {
  const [searchId, setSearchId] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [incident, setIncident] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [adminLocations, setAdminLocations] = useState([])
  
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markersRef = useRef({})
  const fireStations = [
    { name: 'Fire Station - Whitefield', lat: 12.9698, lng: 77.7499 },
    { name: 'Fire Station - Koramangala', lat: 12.9352, lng: 77.6245 },
    { name: 'Fire Station - Indiranagar', lat: 12.9716, lng: 77.6412 },
    { name: 'Fire Station - Jayanagar', lat: 12.9352, lng: 77.5945 },
    { name: 'Fire Station - Malleswaram', lat: 13.0012, lng: 77.5945 },
    { name: 'Fire Station - Bannerghatta', lat: 12.8352, lng: 77.5845 },
    { name: 'Fire Station - Shivajinagar', lat: 12.9716, lng: 77.5745 },
    { name: 'Fire Station - Marathahalli', lat: 12.9516, lng: 77.6945 }
  ]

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
          updateMapMarkers(data)
        }
      } catch (err) {
        console.error(err)
      }
    }

    loadLocations()
    const interval = setInterval(loadLocations, 5000)
    return () => clearInterval(interval)
  }, [incident])

  const initMap = () => {
    if (mapInstanceRef.current) return

    const map = L.map(mapRef.current).setView([12.9716, 77.5946], 13)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map)

    // Add fire stations
    fireStations.forEach((station) => {
      L.marker([station.lat, station.lng], {
        title: station.name,
        icon: L.icon({
          iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCAzMiA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICAKICAGIFBHDGF0aD0iTTE2IDAgQzEwLjQ3NzEgMCA2IDE0LjQ3NzEgNiAyN0M2IDQxLjI1NzEgMTYgNDggMTYgNDhDMTYgNDggMjYgNDEuMjU3MSAyNiAyN0MyNiAxNC40NzcxIDIxLjUyMjkgMCAyNSAwWiIgZmlsbD0iI2RjMjYyNiIgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utd2lkdGg9IjIiLz4KICAKICAGIFBHDGF0aD0iTTEyIDI0SDE4TDE4IDMySDEySiIgZmlsbD0iI2ZmZmZmZiIvPgogIApFUEVDVCB4PSI4IiB5PSIyMCIgd2lkdGg9IjE2IiBoZWlnaHQ9IjEyIiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmZmZmYiIHN0cm9rZS13aWR0aD0iMiIvPgogIApFUEVDVCB4PSIxMCIgeT0iOCIgd2lkdGg9IjEyIiBoZWlnaHQ9IjgiIGZpbGw9IiNmZmZmZmYiIHN0cm9rZT0iI2ZmZmZmZiIgc3Ryb2tlLXdpZHRoPSIyIi8+Cjwvc3ZnPg==',
          iconSize: [32, 48],
          iconAnchor: [16, 48],
          popupAnchor: [0, -48]
        })
      }).bindPopup(
        `<strong>🚒 ${station.name}</strong><br>📍 ${station.lat.toFixed(4)}, ${station.lng.toFixed(4)}`
      ).addTo(map)
    })

    mapInstanceRef.current = map
  }

  const updateMapMarkers = (locations) => {
    if (!mapInstanceRef.current) return

    locations.slice(0, 5).forEach((location) => {
      const markerId = `admin-${location.admin_id}`
      const latLng = [location.latitude, location.longitude]

      if (markersRef.current[markerId]) {
        markersRef.current[markerId].setLatLng(latLng)
      } else {
        const marker = L.marker(latLng, {
          title: location.username || 'Rescue Team',
          icon: L.icon({
            iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICAKICAGIDXYZWN0IHdpZHRoPSIzMiIgaGVpZ2h0PSIzMiIgcng9IjgiIGZpbGw9IiNlZjU2MzYiLz4KICAKICAGIDXJAXJJBGUGY3g9IjE2IiBjeT0iOSIgcj0iMyIgZmlsbD0id2hpdGUiLz4KICAKICAGIDXWYXROIGQ9Ik0xNiAxNEMxNiAxNCAxMiAxNyAxMiAyMEMxMiAyMi43NjE0IDEzLjc5MDkgMjUgMTYgMjVDMTguMjA5MSAyNSAyMCAyMi43NjE0IDIwIDIwQzIwIDE3IDEwIDE0IDE0IDE0WiIgZmlsbD0id2hpdGUiLz4KPC9zdmc+',
            iconSize: [32, 32],
            iconAnchor: [16, 32]
          })
        }).bindPopup(`
          <strong>${location.username || 'Rescue Team'}</strong><br>
          📍 ${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}<br>
          🕐 ${new Date(location.timestamp).toLocaleTimeString()}
        `).addTo(mapInstanceRef.current)

        markersRef.current[markerId] = marker
      }
    })
  }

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
        setTimeout(initMap, 100)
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
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📍 Live Rescue Tracking</h1>
        <p style={{ color: 'var(--text-light)', fontSize: '1.1rem' }}>Track your fire incident and watch rescue teams arriving in real-time.</p>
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
            {loading ? '⏳ Searching...' : '📍 Track Incident'}
          </button>
        </div>
      </form>

      {error && (
        <div className="alert alert-danger" style={{ maxWidth: '700px', margin: '0 auto 2rem' }}>
          ❌ {error}
        </div>
      )}

      {incident && (
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
            {/* Live Map */}
            <div style={{ gridColumn: '1 / -1' }}>
              <div
                ref={mapRef}
                style={{
                  width: '100%',
                  height: '500px',
                  borderRadius: '12px',
                  border: '2px solid var(--primary)',
                  boxShadow: 'var(--shadow-lg)'
                }}
              />
            </div>

            {/* Incident Details */}
            <div className="card" style={{ padding: '2rem', boxShadow: 'var(--shadow-lg)' }}>
              <div style={{ marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '2px solid var(--border)' }}>
                <h2 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.5rem' }}>
                  {incident.id}
                </h2>
                <p style={{ color: 'var(--text-light)', fontSize: '1rem' }}>📍 {incident.location}</p>
              </div>

              <div style={{ display: 'grid', gap: '1rem' }}>
                <div>
                  <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', fontWeight: '600' }}>🕐 Reported At</p>
                  <p style={{ fontWeight: '700', fontSize: '1rem' }}>{incident.reported_at || 'N/A'}</p>
                </div>
                <div>
                  <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', fontWeight: '600' }}>⚠️ Severity</p>
                  <p style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--accent)' }}>
                    {incident.severity?.toUpperCase()}
                  </p>
                </div>
                <div>
                  <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', fontWeight: '600' }}>📊 Status</p>
                  <span
                    className={`badge badge-${incident.status}`}
                    style={{ fontSize: '0.95rem', padding: '0.6rem 1rem', fontWeight: '700' }}
                  >
                    {incident.status?.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            {/* Rescue Teams */}
            <div className="card" style={{ padding: '2rem', boxShadow: 'var(--shadow-lg)' }}>
              <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginBottom: '1rem', fontWeight: '700' }}>
                🚒 LIVE RESCUE TEAMS ({adminLocations.length})
              </p>
              {adminLocations.length > 0 ? (
                <div style={{ display: 'grid', gap: '0.8rem' }}>
                  {adminLocations.slice(0, 5).map((location, idx) => (
                    <div
                      key={location.id}
                      style={{
                        padding: '1rem',
                        background: idx === 0 ? '#fef3c7' : 'var(--bg-light)',
                        borderRadius: '8px',
                        border: idx === 0 ? '2px solid #f59e0b' : '1px solid var(--border)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{idx === 0 ? '🔴 ' : '⚪ '}{location.username || 'Team'}</strong>
                        <small style={{ color: '#666' }}>
                          {new Date(location.timestamp).toLocaleTimeString()}
                        </small>
                      </div>
                      <small style={{ color: '#666', fontFamily: 'monospace' }}>
                        📍 {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                      </small>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--text-light)', fontSize: '0.9rem' }}>No rescue teams nearby yet</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="card" style={{ padding: '2rem', boxShadow: 'var(--shadow-lg)', marginBottom: '2rem' }}>
            <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginBottom: '0.5rem', fontWeight: '600' }}>
              📝 Description
            </p>
            <p style={{ fontWeight: '500', lineHeight: '1.6', color: 'var(--text)' }}>{incident.description}</p>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '1rem', maxWidth: '700px', margin: '0 auto' }}>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setSearchId('')
                setPhone('')
                setOtp('')
                setIncident(null)
                setAdminLocations([])
                if (mapInstanceRef.current) {
                  mapInstanceRef.current.remove()
                  mapInstanceRef.current = null
                }
              }}
              style={{ flex: 1 }}
            >
              🔍 Search Another
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('home')} style={{ flex: 1 }}>
              🏠 Back to Home
            </button>
          </div>
        </div>
      )}

      {!incident && !error && !loading && (
        <div style={{ textAlign: 'center', padding: '3rem', background: 'white', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: 'var(--shadow)', maxWidth: '700px', margin: '0 auto' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📍</div>
          <p style={{ color: 'var(--text-light)', fontSize: '1.1rem', marginBottom: '1rem' }}>
            Use your tracking ID and OTP to view live rescue team locations.
          </p>
          <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>
            The tracking ID is shared after your report is submitted.
          </p>
        </div>
      )}
    </div>
  )
}
