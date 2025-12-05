import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import Modal from '../../components/Modal'
import { studentAPI } from '../../api/api'
import './ReclamationsEtudiant.css'

const ReclamationsEtudiant = () => {
  const [reclamations, setReclamations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [showReponseModal, setShowReponseModal] = useState(false)
  const [selectedReponse, setSelectedReponse] = useState(null)
  const [formData, setFormData] = useState({
    sujet: '',
    message: ''
  })

  useEffect(() => {
    fetchReclamations()
  }, [])

  const fetchReclamations = async () => {
    try {
      const data = await studentAPI.getReclamations()
      setReclamations(data)
    } catch (err) {
      setError('Problème de chargement des réclamations')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = () => {
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setFormData({
      sujet: '',
      message: ''
    })
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [success])

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 5000)
      return () => clearTimeout(timer)
    }
  }, [error])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    try {
      await studentAPI.submitReclamation(formData)
      setSuccess('Réclamation envoyée.')
      handleCloseModal()
      fetchReclamations()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Problème lors de l\'envoi'
      )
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
          <div className="page-header-content">
            <div>
              <h1 className="page-title">📝 Mes Réclamations</h1>
              <p className="page-subtitle">Suivez l'état de vos réclamations et soumettez-en de nouvelles</p>
            </div>
            <button
              className="btn btn-primary btn-new-reclamation"
              onClick={handleOpenModal}
            >
              <span className="btn-icon">➕</span>
              Nouvelle réclamation
            </button>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
        <div className="card">
          {reclamations.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <h3>Aucune réclamation</h3>
              <p>Vous n'avez pas encore soumis de réclamation</p>
              <button
                className="btn btn-primary"
                onClick={handleOpenModal}
              >
                Créer ma première réclamation
              </button>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Sujet</th>
                    <th>Description</th>
                    <th>Date</th>
                    <th>Statut</th>
                    <th>Réponse</th>
                  </tr>
                </thead>
                <tbody>
                  {reclamations.map((reclamation) => (
                    <tr key={reclamation.id}>
                      <td className="table-id">#{reclamation.id}</td>
                      <td className="table-subject">
                        {reclamation.sujet}
                      </td>
                      <td className="table-message">
                        <span title={reclamation.message}>
                          {reclamation.message.length > 60
                            ? `${reclamation.message.substring(0, 60)}...`
                            : reclamation.message}
                        </span>
                      </td>
                      <td>
                        <span className="date-badge">
                          {new Date(reclamation.created_at).toLocaleDateString('fr-FR')}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${reclamation.statut}`}>
                          {reclamation.statut === 'en_attente' && '⏳ En attente'}
                          {reclamation.statut === 'en_cours' && '🔄 En cours'}
                          {reclamation.statut === 'resolu' && '✅ Résolu'}
                          {reclamation.statut === 'resolue' && '✅ Résolu'}
                          {!['en_attente', 'en_cours', 'resolu', 'resolue'].includes(reclamation.statut) && reclamation.statut}
                        </span>
                      </td>
                      <td className="table-reponse">
                        {reclamation.reponse ? (
                          <div className="reponse-content-box">
                            <p className="reponse-text">
                              {reclamation.reponse.length > 80
                                ? `${reclamation.reponse.substring(0, 80)}...`
                                : reclamation.reponse}
                            </p>
                            {reclamation.reponse.length > 80 && (
                              <button
                                className="btn-view-reponse"
                                onClick={() => {
                                  setSelectedReponse(reclamation)
                                  setShowReponseModal(true)
                                }}
                                title="Voir la réponse complète"
                              >
                                Voir plus
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="reponse-badge reponse-non">
                            <span className="reponse-icon">⏳</span>
                            En attente
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title="Nouvelle réclamation"
        >
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="sujet" className="form-label">
                Sujet
              </label>
              <input
                type="text"
                id="sujet"
                name="sujet"
                className="form-input"
                value={formData.sujet}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="message" className="form-label">
                Message
              </label>
              <textarea
                id="message"
                name="message"
                className="form-input"
                value={formData.message}
                onChange={handleChange}
                rows="4"
                required
              />
            </div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button type="submit" className="btn btn-primary">
                Soumettre
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCloseModal}
              >
                Annuler
              </button>
            </div>
          </form>
        </Modal>

        {/* Modal Réponse du Bibliothécaire */}
        {showReponseModal && selectedReponse && (
          <Modal
            isOpen={showReponseModal}
            onClose={() => {
              setShowReponseModal(false)
              setSelectedReponse(null)
            }}
            title="Réponse du Bibliothécaire"
          >
            <div className="reponse-detail-modal">
              <div className="reponse-detail-section">
                <div className="reponse-detail-item">
                  <strong>Sujet:</strong> {selectedReponse.sujet}
                </div>
                <div className="reponse-detail-item">
                  <strong>Votre message:</strong>
                  <p className="reponse-detail-message">{selectedReponse.message}</p>
                </div>
                <div className="reponse-detail-item">
                  <strong>Date de réclamation:</strong> {new Date(selectedReponse.created_at).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                </div>
                {selectedReponse.repondu_at && (
                  <div className="reponse-detail-item">
                    <strong>Date de réponse:</strong> {new Date(selectedReponse.repondu_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </div>
                )}
                <div className="reponse-detail-item">
                  <strong>Statut:</strong>
                  <span className={`badge badge-${selectedReponse.statut}`}>
                    {selectedReponse.statut === 'en_attente' && '⏳ En attente'}
                    {selectedReponse.statut === 'en_cours' && '🔄 En cours'}
                    {selectedReponse.statut === 'resolu' && '✅ Résolu'}
                    {selectedReponse.statut === 'resolue' && '✅ Résolu'}
                  </span>
                </div>
              </div>
              <div className="reponse-biblio-box">
                <strong>Réponse du bibliothécaire</strong>
                {selectedReponse.bibliothecaire && (
                  <span className="reponse-biblio-author">
                    par {selectedReponse.bibliothecaire.name}
                  </span>
                )}
                <p className="reponse-biblio-text">{selectedReponse.reponse}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setShowReponseModal(false)
                    setSelectedReponse(null)
                  }}
                >
                  Fermer
                </button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </Layout>
  )
}

export default ReclamationsEtudiant

