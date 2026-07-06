import { useState, useEffect } from 'react'

export default function Home({ navigate }) {
  const [stats, setStats] = useState({ incidents: 0, resolved: 0, avgTime: 0, units: 0, active: 0 })
  const [incidents, setIncidents] = useState([])

  useEffect(() => {
    fetchStats()
    fetchIncidents()
  }, [])

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats')
      if (res.ok) setStats(await res.json())
    } catch (err) {
      console.error('Stats error:', err)
    }
  }

  const fetchIncidents = async () => {
    try {
      const res = await fetch('/api/incidents')
      if (res.ok) {
        const data = await res.json()
        setIncidents(data.slice(0, 5))
      }
    } catch (err) {
      console.error('Incidents error:', err)
    }
  }

  const zones = ['Whitefield', 'Koramangala', 'Indiranagar', 'Jayanagar', 'Malleswaram', 'Bannerghatta', 'Shivajinagar', 'Marathahalli']

  return (
    <div className="container">
      <section className="hero">
        <h1>🔥 Report Fires. Save Lives.</h1>
        <p>Bangalore's fastest fire emergency response platform</p>
        <div className="hero-buttons">
          <button className="btn btn-primary" onClick={() => navigate('report')}>🔥 Report Fire Now</button>
          <button className="btn btn-secondary" onClick={() => navigate('track')}>📋 Track Report</button>
        </div>
      </section>

      <section>
        <h2 style={{ marginBottom: '2rem', textAlign: 'center' }}>📊 System Overview</h2>
        <div className="stats">
          <div className="stat-item">
            <div className="stat-number">{stats.incidents}</div>
            <div className="stat-label">Total Incidents</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">{stats.resolved}%</div>
            <div className="stat-label">Resolution Rate</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">{stats.avgTime}</div>
            <div className="stat-label">Avg Response (min)</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">{stats.units}</div>
            <div className="stat-label">Active Units</div>
          </div>
        </div>
      </section>

      <section>
        <h2 style={{ marginBottom: '2rem', textAlign: 'center' }}>🗺️ Serving Bangalore's Fire Zones</h2>
        <div className="grid">
          {zones.map((zone, idx) => (
            <div key={zone} className="card" style={{ textAlign: 'center', animation: `slideUp 0.6s ease ${idx * 0.1}s both` }}>
              <h3 style={{ color: 'var(--accent)', marginBottom: '0.5rem' }}>📍 {zone}</h3>
              <p style={{ color: 'var(--text-light)' }}>Fire Zone Coverage Area</p>
              <div style={{ marginTop: '1rem', fontSize: '2rem' }}>🚒</div>
            </div>
          ))}
        </div>
      </section>

      {incidents.length > 0 && (
        <section>
          <h2 style={{ marginBottom: '2rem', textAlign: 'center' }}>🕐 Recent Incidents</h2>
          <div style={{ background: 'white', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)', overflow: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Location</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map(inc => (
                  <tr key={inc.id}>
                    <td><strong>#{inc.id}</strong></td>
                    <td>{inc.location}</td>
                    <td><span className={`badge badge-${inc.severity}`}>{inc.severity?.toUpperCase()}</span></td>
                    <td><span className={`badge badge-${inc.status}`}>{inc.status?.toUpperCase()}</span></td>
                    <td>{inc.reported_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section style={{ marginTop: '4rem', padding: '3rem', background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)', borderRadius: '12px', color: 'white', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '1rem' }}>⚡ Quick Actions</h2>
        <p style={{ marginBottom: '2rem', opacity: 0.9 }}>Need immediate assistance? Use our quick reporting system.</p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => navigate('report')}>Report Emergency</button>
          <button className="btn btn-secondary" onClick={() => navigate('track')}>Check Status</button>
        </div>
      </section>
    </div>
  )
}
