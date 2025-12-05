import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import { biblioAPI } from '../../api/api'
import api from '../../api/api'
import './ReclamationsBiblio.css'

const ReclamationsBiblio = () => {
  const [reclamations, setReclamations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedReclamation, setSelectedReclamation] = useState(null)
  const [showReponseModal, setShowReponseModal] = useState(false)
  const [showMessageModal, setShowMessageModal] = useState(false)
  const [reponseText, setReponseText] = useState('')
  const [statut, setStatut] = useState('en_attente')

  useEffect(() => {
    fetchReclamations()
  }, [])

  const fetchReclamations = async () => {
    try {
      setLoading(true)
      setError('')
      
      // Appel direct à l'API pour gérer correctement la pagination
      const rawResponse = await api.get('/biblio/reclamations')
      const response = rawResponse.data
      
      // Le backend retourne une pagination Laravel : { data: [...], current_page, total, ... }
      let reclamationsList = []
      
      if (Array.isArray(response)) {
        // Si c'est directement un tableau
        reclamationsList = response
      } else if (response?.data && Array.isArray(response.data)) {
        // Si c'est un objet paginé avec data
        reclamationsList = response.data
      }
      
      setReclamations(reclamationsList)
    } catch (err) {
      console.error('Erreur fetchReclamations:', err)
      setError('Problème de chargement: ' + (err.message || 'Erreur'))
      setReclamations([])
    } finally {
      setLoading(false)
    }
  }

  const handleVoirMessage = (reclamation) => {
    setSelectedReclamation(reclamation)
    setShowMessageModal(true)
  }

  const handleRepondre = (reclamation) => {
    setSelectedReclamation(reclamation)
    setReponseText(reclamation.reponse || '')
    setStatut(reclamation.statut)
    setShowReponseModal(true)
  }

  const handleSubmitReponse = async () => {
    if (!reponseText.trim()) {
      alert('Veuillez entrer une réponse')
      return
    }

    try {
      await biblioAPI.repondreReclamation(selectedReclamation.id, {
        reponse: reponseText,
        statut: statut
      })
      setShowReponseModal(false)
      setSelectedReclamation(null)
      setReponseText('')
      fetchReclamations()
      alert('Réponse envoyée')
    } catch (err) {
      alert(err.response?.data?.message || 'Problème d\'envoi')
    }
  }

  const handleUpdateStatut = async (reclamationId, newStatut) => {
    try {
      await biblioAPI.updateStatutReclamation(reclamationId, newStatut)
      fetchReclamations()
    } catch (err) {
      alert('Problème de mise à jour')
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
        <div className="page-header">
          <div>
            <h1 className="page-title">📝 Gestion des Réclamations</h1>
            <p className="page-subtitle">Répondre aux réclamations des étudiants</p>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="card">
          {reclamations.length === 0 ? (
            <div className="empty-state-table">
              <div className="empty-state-icon">📋</div>
              <h3>Aucune réclamation trouvée</h3>
              <p>Les étudiants n'ont pas encore soumis de réclamation</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Étudiant</th>
                    <th>Sujet</th>
                    <th>Message</th>
                    <th>Date</th>
                    <th>Statut</th>
                    <th>Réponse</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reclamations.map((reclamation) => (
                    <tr key={reclamation.id}>
                      <td className="table-id">#{reclamation.id}</td>
                      <td>
                        <div className="student-badge">
                          <span className="student-icon">👤</span>
                          <span>{reclamation.etudiant?.name || 'N/A'}</span>
                        </div>
                      </td>
                      <td className="table-subject">
                        {reclamation.sujet}
                      </td>
                      <td className="table-message">
                        <div className="message-cell">
                          <span title={reclamation.message}>
                            {reclamation.message.length > 50
                              ? `${reclamation.message.substring(0, 50)}...`
                              : reclamation.message}
                          </span>
                          {reclamation.message.length > 50 && (
                            <button
                              className="btn-view-message"
                              onClick={() => handleVoirMessage(reclamation)}
                              title="Voir le message complet"
                            >
                              Voir plus
                            </button>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="date-badge">
                          {new Date(reclamation.created_at).toLocaleDateString('fr-FR')}
                        </span>
                      </td>
                      <td>
                        <select
                          value={reclamation.statut}
                          onChange={(e) => handleUpdateStatut(reclamation.id, e.target.value)}
                          className="form-select form-select-sm status-select"
                        >
                          <option value="en_attente">⏳ En attente</option>
                          <option value="en_cours">🔄 En cours</option>
                          <option value="resolu">✅ Résolu</option>
                        </select>
                      </td>
                      <td>
                        {reclamation.reponse ? (
                          <span className="reponse-badge reponse-oui">
                            <span className="reponse-icon">✓</span>
                            Répondu
                          </span>
                        ) : (
                          <span className="reponse-badge reponse-non">
                            <span className="reponse-icon">⏳</span>
                            Non répondu
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-primary btn-sm btn-respond"
                          onClick={() => handleRepondre(reclamation)}
                        >
                          <span className="btn-icon">
                            {reclamation.reponse ? '✏️' : '💬'}
                          </span>
                          {reclamation.reponse ? 'Modifier' : 'Répondre'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Message Complet */}
        {showMessageModal && selectedReclamation && (
          <div className="modal-overlay" onClick={() => setShowMessageModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>📝 Message de la Réclamation</h2>
                <button className="modal-close" onClick={() => setShowMessageModal(false)}>
                  ×
                </button>
              </div>
              <div className="modal-body">
                <div className="message-detail-section">
                  <div className="message-detail-item">
                    <strong>ID:</strong> #{selectedReclamation.id}
                  </div>
                  <div className="message-detail-item">
                    <strong>Étudiant:</strong> {selectedReclamation.etudiant?.name || 'N/A'}
                  </div>
                  <div className="message-detail-item">
                    <strong>Sujet:</strong> {selectedReclamation.sujet}
                  </div>
                  <div className="message-detail-item">
                    <strong>Date:</strong> {new Date(selectedReclamation.created_at).toLocaleString('fr-FR')}
                  </div>
                  <div className="message-detail-item">
                    <strong>Statut:</strong> 
                    <span className={`status-badge status-${selectedReclamation.statut}`}>
                      {selectedReclamation.statut === 'en_attente' && '⏳ En attente'}
                      {selectedReclamation.statut === 'en_cours' && '🔄 En cours'}
                      {selectedReclamation.statut === 'resolu' && '✅ Résolu'}
                    </span>
                  </div>
                </div>
                <div className="message-content-box">
                  <strong>Message complet:</strong>
                  <p className="message-full-text">{selectedReclamation.message}</p>
                </div>
                {selectedReclamation.reponse && (
                  <div className="message-content-box reponse-box">
                    <strong>Réponse du bibliothécaire:</strong>
                    <p className="message-full-text">{selectedReclamation.reponse}</p>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                  <button className="btn btn-secondary" onClick={() => setShowMessageModal(false)}>
                    Fermer
                  </button>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => {
                      setShowMessageModal(false)
                      handleRepondre(selectedReclamation)
                    }}
                  >
                    Répondre
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Réponse */}
        {showReponseModal && selectedReclamation && (
          <div className="modal-overlay" onClick={() => setShowReponseModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Répondre à la Réclamation</h2>
                <button className="modal-close" onClick={() => setShowReponseModal(false)}>
                  ×
                </button>
              </div>
              <div className="modal-body">
                <div style={{ marginBottom: '1rem', textAlign: 'left' }}>
                  <p><strong>Étudiant:</strong> {selectedReclamation.etudiant?.name}</p>
                  <p><strong>Sujet:</strong> {selectedReclamation.sujet}</p>
                  <p><strong>Message:</strong> {selectedReclamation.message}</p>
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label className="form-label">Statut:</label>
                  <select
                    value={statut}
                    onChange={(e) => setStatut(e.target.value)}
                    className="form-select"
                  >
                    <option value="en_attente">En attente</option>
                    <option value="en_cours">En cours</option>
                    <option value="resolu">Résolu</option>
                  </select>
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label className="form-label">Votre réponse:</label>
                  <textarea
                    className="form-input"
                    rows="5"
                    value={reponseText}
                    onChange={(e) => setReponseText(e.target.value)}
                    placeholder="Tapez votre réponse ici..."
                  />
                </div>
                {selectedReclamation.reponse && (
                  <div style={{ marginBottom: '1rem', padding: '0.5rem', background: '#f3f4f6', borderRadius: '4px' }}>
                    <strong>Réponse précédente:</strong>
                    <p style={{ marginTop: '0.5rem' }}>{selectedReclamation.reponse}</p>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                  <button className="btn btn-secondary" onClick={() => setShowReponseModal(false)}>
                    Annuler
                  </button>
                  <button className="btn btn-primary" onClick={handleSubmitReponse}>
                    Envoyer la réponse
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

export default ReclamationsBiblio

