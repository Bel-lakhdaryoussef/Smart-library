import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../api/api'
import { useAuth } from '../context/AuthContext'
import './Layout.css'

const Layout = ({ children }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await authAPI.logout()
    } catch (error) {
      // Ignorer, l'utilisateur sera tout de même déconnecté localement
    } finally {
      logout()
      navigate('/login')
    }
  }

  const getNavLinks = () => {
    if (!user) return []

    const role = user.role

    const linksMap = {
      admin: [
        { path: '/dashboard-admin', label: 'Dashboard' },
        { path: '/admin/users', label: 'Utilisateurs' },
        { path: '/admin/livres', label: 'Livres' },
        { path: '/cours-admin', label: 'Cours' }
      ],
      bibliothecaire: [
        { path: '/dashboard-biblio', label: 'Dashboard' },
        { path: '/biblio/emprunts', label: 'Emprunts' },
        { path: '/biblio/reclamations', label: 'Réclamations' }
      ],
      prof: [
        { path: '/dashboard-prof', label: 'Dashboard' },
        { path: '/cours-prof', label: 'Mes Cours' },
        { path: '/annonces-prof', label: 'Mes Annonces' }
      ],
            etudiant: [
              { path: '/dashboard-etudiant', label: 'Dashboard' },
              { path: '/cours-etudiant', label: 'Mes Cours' },
              { path: '/livres', label: 'Livres' },
              { path: '/emprunts', label: 'Mes Emprunts' },
              { path: '/reclamations', label: 'Réclamations' },
              { path: '/annonces', label: 'Annonces' }
            ]
    }

    return linksMap[role] || []
  }

  const getRoleLabel = (role) => {
    const labels = {
      admin: 'Administrateur',
      bibliothecaire: 'Bibliothécaire',
      prof: 'Professeur',
      etudiant: 'Étudiant'
    }
    return labels[role] || role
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
          <p className="sidebar-subtitle-rfte">Portail {getRoleLabel(user?.role)}</p>
        </div>

        <nav className="sidebar-nav-rfte">
          {getNavLinks().map((link) => {
            const isActive = window.location.pathname === link.path || 
                           (link.path === '/dashboard-biblio' && window.location.pathname.includes('/biblio')) ||
                           (link.path === '/dashboard-prof' && window.location.pathname.includes('/cours-prof')) ||
                           (link.path === '/dashboard-etudiant' && window.location.pathname.includes('/etudiant')) ||
                           (link.path === '/dashboard-admin' && window.location.pathname.includes('/admin'))
            
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`sidebar-nav-item-rfte ${isActive ? 'sidebar-nav-active-rfte' : ''}`}
              >
                <span className="sidebar-nav-icon-rfte">
                  {link.label === 'Dashboard' && '📊'}
                  {link.label === 'Livres' && '📚'}
                  {link.label === 'Emprunts' && '📖'}
                  {link.label === 'Mes Emprunts' && '📖'}
                  {link.label === 'Mes Cours' && '🎓'}
                  {link.label === 'Cours' && '🎓'}
                  {link.label === 'Mes Annonces' && '📢'}
                  {link.label === 'Annonces' && '📢'}
                  {link.label === 'Réclamations' && '⚠️'}
                  {link.label === 'Utilisateurs' && '👥'}
                </span>
                <span className="sidebar-nav-label-rfte">{link.label}</span>
              </Link>
            )
          })}
          <Link to="/profil" className="sidebar-nav-item-rfte">
            <span className="sidebar-nav-icon-rfte">👤</span>
            <span className="sidebar-nav-label-rfte">Profil</span>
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
          <button
            onClick={handleLogout}
            className="sidebar-logout-rfte"
          >
            <span className="sidebar-logout-icon-rfte">→</span>
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>
      <main className="main-rfte">{children}</main>
    </div>
  )
}

export default Layout
