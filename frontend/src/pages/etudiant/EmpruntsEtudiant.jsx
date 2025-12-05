import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import { studentAPI } from '../../api/api'
import './EmpruntsEtudiant.css'

const EmpruntsEtudiant = () => {
  const [emprunts, setEmprunts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [qrModal, setQrModal] = useState({ show: false, emprunt: null, qrUrl: null })

  useEffect(() => {
    fetchEmprunts()
  }, [])

  const fetchEmprunts = async () => {
    try {
      const data = await studentAPI.getEmprunts()
      setEmprunts(Array.isArray(data?.data) ? data.data : (data || []))
    } catch (err) {
      setError('Problème de chargement')
    } finally {
      setLoading(false)
    }
  }

  const handleReturn = async (empruntId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir retourner ce livre ?')) {
      return
    }

    try {
      await studentAPI.returnBook(empruntId)
      fetchEmprunts()
      alert('Retour en attente de validation')
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du retour')
    }
  }

  const handleAnnulerReservation = async (empruntId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir annuler cette réservation ? Le livre sera remis en stock.')) {
      return
    }

    try {
      await studentAPI.annulerReservation(empruntId)
      fetchEmprunts()
      alert('Réservation annulée')
    } catch (err) {
      setError(err.response?.data?.message || 'Problème d\'annulation')
    }
  }

  const handleViewQrCode = async (emprunt) => {
    try {
      const qrInfo = await studentAPI.getQrCodeInfo(emprunt.id)
      console.log('QR Info reçue:', qrInfo) // Debug
      
      // La réponse contient emprunt avec toutes les relations chargées
      const empruntComplet = qrInfo?.emprunt || emprunt
      const qrData = qrInfo?.qr_data
      let qrUrl = qrInfo?.qr_code_url || qrInfo?.qr_code_path

      console.log('qrData:', qrData) // Debug
      console.log('qrUrl initial:', qrUrl) // Debug

      // Normaliser l'URL de QR code renvoyée par Laravel :
      // si c'est un chemin relatif (ex: "/storage/qr_codes/..."), on le
      // préfixe avec l'URL du backend (issue de VITE_API_URL ou valeur par défaut).
      if (qrUrl && qrUrl.startsWith('/')) {
        const apiBase = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api/v1'
        const backendBase = apiBase.replace(/\/api\/v1$/, '')
        qrUrl = backendBase + qrUrl
        console.log('qrUrl normalisée:', qrUrl) // Debug
      }

      // Toujours générer le QR code depuis qr_data pour garantir qu'il soit disponible
      // qr_data contient toutes les informations nécessaires même sans token
      if (qrData) {
        // Utiliser qr_data pour générer le QR code (plus fiable que qrUrl)
        qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(qrData)}`
        console.log('QR URL générée depuis qr_data:', qrUrl.substring(0, 100) + '...') // Debug
      } else if (qrUrl) {
        // Si qr_data n'est pas disponible mais qrUrl existe, l'utiliser
        console.log('Utilisation de qrUrl du backend:', qrUrl) // Debug
      } else {
        console.error('Aucun qr_data ni qrUrl disponible') // Debug
        alert('Impossible de générer le QR code : données manquantes. Veuillez réessayer.')
        return
      }

      setQrModal({
        show: true,
        emprunt: empruntComplet,
        qrUrl,
      })
    } catch (err) {
      console.error('Erreur lors de la récupération du QR code:', err) // Debug
      // Essayer de régénérer le QR code
      try {
        await studentAPI.regenerateQrCode(emprunt.id)
        const qrInfo = await studentAPI.getQrCodeInfo(emprunt.id)
        const empruntComplet = qrInfo?.emprunt || emprunt
        const qrData = qrInfo?.qr_data
        let qrUrl = qrInfo?.qr_code_url || qrInfo?.qr_code_path

        if (qrUrl && qrUrl.startsWith('/')) {
          const apiBase = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api/v1'
          const backendBase = apiBase.replace(/\/api\/v1$/, '')
          qrUrl = backendBase + qrUrl
        }

        // Toujours utiliser qr_data si disponible
        if (qrData) {
          qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(qrData)}`
        } else if (!qrUrl) {
          alert('Impossible de générer le QR code : données manquantes après régénération.')
          return
        }

        setQrModal({
          show: true,
          emprunt: empruntComplet,
          qrUrl,
        })
      } catch (regenerateErr) {
        console.error('Erreur lors de la régénération:', regenerateErr) // Debug
        alert('Problème de génération QR: ' + (regenerateErr.response?.data?.message || regenerateErr.message))
      }
    }
  }

  const handleDownloadQrCode = async (empruntId) => {
    try {
      // Appeler l'API backend pour télécharger le PDF
      const response = await studentAPI.downloadQrCode(empruntId)
      
      // Avec responseType: 'blob', response.data est déjà un Blob
      const blob = response.data instanceof Blob 
        ? response.data 
        : new Blob([response.data], { type: 'application/pdf' })
      
      // Créer une URL temporaire pour le blob
      const url = window.URL.createObjectURL(blob)
      
      // Créer un lien de téléchargement
      const link = document.createElement('a')
      link.href = url
      
      // Extraire le nom de fichier depuis les headers ou utiliser un nom par défaut
      const contentDisposition = response.headers['content-disposition'] || response.headers['Content-Disposition']
      let filename = `reservation_emprunt_${empruntId}.pdf`
      
      if (contentDisposition) {
        // Gérer les différents formats de Content-Disposition
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/['"]/g, '').trim()
          // Décoder les caractères encodés en URL si nécessaire
          try {
            filename = decodeURIComponent(filename)
          } catch (e) {
            // Si le décodage échoue, utiliser le nom tel quel
          }
        }
      }
      
      link.setAttribute('download', filename)
      link.style.display = 'none'
      document.body.appendChild(link)
      
      // Déclencher le téléchargement automatique
      link.click()
      
      // Nettoyer après un court délai pour s'assurer que le téléchargement a commencé
      setTimeout(() => {
        link.remove()
        window.URL.revokeObjectURL(url)
      }, 100)
    } catch (error) {
      console.error('Erreur lors du téléchargement du QR code:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Erreur inconnue'
      alert('Erreur lors du téléchargement: ' + errorMessage)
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
      <div className="container">
        <h1 className="page-title">Mes Emprunts</h1>
        {error && <div className="error">{error}</div>}
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Livre</th>
                <th>Date emprunt</th>
                <th>Date retour prévue</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {emprunts.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center' }}>
                    Aucun emprunt trouvé
                  </td>
                </tr>
              ) : (
                emprunts.map((emprunt) => (
                  <tr key={emprunt.id}>
                    <td>{emprunt.id}</td>
                    <td>{emprunt.livre?.titre || 'N/A'}</td>
                    <td>{new Date(emprunt.date_emprunt).toLocaleDateString()}</td>
                    <td>{new Date(emprunt.date_retour_prevue).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge badge-${emprunt.statut}`}>
                        {emprunt.statut}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {/* Annuler réservation uniquement si en attente de validation */}
                        {emprunt.statut === 'en_attente_validation' && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleAnnulerReservation(emprunt.id)}
                            title="Annuler la réservation"
                          >
                            ❌ Annuler
                          </button>
                        )}

                        {/* QR disponible dès la réservation (en_attente_validation), puis en cours / valide */}
                        {['en_attente_validation', 'valide', 'en_cours'].includes(emprunt.statut) && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleViewQrCode(emprunt)}
                            title="Voir QR Code"
                          >
                            📱 QR Code
                          </button>
                        )}


                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal QR Code */}
        {qrModal.show && (
          <div className="modal-overlay" onClick={() => setQrModal({ show: false, emprunt: null, qrUrl: null })}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>QR Code de Réservation</h2>
                <button className="modal-close" onClick={() => setQrModal({ show: false, emprunt: null, qrUrl: null })}>
                  ×
                </button>
              </div>
              <div className="modal-body">
                {qrModal.qrUrl ? (
                  <>
                    <div style={{ 
                      textAlign: 'center', 
                      marginBottom: '1rem',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      minHeight: '300px'
                    }}>
                      {typeof qrModal.qrUrl === 'string' && qrModal.qrUrl.trim().startsWith('<svg')
                        ? (
                          // Cas d'un QR code renvoyé au format SVG inline par le backend
                          <div
                            style={{ 
                              maxWidth: '300px', 
                              width: '100%',
                              border: '1px solid #ddd', 
                              padding: '10px',
                              backgroundColor: '#fff',
                              borderRadius: '8px'
                            }}
                            dangerouslySetInnerHTML={{ __html: qrModal.qrUrl }}
                          />
                        ) : (
                          // Cas actuel : URL d'image (PNG) servie par le backend ou le stockage public
                          <img
                            src={qrModal.qrUrl}
                            alt="QR Code"
                            style={{ 
                              maxWidth: '300px',
                              width: '100%',
                              height: 'auto',
                              border: '1px solid #ddd', 
                              padding: '10px',
                              backgroundColor: '#fff',
                              borderRadius: '8px',
                              display: 'block',
                              margin: '0 auto'
                            }}
                            onError={(e) => {
                              console.error('Erreur de chargement de l\'image QR:', e)
                              e.target.style.display = 'none'
                              const parent = e.target.parentNode
                              if (parent && !parent.querySelector('.qr-error-message')) {
                                const errorDiv = document.createElement('div')
                                errorDiv.className = 'qr-error-message'
                                errorDiv.innerHTML = '<p style="color: red; padding: 1rem;">Erreur de chargement du QR code. Veuillez réessayer ou télécharger le PDF.</p>'
                                parent.appendChild(errorDiv)
                              }
                            }}
                            onLoad={() => {
                              console.log('QR code chargé')
                            }}
                          />
                        )
                      }
                    </div>
                    <div style={{ marginBottom: '1rem', textAlign: 'left', background: '#f9fafb', padding: '1rem', borderRadius: '8px' }}>
                      <h4 style={{ marginBottom: '0.75rem', color: '#1e40af' }}>📋 Informations de Réservation</h4>
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        <div>
                          <strong>👤 Étudiant:</strong> {qrModal.emprunt?.etudiant?.name || 'N/A'}
                        </div>
                        <div>
                          <strong>📚 Livre:</strong> {qrModal.emprunt?.livre?.titre || 'N/A'}
                        </div>
                        <div>
                          <strong>✍️ Auteur:</strong> {qrModal.emprunt?.livre?.auteur || 'N/A'}
                        </div>
                        <div>
                          <strong>🔖 ISBN:</strong> {qrModal.emprunt?.livre?.isbn || 'N/A'}
                        </div>
                        <div>
                          <strong>📅 Date emprunt:</strong> {new Date(qrModal.emprunt?.date_emprunt).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </div>
                        <div>
                          <strong>📅 Date retour prévue:</strong> {new Date(qrModal.emprunt?.date_retour_prevue).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </div>
                        <div>
                          <strong>🆔 ID Emprunt:</strong> #{qrModal.emprunt?.id}
                        </div>
                      </div>
                      <div style={{ marginTop: '0.75rem', padding: '0.5rem', background: '#dbeafe', borderRadius: '4px', fontSize: '0.85rem' }}>
                        <strong>ℹ️ Note:</strong> Ce QR code contient toutes ces informations et peut être scanné par le bibliothécaire pour valider votre réservation.
                      </div>
                    </div>
                    <button
                      className="btn btn-primary"
                      onClick={() => handleDownloadQrCode(qrModal.emprunt.id)}
                    >
                      📥 Télécharger PDF (QR Code + Informations)
                    </button>
                  </>
                ) : (
                  <p>QR code en cours de génération...</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

export default EmpruntsEtudiant

