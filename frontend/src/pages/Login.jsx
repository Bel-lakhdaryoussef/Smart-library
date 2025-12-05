import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authAPI, studentAPI } from '../api/api'
import './Login.css'

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const session = await authAPI.login(formData)

      login(session)

      const role = session.user.role

      // Vérifier le mode maintenance (sauf pour les admins)
      if (role !== 'admin') {
        try {
          const maintenanceStatus = await studentAPI.checkMaintenance()
          if (maintenanceStatus?.enabled) {
            // Mode maintenance activé, rediriger vers la page de maintenance
            navigate('/maintenance', { replace: true })
            return
          }
        } catch (err) {
          // Si erreur, continuer normalement
          console.error('Erreur vérification maintenance:', err)
        }
      }

      const dashboardMap = {
        admin: '/dashboard-admin',
        bibliothecaire: '/dashboard-biblio',
        prof: '/dashboard-prof',
        etudiant: '/dashboard-etudiant'
      }

      navigate(dashboardMap[role] || '/dashboard-etudiant')
    } catch (err) {
      setError(err.response?.data?.message || 'Problème de connexion')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-rfte">
      <div className="login-card-rfte">
        <div className="login-back-link-wrapper">
          <Link to="/" className="login-back-link-rfte">
            ← Retour à l'accueil
          </Link>
        </div>

        <div className="login-header-rfte">
          <div className="login-icon-wrapper-rfte">
            <div className="login-icon-rfte">📖</div>
          </div>
          <h2 className="login-title-rfte">Bon retour</h2>
          <p className="login-subtitle-rfte">Connectez-vous à votre espace membre</p>
        </div>

        {error && (
          <div className="login-error-rfte">
            <span>⚠️</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form-rfte">
          <div>
            <label className="login-label-rfte">ADRESSE E-MAIL</label>
            <div className="login-input-wrapper-rfte">
              <span className="login-input-icon-rfte">✉</span>
              <input
                type="email"
                name="email"
                className="login-input-rfte"
                value={formData.email}
                onChange={handleChange}
                placeholder="vous@exemple.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="login-label-rfte">MOT DE PASSE</label>
            <div className="login-input-wrapper-rfte">
              <span className="login-input-icon-rfte">🔒</span>
              <input
                type="password"
                name="password"
                className="login-input-rfte"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`login-btn-rfte ${loading ? 'login-btn-disabled-rfte' : ''}`}
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>

          <p className="login-footer-rfte">
            Pas encore de compte ? <Link to="/register" className="login-link-rfte">S'inscrire</Link>
          </p>
        </form>
      </div>
    </div>
  )
}

export default Login
