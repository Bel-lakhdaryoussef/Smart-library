import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { studentAPI } from '../api/api'
import './Maintenance.css'

const Maintenance = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    // Si l'utilisateur est admin, le rediriger vers son dashboard
    if (user?.role === 'admin') {
      navigate('/dashboard-admin', { replace: true })
      return
    }

    // Remplacer l'entrée actuelle dans l'historique pour empêcher le retour
    window.history.replaceState(null, '', window.location.href)
    
    // Ajouter une nouvelle entrée dans l'historique
    window.history.pushState(null, '', window.location.href)

    // Gérer le retour en arrière
    const handlePopState = (e) => {
      // Empêcher le retour en arrière en repoussant l'état
      window.history.pushState(null, '', window.location.href)
      
      // Déconnecter l'utilisateur et rediriger vers login
      setTimeout(() => {
        logout()
        navigate('/login', { replace: true })
      }, 0)
    }

    window.addEventListener('popstate', handlePopState)
    
    // Vérifier périodiquement si le mode maintenance est désactivé
    const checkMaintenanceInterval = setInterval(async () => {
      try {
        setChecking(true)
        const status = await studentAPI.checkMaintenance()
        if (!status?.enabled) {
          // Mode maintenance désactivé, rediriger vers le dashboard
          clearInterval(checkMaintenanceInterval)
          window.removeEventListener('popstate', handlePopState)
          navigate(`/dashboard-${user?.role}`, { replace: true })
        }
      } catch (err) {
        console.error('Erreur vérification maintenance:', err)
      } finally {
        setChecking(false)
      }
    }, 5000) // Vérifier toutes les 5 secondes

    return () => {
      window.removeEventListener('popstate', handlePopState)
      clearInterval(checkMaintenanceInterval)
    }
  }, [user, navigate, logout])

  return (
    <div className="maintenance-page">
      <div className="maintenance-container">
        <div className="maintenance-icon">🔧</div>
        <h1 className="maintenance-title">Mode Maintenance</h1>
        <p className="maintenance-message">
          La plateforme est actuellement en maintenance.
        </p>
        <p className="maintenance-description">
          Nous effectuons des mises à jour pour améliorer votre expérience.
          Veuillez réessayer dans quelques instants.
        </p>
        {checking && (
          <p className="maintenance-checking">
            Vérification du statut...
          </p>
        )}
        {!user && (
          <div className="maintenance-logout-note">
            <p>Vous avez été déconnecté. Veuillez vous reconnecter après la maintenance.</p>
            <button 
              onClick={() => {
                logout()
                navigate('/login', { replace: true })
              }}
              className="maintenance-logout-btn"
            >
              Retour à la connexion
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Maintenance

