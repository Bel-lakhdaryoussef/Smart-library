import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import { adminAPI } from '../../api/api'
import api from '../../api/api'
import './CoursesManagement.css'

const CoursesManagement = () => {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingStats, setLoadingStats] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchCourses()
  }, [])

  const fetchCourses = async () => {
    try {
      setLoading(true)
      setLoadingStats(true)
      setError('')
      
      // Appel direct à l'API pour voir la structure complète
      const rawResponse = await api.get('/cours')
      const response = rawResponse.data
      
      // Le backend retourne une pagination Laravel : { data: [...], current_page, total, ... }
      // Structure: { data: [...], current_page: 1, total: 10, per_page: 20, ... }
      let coursesList = []
      
      if (Array.isArray(response)) {
        // Si c'est directement un tableau
        coursesList = response
      } else if (response?.data && Array.isArray(response.data)) {
        // Si c'est un objet paginé avec data
        coursesList = response.data
      }
      
      setCourses(coursesList)
    } catch (err) {
      console.error('Erreur fetchCourses:', err)
      setError('Problème de chargement: ' + (err.message || 'Erreur'))
      setCourses([])
    } finally {
      setLoading(false)
      setLoadingStats(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce cours ?')) {
      return
    }

    try {
      await adminAPI.deleteCourse(id)
      setCourses(courses.filter((course) => course.id !== id))
      setError('') // Effacer les erreurs précédentes en cas de succès
    } catch (err) {
      const errorMessage = err.response?.data?.message || 
                          (err.response?.data?.errors ? 
                            Object.values(err.response.data.errors).flat().join(', ') : 
                            'Problème de suppression')
      setError(errorMessage)
      console.error('Erreur suppression cours:', err)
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
            <h1 className="page-title">📚 Gestion des Cours</h1>
            <p className="page-subtitle">Cours publiés par les professeurs</p>
          </div>
          <div className="courses-stats">
            <div className="stat-card">
              {loadingStats ? (
                <div className="stat-spinner"></div>
              ) : (
                <span className="stat-number">{courses.length || 0}</span>
              )}
              <span className="stat-label">Cours total</span>
            </div>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="card">
          {courses.length === 0 ? (
            <div className="empty-state-table">
              <div className="empty-state-icon">📖</div>
              <h3>Aucun cours trouvé</h3>
              <p>Les professeurs n'ont pas encore publié de cours</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Titre</th>
                    <th>Description</th>
                    <th>Professeur</th>
                    <th>Filière(s)</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course) => (
                    <tr key={course.id}>
                      <td className="table-id">#{course.id}</td>
                      <td className="table-title">
                        <div className="title-wrapper">
                          <span className="title-icon">📘</span>
                          <span>{course.titre}</span>
                        </div>
                      </td>
                      <td className="table-description">
                        {course.description ? (
                          <span title={course.description}>
                            {course.description.length > 50
                              ? `${course.description.substring(0, 50)}...`
                              : course.description}
                          </span>
                        ) : (
                          <span className="text-muted">N/A</span>
                        )}
                      </td>
                      <td>
                        <div className="prof-badge">
                          <span className="prof-icon">👤</span>
                          <span>{course.prof?.name || course.prof_id || 'N/A'}</span>
                        </div>
                      </td>
                      <td>
                        {Array.isArray(course.filieres) && course.filieres.length > 0 ? (
                          <div className="filieres-tags">
                            {course.filieres.map((f, idx) => (
                              <span key={idx} className="filiere-tag">
                                {f.filiere ?? f}
                              </span>
                            ))}
                          </div>
                        ) : course.filiere ? (
                          <span className="filiere-tag">{course.filiere}</span>
                        ) : (
                          <span className="text-muted">N/A</span>
                        )}
                      </td>
                      <td>
                        {course.created_at ? (
                          <span className="date-badge">
                            {new Date(course.created_at).toLocaleDateString('fr-FR')}
                          </span>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm btn-delete"
                          onClick={() => handleDelete(course.id)}
                          title="Supprimer ce cours"
                        >
                          <span className="btn-icon">🗑️</span>
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}

export default CoursesManagement

