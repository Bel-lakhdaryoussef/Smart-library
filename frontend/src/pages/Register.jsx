import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../api/api'
import './Register.css'

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    role: 'etudiant',
    filiere: 'IL'
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => {
      if (name === 'role') {
        return {
          ...prev,
          role: value,
          filiere: value === 'etudiant' ? prev.filiere || 'IL' : ''
        }
      }

      return {
        ...prev,
        [name]: value
      }
    })
    setError('')
    setSuccess('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (formData.password !== formData.password_confirmation) {
      setError('Les mots de passe ne correspondent pas')
      return
    }

    if (formData.role === 'etudiant' && !formData.filiere) {
      setError('Veuillez sélectionner une filière')
      return
    }

    setLoading(true)

    const payload =
      formData.role === 'etudiant'
        ? formData
        : (() => {
            const { filiere, ...rest } = formData
            return rest
          })()

    try {
      const response = await authAPI.register(payload)
      const data = response?.data || response
      
      // Afficher le message de succès
      setSuccess('Compte créé. Vous pouvez vous connecter.')
      
      // Rediriger vers la page de connexion
      setTimeout(() => navigate('/login'), 3000)
      
      setFormData({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        role: 'etudiant',
        filiere: 'IL'
      })
      // La redirection est gérée dans le bloc ci-dessus selon le mode
    } catch (err) {
      let errorMessage = 'Problème d\'inscription'
      
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message
      } else if (err.response?.data?.errors && typeof err.response.data.errors === 'object') {
        try {
          errorMessage = Object.values(err.response.data.errors).flat().join(', ')
        } catch (e) {
          console.error('Erreur lors du parsing des erreurs:', e)
          errorMessage = 'Erreur lors de l\'inscription'
        }
      }
      
      setError(errorMessage)
      console.error('Erreur inscription:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="register-rfte">
      {/* Left Side - Image */}
      <div className="register-left-rfte">
        <div className="register-overlay-rfte">
          <div className="register-panel-content-rfte">
            <h2 className="register-panel-title-rfte">Rejoignez la communauté</h2>
            <p className="register-panel-subtitle-rfte">
              Accédez à une infinité de savoir et gérez votre parcours académique.
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="register-right-rfte">
        <div className="register-form-container-rfte">
          <Link to="/" className="register-back-link-rfte">
            ← Retour à l'accueil
          </Link>

          <div className="register-header-rfte">
            <div className="register-icon-small-rfte">📖</div>
            <h1 className="register-title-rfte">Créer un compte</h1>
            <p className="register-subtitle-rfte">Commencez votre aventure sur Smart Library</p>
          </div>

          {error && (
            <div className="register-error-rfte">
              {error}
            </div>
          )}

          {success && (
            <div className="register-success-rfte">
              <div>{success}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="register-form-rfte">
            <div>
              <label className="register-label-rfte">NOM COMPLET</label>
              <div className="register-input-wrapper-rfte">
                <span className="register-input-icon-rfte">👤</span>
                <input
                  type="text"
                  name="name"
                  className="register-input-rfte"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Jean Dupont"
                  required
                />
              </div>
            </div>

            <div>
              <label className="register-label-rfte">EMAIL</label>
              <div className="register-input-wrapper-rfte">
                <span className="register-input-icon-rfte">✉</span>
                <input
                  type="email"
                  name="email"
                  className="register-input-rfte"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="jean@exemple.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="register-label-rfte">MOT DE PASSE</label>
              <div className="register-input-wrapper-rfte">
                <span className="register-input-icon-rfte">🔒</span>
                <input
                  type="password"
                  name="password"
                  className="register-input-rfte"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  minLength={8}
                />
              </div>
            </div>

            <div>
              <label className="register-label-rfte">CONFIRMER LE MOT DE PASSE</label>
              <div className="register-input-wrapper-rfte">
                <span className="register-input-icon-rfte">🔒</span>
                <input
                  type="password"
                  name="password_confirmation"
                  className="register-input-rfte"
                  value={formData.password_confirmation}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  minLength={8}
                />
              </div>
            </div>

            <div className="register-grid-rfte">
              <div>
                <label className="register-label-rfte">JE SUIS</label>
                <select
                  name="role"
                  className="register-select-rfte"
                  value={formData.role}
                  onChange={handleChange}
                  required
                >
                  <option value="etudiant">Étudiant</option>
                  <option value="prof">Professeur</option>
                </select>
              </div>

              {formData.role === 'etudiant' ? (
                <div>
                  <label className="register-label-rfte">FILIÈRE</label>
                  <select
                    name="filiere"
                    className="register-select-rfte"
                    value={formData.filiere}
                    onChange={handleChange}
                    required
                  >
                    <option value="IL">Informatique</option>
                    <option value="ADIA">ADIA</option>
                  </select>
                </div>
              ) : (
                <div className="register-filiere-disabled-rfte">
                  <span className="register-filiere-text-rfte">
                    🎓 Pas de filière requise
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`register-btn-rfte ${loading ? 'register-btn-disabled-rfte' : ''}`}
            >
              {loading ? 'Création du compte...' : 'S\'inscrire'}
            </button>
          </form>

          <p className="register-footer-rfte">
            Déjà inscrit ? <Link to="/login" className="register-link-rfte">Se connecter</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Register
