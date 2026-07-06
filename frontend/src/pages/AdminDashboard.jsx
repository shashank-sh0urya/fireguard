import { useState, useEffect } from 'react'

export default function AdminDashboard({ navigate }) {
  const [incidents, setIncidents] = useState([])
  const [stats, setStats] = useState({ incidents: 0, active: 0, resolved: 0 })
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [adminId, setAdminId] = useState(null)
  const [adminLocation, setAdminLocation] = useState(null)
  const [adminLocations, setAdminLocations] = useState([])
  const [trackingEnabled, setTrackingEnabled] = useState(false)
  const [selectedIncident, setSelectedIncident] = useState(null)

  useEffect(() => {
    const storedAdminId = localStorage.getItem('adminId')
    if (storedAdminId) {
      setAdminId(storedAdminId)
    }
    fetchData()
    const interval = setInterval(fetchData, 5000)
    return () => clearInterval(interval)
  }, [])

  // Auto-update admin location when tracking is enabled
  useEffect(() => {
    if (!trackingEnabled || !adminId) return

    const trackLocation = () => {
      if (!navigator.geolocation) {
        console.error('Geolocation not supported')
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          setAdminLocation({ latitude, longitude })
          
          // Send location to backend
          fetch('/api/admin/location', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              admin_id: adminId,
              latitude,
              longitude
            })
          }).catch(err => console.error('Error updating location:', err))
        },
        (error) => console.error('Geolocation error:', error),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      )
    }

    // Get location immediately
    trackLocation()

    // Update every 10 seconds
    const interval = setInterval(trackLocation, 10000)
    return () => clearInterval(interval)
  }, [trackingEnabled, adminId])

  const fetchData = async () => {
    try {
      const [incRes, statsRes, locRes] = await Promise.all([
        fetch('/api/incidents'),
        fetch('/api/stats'),
        fetch('/api/admin/locations')
      ])
      if (incRes.ok && statsRes.ok && locRes.ok) {
        setIncidents(await incRes.json())
        setStats(await statsRes.json())
        setAdminLocations(await locRes.json())
      }
    } catch (err) {
      console.error('Error fetching data:', err)
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (id, newStatus) => {
    try {
      const res = await fetch(`/api/incidents/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      if (res.ok) fetchData()
    } catch (err) {
      console.error('Error updating incident:', err)
    }
  }

  const deleteIncident = async (id) => {
    if (!confirm('Are you sure you want to delete this incident?')) return
    try {
      const res = await fetch(`/api/incidents/${id}`, { method: 'DELETE' })
      if (res.ok) fetchData()
    } catch (err) {
      console.error('Error deleting incident:', err)
    }
  }

  const filteredIncidents = filter === 'all' ? incidents : incidents.filter(i => i.status === filter)
  const getStatusColor = (status) => {
    switch(status) {
      case 'active': return '#ef4444'
      case 'resolved': return '#10b981'
      case 'pending': return '#f59e0b'
      default: return '#6b7280'
    }
  }

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371 // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return (R * c).toFixed(2)
  }

  return (
    <div style={{ background: 'linear-gradient(135deg, rgba(15, 23, 46, 0.02) 0%, rgba(26, 40, 71, 0.02) 100%)', minHeight: '100vh' }}>
      <div style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)', color: 'white', padding: '3rem 0', marginBottom: '2rem', boxShadow: 'var(--shadow-lg)' }}>
        <div className="container">
          <h1 style={{ marginBottom: '0.5rem', fontSize: '2.5rem' }}>📊 Admin Dashboard</h1>
          <p style={{ color: 'rgba(255, 255, 255, 0.9)', fontSize: '1.1rem' }}>Real-time fire incident management and monitoring</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: '1rem' }}>
        {/* Admin Live Tracking Section */}
        <section style={{ marginBottom: '2rem', padding: '1.5rem', background: 'white', borderRadius: '12px', boxShadow: 'var(--shadow-lg)', border: '2px solid #3b82f6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.3rem', marginBottom: 0 }}>📍 Admin Live GPS Tracking</h2>
            <button 
              onClick={() => setTrackingEnabled(!trackingEnabled)}
              style={{
                padding: '0.75rem 1.5rem',
                background: trackingEnabled ? '#ef4444' : '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '0.95rem'
              }}
            >
              {trackingEnabled ? '🛑 Stop Tracking' : '▶️ Start Tracking'}
            </button>
          </div>

          {trackingEnabled && adminLocation && (
            <div style={{ padding: '1rem', background: '#ecfdf5', borderRadius: '8px', border: '1px solid #86efac', marginBottom: '1rem' }}>
              <p style={{ color: '#15803d', fontWeight: '600', marginBottom: '0.5rem' }}>✅ Your Current Location</p>
              <p style={{ color: '#15803d', fontSize: '0.95rem' }}>
                Latitude: {adminLocation.latitude.toFixed(6)} | Longitude: {adminLocation.longitude.toFixed(6)}
              </p>
              <p style={{ color: '#15803d', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                Last updated: {new Date().toLocaleTimeString()}
              </p>
            </div>
          )}

          {!trackingEnabled && (
            <div style={{ padding: '1rem', background: '#fef3c7', borderRadius: '8px', border: '1px solid #fcd34d' }}>
              <p style={{ color: '#92400e', fontSize: '0.95rem', marginBottom: 0 }}>
                📍 Click "Start Tracking" to enable live GPS location sharing for real-time incident dispatch coordination.
              </p>
            </div>
          )}

          {/* Other Admin Locations */}
          {adminLocations.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <p style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '1rem', color: 'var(--text-light)' }}>
                📡 Other Admins Online ({adminLocations.length})
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
                {adminLocations.slice(0, 5).map((loc, idx) => (
                  <div key={idx} style={{ padding: '1rem', background: '#f3f4f6', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                    <p style={{ fontWeight: '600', marginBottom: '0.5rem', color: 'var(--primary)' }}>👤 {loc.username}</p>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginBottom: '0.3rem' }}>
                      📍 {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)}
                    </p>
                    <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                      {new Date(loc.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Stats Cards */}
        <div className="admin-stats">
          <div className="admin-stat-card">
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🔥</div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.5rem' }}>Total Incidents</div>
            <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--accent)' }}>{stats.incidents}</div>
          </div>
          <div className="admin-stat-card active">
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⚠️</div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.5rem' }}>Active Incidents</div>
            <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--danger)' }}>{stats.active}</div>
          </div>
          <div className="admin-stat-card resolved">
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>✅</div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.5rem' }}>Resolved Incidents</div>
            <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--success)' }}>{stats.resolved}</div>
          </div>
        </div>

        {/* Filter Section */}
        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>🔍 Filter Incidents</h2>
          <div className="admin-filters">
            {['all', 'active', 'resolved', 'pending'].map(status => (
              <button 
                key={status} 
                className={`filter-btn ${filter === status ? 'active' : ''}`}
                onClick={() => setFilter(status)}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)} 
                <span style={{ marginLeft: '0.5rem', opacity: 0.8 }}>({incidents.filter(i => status === 'all' || i.status === status).length})</span>
              </button>
            ))}
          </div>
        </section>

        {/* Incidents Table Section */}
        <section>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>📋 Incident Records with GPS Location</h2>
          {loading ? (
            <div className="empty-state">
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
              <p>Loading incident data...</p>
            </div>
          ) : filteredIncidents.length > 0 ? (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '8%' }}>ID</th>
                    <th style={{ width: '12%' }}>Location</th>
                    <th style={{ width: '12%' }}>GPS Coordinates</th>
                    <th style={{ width: '8%' }}>Severity</th>
                    <th style={{ width: '18%' }}>Description</th>
                    <th style={{ width: '10%' }}>Reporter</th>
                    <th style={{ width: '10%' }}>Status</th>
                    <th style={{ width: '10%' }}>Time</th>
                    <th style={{ width: '12%' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIncidents.map(inc => (
                    <tr key={inc.id}>
                      <td><strong style={{ color: 'var(--accent)' }}>#{inc.id}</strong></td>
                      <td><strong>{inc.location}</strong></td>
                      <td style={{ fontSize: '0.85rem' }}>
                        {inc.latitude && inc.longitude ? (
                          <div>
                            <p style={{ margin: '0.2rem 0' }}>📍 {inc.latitude.toFixed(4)}, {inc.longitude.toFixed(4)}</p>
                            {adminLocation && (
                              <p style={{ margin: '0.2rem 0', color: 'var(--primary)', fontWeight: '600' }}>
                                ~{calculateDistance(adminLocation.latitude, adminLocation.longitude, inc.latitude, inc.longitude)}km away
                              </p>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: '#9ca3af' }}>No GPS data</span>
                        )}
                      </td>
                      <td><span className={`badge badge-${inc.severity}`}>{inc.severity?.toUpperCase()}</span></td>
                      <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <span title={inc.description}>{inc.description}</span>
                      </td>
                      <td>{inc.is_anonymous ? '🔒 Anonymous' : (inc.name || 'N/A')}</td>
                      <td>
                        <select 
                          value={inc.status} 
                          onChange={(e) => updateStatus(inc.id, e.target.value)}
                          className="status-select"
                        >
                          <option value="active">Active</option>
                          <option value="resolved">Resolved</option>
                          <option value="pending">Pending</option>
                        </select>
                      </td>
                      <td style={{ fontSize: '0.9rem', color: 'var(--text-light)' }}>{inc.reported_at}</td>
                      <td>
                        <button 
                          onClick={() => deleteIncident(inc.id)}
                          className="action-btn action-btn-delete"
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
              <p>No incidents found for the selected filter</p>
              <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Try selecting a different filter or check back later</p>
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section style={{ marginTop: '3rem', marginBottom: '2rem', padding: '2rem', background: 'white', borderRadius: '12px', boxShadow: 'var(--shadow-lg)' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>⚡ Quick Actions</h2>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => navigate('report')}>
              🔥 New Incident Report
            </button>
            <button className="btn btn-secondary" onClick={() => window.location.reload()}>
              🔄 Refresh Data
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
