import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import Modal from '../../components/Modal'
import { profAPI } from '../../api/api'
import './MesAnnoncesProf.css'

const FILIERES = ['IL', 'ADIA', 'TOUS']

const MesAnnoncesProf = () => {
  const [annonces, setAnnonces] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingAnnonce, setEditingAnnonce] = useState(null)
  const [formData, setFormData] = useState({
    titre: '',
    contenu: '',
    filiere: 'TOUS',
    publie: true,
    duree_affichage_jours: 7
  })

  useEffect(() => {
    fetchAnnonces()
  }, [])

  const fetchAnnonces = async () => {
    try {
      setLoading(true)
      const data = await profAPI.getMyAnnonces()
      setAnnonces(Array.isArray(data) ? data : (data?.data || []))
      setError('')
    } catch (err) {
      setError('Erreur lors du chargement des annonces')
      console.error('Erreur fetchAnnonces:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (annonce = null) => {
    if (annonce) {
      setEditingAnnonce(annonce)
      setFormData({
        titre: annonce.titre || '',
        contenu: annonce.contenu || '',
        filiere: annonce.filiere || 'TOUS',
        publie: annonce.publie !== undefined ? annonce.publie : true,
        duree_affichage_jours: annonce.duree_affichage_jours || 7
      })
    } else {
      setEditingAnnonce(null)
      setFormData({
        titre: '',
        contenu: '',
        filiere: 'TOUS',
        publie: true,
        duree_affichage_jours: 7
      })
    }
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingAnnonce(null)
      setFormData({
        titre: '',
        contenu: '',
        filiere: 'TOUS',
        publie: true,
        duree_affichage_jours: 7
      })
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      if (editingAnnonce) {
        await profAPI.updateAnnonce(editingAnnonce.id, formData)
      } else {
        await profAPI.createAnnonce(formData)
      }

      handleCloseModal()
      await fetchAnnonces()
    } catch (err) {
      const errorMsg = err.response?.data?.message || 
                      (err.response?.data?.errors ? 
                        Object.values(err.response.data.errors).flat().join(', ') : 
                        err.message)
      setError(errorMsg)
      alert(errorMsg)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette annonce ?')) {
      return
    }

    try {
      await profAPI.deleteAnnonce(id)
      await fetchAnnonces()
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message
      alert(errorMsg)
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
      <div className="mes-annonces-prof">
        <div className="page-header">
          <h1>Mes Annonces</h1>
          <button 
            className="btn btn-primary"
            onClick={() => handleOpenModal()}
          >
            + Nouvelle Annonce
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {annonces.length === 0 ? (
          <div className="empty-state">
            <p>Aucune annonce pour le moment.</p>
            <button 
              className="btn btn-primary"
              onClick={() => handleOpenModal()}
            >
              Créer votre première annonce
            </button>
          </div>
        ) : (
          <div className="annonces-list">
            {annonces.map(annonce => (
              <div key={annonce.id} className={`annonce-card ${!annonce.publie ? 'draft' : ''}`}>
                <div className="annonce-header">
                  <div>
                    <h3>{annonce.titre}</h3>
                    <div className="annonce-meta">
                      <span className="badge badge-filiere">{annonce.filiere}</span>
                      <span className={`badge ${annonce.publie ? 'badge-success' : 'badge-warning'}`}>
                        {annonce.publie ? 'Publiée' : 'Brouillon'}
                      </span>
                      <span className="date">
                        {new Date(annonce.date_publication).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      {annonce.duree_affichage_jours && (
                        <span className="duree-badge" style={{ 
                          background: '#e0e7ff', 
                          color: '#4338ca', 
                          padding: '0.25rem 0.75rem', 
                          borderRadius: '6px', 
                          fontSize: '0.875rem',
                          fontWeight: '500'
                        }}>
                          Durée: {annonce.duree_affichage_jours} jour(s)
                        </span>
                      )}
                      {annonce.date_expiration && (
                        <span className="date-expiration" style={{ 
                          color: '#64748b', 
                          fontSize: '0.875rem' 
                        }}>
                          Expire le {new Date(annonce.date_expiration).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="annonce-actions">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleOpenModal(annonce)}
                    >
                      ✏️ Modifier
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(annonce.id)}
                    >
                      🗑️ Supprimer
                    </button>
                  </div>
                </div>
                <div className="annonce-content">
                  <p>{annonce.contenu}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={editingAnnonce ? 'Modifier l\'annonce' : 'Nouvelle annonce'}
        >
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="titre" className="form-label">
                Titre *
              </label>
              <input
                type="text"
                id="titre"
                name="titre"
                className="form-input"
                value={formData.titre}
                onChange={handleChange}
                required
                placeholder="Titre de l'annonce"
              />
            </div>

            <div className="form-group">
              <label htmlFor="contenu" className="form-label">
                Contenu *
              </label>
              <textarea
                id="contenu"
                name="contenu"
                className="form-input"
                rows="6"
                value={formData.contenu}
                onChange={handleChange}
                required
                placeholder="Contenu de l'annonce..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="filiere" className="form-label">
                Filière *
              </label>
              <select
                id="filiere"
                name="filiere"
                className="form-input"
                value={formData.filiere}
                onChange={handleChange}
                required
              >
                {FILIERES.map(filiere => (
                  <option key={filiere} value={filiere}>
                    {filiere === 'TOUS' ? 'Toutes les filières' : filiere}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="duree_affichage_jours" className="form-label">
                Durée d'affichage *
              </label>
              <select
                id="duree_affichage_jours"
                name="duree_affichage_jours"
                className="form-input"
                value={formData.duree_affichage_jours}
                onChange={handleChange}
                required
              >
                <option value={1}>1 jour</option>
                <option value={2}>2 jours</option>
                <option value={3}>3 jours</option>
                <option value={7}>7 jours (1 semaine)</option>
                <option value={14}>14 jours (2 semaines)</option>
                <option value={30}>30 jours (1 mois)</option>
                <option value={60}>60 jours (2 mois)</option>
                <option value={90}>90 jours (3 mois)</option>
                <option value={180}>180 jours (6 mois)</option>
                <option value={365}>365 jours (1 an)</option>
              </select>
              <p className="form-hint" style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#64748b' }}>
                L'annonce sera automatiquement masquée après cette durée.
              </p>
            </div>

            <div className="form-group">
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  name="publie"
                  checked={formData.publie}
                  onChange={handleChange}
                />
                <span>Publier immédiatement</span>
              </label>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingAnnonce ? 'Modifier' : 'Créer'}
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
      </div>
    </Layout>
  )
}

export default MesAnnoncesProf



