import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../api/api'
import { useAuth } from '../context/AuthContext'
import './LayoutBiblio.css'

const LayoutBiblio = ({ children }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await authAPI.logout()
    } catch (error) {
      // Ignorer
    } finally {
      logout()
      navigate('/login')
    }
  }

  const getInitials = (name) => {
    if (!name) return 'U'
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  return (
    <div className="layout-rfte">
      <aside className="sidebar-rfte">
        <div className="sidebar-header-rfte">
          <h1 className="sidebar-logo-rfte">
            <span className="sidebar-logo-icon-rfte">📖</span>
            <span>Smart Library</span>
          </h1>
          <p className="sidebar-subtitle-rfte">Portail Bibliothécaire</p>
        </div>
        
        <nav className="sidebar-nav-rfte">
          <Link to="/dashboard-biblio" className={`sidebar-nav-item-rfte ${window.location.pathname === '/dashboard-biblio' ? 'sidebar-nav-active-rfte' : ''}`}>
            <span className="sidebar-nav-icon-rfte">📊</span>
            <span className="sidebar-nav-label-rfte">Tableau de bord</span>
          </Link>
          <Link to="/biblio/livres" className={`sidebar-nav-item-rfte ${window.location.pathname.includes('/biblio/livres') ? 'sidebar-nav-active-rfte' : ''}`}>
            <span className="sidebar-nav-icon-rfte">📚</span>
            <span className="sidebar-nav-label-rfte">Livres</span>
          </Link>
          <Link to="/biblio/emprunts" className={`sidebar-nav-item-rfte ${window.location.pathname.includes('/biblio/emprunts') ? 'sidebar-nav-active-rfte' : ''}`}>
            <span className="sidebar-nav-icon-rfte">📖</span>
            <span className="sidebar-nav-label-rfte">Emprunts</span>
          </Link>
          <Link to="/biblio/reclamations" className={`sidebar-nav-item-rfte ${window.location.pathname.includes('/biblio/reclamations') ? 'sidebar-nav-active-rfte' : ''}`}>
            <span className="sidebar-nav-icon-rfte">⚠️</span>
            <span className="sidebar-nav-label-rfte">Réclamations & Aide</span>
          </Link>
        </nav>
        
        <div className="sidebar-footer-rfte">
          <div className="sidebar-user-rfte">
            <div className="sidebar-avatar-rfte">
              {getInitials(user?.name || 'U')}
            </div>
            <div className="sidebar-user-info-rfte">
              <p className="sidebar-user-name-rfte">{user?.name || 'Utilisateur'}</p>
              <p className="sidebar-user-email-rfte">{user?.email || ''}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="sidebar-logout-rfte">
            <span className="sidebar-logout-icon-rfte">→</span>
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>
      
      <main className="main-rfte">
        {children}
      </main>
    </div>
  )
}

export default LayoutBiblio
