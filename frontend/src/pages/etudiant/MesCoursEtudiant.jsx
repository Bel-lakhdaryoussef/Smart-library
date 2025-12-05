import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import { studentAPI } from '../../api/api'
import { useAuth } from '../../context/AuthContext'
import './MesCoursEtudiant.css'

const MesCoursEtudiant = () => {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user } = useAuth()

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    fetchCourses()
  }, [user])

  const getCourseFilieres = (course) => {
    if (Array.isArray(course.filieres) && course.filieres.length > 0) {
      return course.filieres.map((filiere) => filiere.filiere ?? filiere)
    }
    return course.filiere ? [course.filiere] : []
  }

  const shouldFilterByFiliere =
    user?.role === 'etudiant' && Boolean(user?.filiere)

  const fetchCourses = async () => {
    try {
      const coursesData = await studentAPI.getCourses()
      const filteredCourses = shouldFilterByFiliere
        ? coursesData.filter((course) => {
                const courseFilieres = getCourseFilieres(course)
                return (
                  courseFilieres.length === 0 ||
                  courseFilieres.includes(user.filiere)
                )
          })
        : coursesData
      setCourses(filteredCourses)
    } catch (err) {
      setError('Erreur lors du chargement des cours')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (courseId) => {
    try {
      const response = await studentAPI.downloadCourse(courseId)
      
      // Récupérer le nom du fichier depuis les headers
      const contentDisposition = response.headers['content-disposition']
      let filename = `cours-${courseId}.pdf`
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/)
        if (filenameMatch) {
          filename = filenameMatch[1]
        }
      }
      
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      
      alert('✅ Téléchargement terminé')
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Erreur lors du téléchargement'
      alert(errorMessage)
      console.error('Erreur téléchargement cours:', err)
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
            <h1 className="page-title">📚 Mes Cours</h1>
            <p className="page-subtitle">Accédez à tous vos cours et téléchargez les documents</p>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="courses-grid">
          {courses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📖</div>
              <h3>Aucun cours disponible</h3>
              <p>Vos professeurs n'ont pas encore publié de cours pour votre filière</p>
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
                  {course.module && (
                    <div className="course-meta-badge">
                      <span className="meta-icon">📦</span>
                      <span>{course.module}</span>
                    </div>
                  )}
                  {getCourseFilieres(course).length > 0 && (
                    <div className="course-meta-badge">
                      <span className="meta-icon">🏷️</span>
                      <span>{getCourseFilieres(course).join(', ')}</span>
                    </div>
                  )}
                  <div className="course-prof">
                    <span className="meta-icon">👤</span>
                    <span>{course.prof?.name || 'N/A'}</span>
                  </div>
                </div>
                <button
                  className="btn btn-primary btn-download"
                  onClick={() => handleDownload(course.id)}
                >
                  <span className="btn-icon">⬇️</span>
                  Télécharger le cours
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </Layout>
  )
}

export default MesCoursEtudiant

