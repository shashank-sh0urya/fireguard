import { useState, useEffect } from 'react'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Report from './pages/Report'
import TrackWithMap from './pages/TrackWithMap'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'

export default function App() {
  const [page, setPage] = useState('home')
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('adminLoggedIn')
    if (token) setIsAdminLoggedIn(true)
  }, [])

  const navigate = (newPage) => {
    setPage(newPage)
    window.scrollTo(0, 0)
  }

  const handleAdminLogin = () => {
    setIsAdminLoggedIn(true)
    localStorage.setItem('adminLoggedIn', 'true')
    navigate('admin-dashboard')
  }

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false)
    localStorage.removeItem('adminLoggedIn')
    navigate('home')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header currentPage={page} navigate={navigate} isAdminLoggedIn={isAdminLoggedIn} onLogout={handleAdminLogout} />
      <main style={{ flex: 1 }}>
        {page === 'home' && <Home navigate={navigate} />}
        {page === 'report' && <Report navigate={navigate} />}
        {page === 'track' && <TrackWithMap navigate={navigate} />}
        {page === 'admin-login' && !isAdminLoggedIn && <AdminLogin navigate={navigate} onLogin={handleAdminLogin} />}
        {page === 'admin-dashboard' && isAdminLoggedIn && <AdminDashboard navigate={navigate} />}
        {page === 'admin-login' && isAdminLoggedIn && <AdminDashboard navigate={navigate} />}
      </main>
      <Footer />
    </div>
  )
}
