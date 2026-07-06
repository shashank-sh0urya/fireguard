export default function Header({ currentPage, navigate, isAdminLoggedIn, onLogout }) {
  return (
    <header>
      <div className="container">
        <div className="logo" onClick={() => navigate('home')}>
          <div className="logo-icon">🔥</div>
          <div className="logo-text">
            <h1>FireGuard</h1>
            <p>Bangalore Emergency Response</p>
          </div>
        </div>
        <nav>
          <a 
            onClick={() => navigate('home')} 
            className={currentPage === 'home' ? 'active' : ''}
            style={{ transition: 'all 0.3s ease' }}
          >
            🏠 Home
          </a>
          <a 
            onClick={() => navigate('report')} 
            className={currentPage === 'report' ? 'active' : ''}
            style={{ transition: 'all 0.3s ease' }}
          >
            🔥 Report Fire
          </a>
          <a 
            onClick={() => navigate('track')} 
            className={currentPage === 'track' ? 'active' : ''}
            style={{ transition: 'all 0.3s ease' }}
          >
            📋 Track
          </a>
          {isAdminLoggedIn ? (
            <>
              <a 
                onClick={() => navigate('admin-dashboard')} 
                className={currentPage === 'admin-dashboard' ? 'active' : ''}
                style={{ transition: 'all 0.3s ease' }}
              >
                📊 Dashboard
              </a>
              <a 
                onClick={onLogout} 
                style={{ 
                  cursor: 'pointer', 
                  color: '#ff6b35',
                  transition: 'all 0.3s ease',
                  fontWeight: '600'
                }}
              >
                🚪 Logout
              </a>
            </>
          ) : (
            <a 
              onClick={() => navigate('admin-login')} 
              className={currentPage === 'admin-login' ? 'active' : ''}
              style={{ transition: 'all 0.3s ease' }}
            >
              🔐 Admin
            </a>
          )}
        </nav>
      </div>
    </header>
  )
}
