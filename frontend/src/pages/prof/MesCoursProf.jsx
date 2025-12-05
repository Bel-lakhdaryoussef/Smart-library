import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import Modal from '../../components/Modal'
import { profAPI } from '../../api/api'
import './MesCoursProf.css'

const FILIERES = ['IL', 'ADIA']

const MesCoursProf = () => {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)
  const [formData, setFormData] = useState({
    titre: '',
    filieres: ['IL'],
    description: '',
    fichier: null
  })

  useEffect(() => {
    fetchCourses()
  }, [])

  const fetchCourses = async () => {
    try {
      const data = await profAPI.getMyCourses()
      setCourses(data)
    } catch (err) {
      setError('Erreur lors du chargement des cours')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (course = null) => {
    if (course) {
      setEditingCourse(course)
      const courseFilieres = course.filieres && Array.isArray(course.filieres) && course.filieres.length > 0
        ? course.filieres.map(f => f.filiere || f)
        : (course.filiere ? [course.filiere] : ['IL'])
      setFormData({
        titre: course.titre || '',
        filieres: courseFilieres,
        description: course.description || '',
        fichier: null
      })
    } else {
      setEditingCourse(null)
      setFormData({
        titre: '',
        filieres: ['IL'],
        description: '',
        fichier: null
      })
    }
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingCourse(null)
    setFormData({
      titre: '',
      filieres: ['IL'],
      description: '',
      fichier: null
    })
  }

  const handleChange = (e) => {
    if (e.target.name === 'fichier') {
      setFormData({
        ...formData,
        fichier: e.target.files[0]
      })
    } else {
      setFormData({
        ...formData,
        [e.target.name]: e.target.value
      })
    }
  }

  const handleFiliereToggle = (filiere) => {
    setFormData((prev) => {
      const currentFilieres = prev.filieres || []
      if (currentFilieres.includes(filiere)) {
        // Si la filière est déjà sélectionnée, la retirer (mais garder au moins une)
        if (currentFilieres.length > 1) {
          return {
            ...prev,
            filieres: currentFilieres.filter(f => f !== filiere)
          }
        }
        return prev // Garder au moins une filière
      } else {
        // Ajouter la filière
        return {
          ...prev,
          filieres: [...currentFilieres, filiere]
        }
      }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.filieres || formData.filieres.length === 0) {
      setError('Veuillez sélectionner au moins une filière')
      return
    }

    const submitData = new FormData()
    submitData.append('titre', formData.titre)
    // Envoyer chaque filière séparément
    formData.filieres.forEach((filiere) => {
      submitData.append('filieres[]', filiere)
    })
    submitData.append('description', formData.description)
    if (formData.fichier) {
      submitData.append('fichier', formData.fichier)
    }

    try {
      if (editingCourse) {
        await profAPI.updateCourse(editingCourse.id, submitData)
      } else {
        await profAPI.publishCourse(submitData)
      }
      handleCloseModal()
      fetchCourses()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Erreur lors de l\'enregistrement'
      )
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce cours ?')) {
      return
    }

    try {
      await profAPI.deleteCourse(id)
      setCourses(courses.filter((course) => course.id !== id))
    } catch (err) {
      setError('Erreur lors de la suppression')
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
              <h1 className="page-title">📚 Mes Cours</h1>
              <p className="page-subtitle">Publier et modifier vos cours</p>
            </div>
            <button
              className="btn btn-primary btn-publish"
              onClick={() => handleOpenModal()}
            >
              <span className="btn-icon">➕</span>
              Publier un cours
            </button>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="courses-grid">
          {courses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📖</div>
              <h3>Aucun cours publié</h3>
              <p>Commencez par publier votre premier cours pour vos étudiants</p>
              <button
                className="btn btn-primary"
                onClick={() => handleOpenModal()}
              >
                Publier mon premier cours
              </button>
            </div>
          ) : (
            courses.map((course) => (
              <div key={course.id} className="course-card">
                <div className="course-card-header">
                  <div className="course-icon">📘</div>
                  <h3>{course.titre}</h3>
                </div>
                <p className="course-description">{course.description}</p>
                <div className="course-meta-container">
                  <div className="course-meta-badge">
                    <span className="meta-icon">🏷️</span>
                    <span>
                      {Array.isArray(course.filieres) && course.filieres.length > 0
                        ? course.filieres.map((f) => f.filiere ?? f).join(', ')
                        : course.filiere || 'N/A'}
                    </span>
                  </div>
                  {course.created_at && (
                    <div className="course-date">
                      <span className="meta-icon">📅</span>
                      <span>{new Date(course.created_at).toLocaleDateString('fr-FR')}</span>
                    </div>
                  )}
                </div>
                <div className="course-actions">
                  <button
                    className="btn btn-secondary btn-sm btn-edit"
                    onClick={() => handleOpenModal(course)}
                  >
                    <span className="btn-icon">✏️</span>
                    Modifier
                  </button>
                  <button
                    className="btn btn-danger btn-sm btn-delete"
                    onClick={() => handleDelete(course.id)}
                  >
                    <span className="btn-icon">🗑️</span>
                    Supprimer
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={editingCourse ? 'Modifier le cours' : 'Publier un cours'}
        >
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="titre" className="form-label">
                Titre
              </label>
              <input
                type="text"
                id="titre"
                name="titre"
                className="form-input"
                value={formData.titre}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Filière(s)</label>
              <div className="filieres-checkboxes">
                {FILIERES.map((code) => {
                  const isChecked = formData.filieres?.includes(code) || false
                  return (
                    <label 
                      key={code} 
                      className={`filiere-checkbox-label ${isChecked ? 'filiere-checkbox-checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleFiliereToggle(code)}
                        className="filiere-checkbox"
                      />
                      <span className="filiere-checkbox-text">{code}</span>
                    </label>
                  )
                })}
              </div>
              <p className="form-hint">
                Sélectionnez une ou plusieurs filières pour ce cours.
              </p>
            </div>
            <div className="form-group">
              <label htmlFor="description" className="form-label">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                className="form-input"
                value={formData.description}
                onChange={handleChange}
                rows="4"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="fichier" className="form-label">
                Fichier {editingCourse && '(laisser vide pour ne pas modifier)'}
              </label>
              <input
                type="file"
                id="fichier"
                name="fichier"
                className="form-input"
                accept=".pdf,application/pdf"
                onChange={handleChange}
                required={!editingCourse}
              />
              <p className="form-hint" style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Format accepté : PDF uniquement
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button type="submit" className="btn btn-primary">
                {editingCourse ? 'Modifier' : 'Publier'}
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

export default MesCoursProf

