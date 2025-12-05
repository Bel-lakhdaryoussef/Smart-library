import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import { studentAPI } from '../../api/api'
import './AnnoncesEtudiant.css'

const AnnoncesEtudiant = () => {
  const [annonces, setAnnonces] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAnnonces()
  }, [])

  const fetchAnnonces = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await studentAPI.getAnnonces()
      console.log('Annonces reçues:', data)
      setAnnonces(Array.isArray(data) ? data : (data?.data || []))
    } catch (err) {
      console.error('Erreur fetchAnnonces:', err)
      const errorMsg = err.response?.data?.message || 
                      err.response?.data?.error || 
                      err.message || 
                      'Erreur lors du chargement des annonces'
      setError(errorMsg)
      // Si c'est une erreur 500 ou de connexion, afficher un message plus spécifique
      if (err.response?.status === 500 || !err.response) {
        setError('Impossible de se connecter au serveur. Veuillez réessayer plus tard.')
      }
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="loading">Chargement...</div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="annonces-etudiant">
        <div className="page-header">
          <h1>📢 Annonces</h1>
          <p className="page-subtitle">Restez informé des dernières nouvelles de vos professeurs</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {annonces.length === 0 ? (
          <div className="empty-state">
            <p>Aucune annonce pour le moment.</p>
          </div>
        ) : (
          <div className="annonces-list">
            {annonces.map(annonce => (
              <div key={annonce.id} className="annonce-card">
                <div className="annonce-header">
                  <div>
                    <h3>{annonce.titre}</h3>
                    <div className="annonce-meta">
                      <span className="prof-name">
                        Par {annonce.prof?.name || 'Professeur'}
                      </span>
                      <span className="badge badge-filiere">{annonce.filiere}</span>
                      <span className="date">
                        {new Date(annonce.date_publication).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="annonce-content">
                  <p>{annonce.contenu}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}

export default AnnoncesEtudiant

