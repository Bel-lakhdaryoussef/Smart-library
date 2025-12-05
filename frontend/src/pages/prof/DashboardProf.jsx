import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Layout from '../../components/Layout'
import BroadcastBanner from '../../components/BroadcastBanner'
import { profAPI } from '../../api/api'
import { useAuth } from '../../context/AuthContext'
import { BarChartComponent, LineChartComponent, PieChartComponent } from '../../components/StatsChart'
import '../../components/StatsChart.css'
import './DashboardProf.css'

const DashboardProf = () => {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [coursesData, statsData] = await Promise.all([
        profAPI.getMyCourses(),
        profAPI.getStats()
      ])
      
      setCourses(Array.isArray(coursesData?.data) ? coursesData.data : (coursesData || []))
      setStats(statsData)
    } catch (err) {
      console.error('Erreur:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="dashboard-loading-rfte">Chargement...</div>
      </Layout>
    )
  }

  const totalCours = stats?.total_cours || courses.length
  const recentCourses = courses.slice(0, 4)

  return (
    <Layout>
      <div className="dashboard-rfte">
        <BroadcastBanner />
        {/* HERO SECTION PROF */}
        <div className="dashboard-hero-rfte dashboard-hero-prof-rfte">
          <div className="dashboard-hero-bg-rfte">
            <img 
              src="https://images.unsplash.com/photo-1524178232363-1fb2b075b655?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" 
              alt="Teaching" 
              className="dashboard-hero-img-rfte"
            />
          </div>
          <div className="dashboard-hero-overlay-prof-rfte"></div>
          <div className="dashboard-hero-content-rfte dashboard-hero-content-prof-rfte">
            <div className="dashboard-hero-text-rfte">
              <span className="dashboard-hero-badge-rfte dashboard-hero-badge-prof-rfte">
                Espace Enseignant
              </span>
              <h1 className="dashboard-hero-title-rfte">Bonjour, Professeur {user?.name?.split(' ')[1] || user?.name?.split(' ')[0] || 'Professeur'}</h1>
              <p className="dashboard-hero-description-rfte">
                Contenus pédagogiques et suivi des modules.
                <br/>Vous avez actuellement <strong className="dashboard-hero-highlight-prof-rfte">{totalCours} cours publiés</strong>.
              </p>
            </div>
            <div className="dashboard-hero-actions-rfte">
              <Link to="/cours-prof" className="dashboard-hero-btn-primary-rfte dashboard-hero-btn-prof-rfte">
                <span>📤</span>
                Publier un cours
              </Link>
            </div>
          </div>
        </div>

        {/* Graphiques Statistiques */}
        {stats && stats.graphiques && (
          <div className="dashboard-prof-charts-grid-rfte">
            {/* Cours par filière */}
            {stats.graphiques.cours_par_filiere && stats.graphiques.cours_par_filiere.length > 0 && (
              <div className="dashboard-prof-chart-card-rfte">
                <PieChartComponent
                  data={stats.graphiques.cours_par_filiere.map(item => ({
                    name: item.filiere || 'N/A',
                    value: item.total
                  }))}
                  title="🎓 Répartition par Filière"
                  height={280}
                />
              </div>
            )}

            {/* Cours publiés par mois */}
            {stats.graphiques.cours_par_mois && stats.graphiques.cours_par_mois.length > 0 && (
              <div className="dashboard-prof-chart-card-rfte">
                <LineChartComponent
                  data={stats.graphiques.cours_par_mois.map(item => ({
                    name: new Date(item.mois + '-01').toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }),
                    total: item.total
                  }))}
                  dataKey="total"
                  nameKey="name"
                  title="📈 Cours Publiés par Mois (6 derniers mois)"
                  color="#8b5cf6"
                  height={280}
                />
              </div>
            )}
          </div>
        )}

        {/* VISUAL CARDS GRID */}
        <div className="dashboard-cards-grid-rfte dashboard-cards-grid-prof-rfte">
          <Link to="/cours-prof" className="dashboard-card-rfte dashboard-card-prof-courses-rfte">
            <div className="dashboard-card-bg-rfte">
              <img src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Cours" />
              <div className="dashboard-card-overlay-rfte dashboard-card-overlay-indigo-rfte"></div>
            </div>
            <div className="dashboard-card-content-rfte">
              <div className="dashboard-card-icon-large-rfte">📄</div>
              <h3 className="dashboard-card-title-rfte">Mes Cours</h3>
              <p className="dashboard-card-subtitle-rfte">Ajouter, Modifier, Supprimer</p>
            </div>
          </Link>

          <div className="dashboard-card-rfte dashboard-card-prof-stats-rfte">
            <div className="dashboard-card-content-stats-rfte">
              <div className="dashboard-card-stats-header-rfte">
                <div className="dashboard-card-stats-icon-wrapper-rfte dashboard-card-stats-icon-green-rfte">
                  <span className="dashboard-card-stats-icon-rfte">📈</span>
                </div>
                <span className="dashboard-card-stats-label-rfte">Engagement</span>
              </div>
              <div className="dashboard-card-stats-value-wrapper-rfte">
                <span className="dashboard-card-stats-value-rfte">1.2k</span>
                <span className="dashboard-card-stats-trend-rfte">
                  <span>↑</span> +12%
                </span>
              </div>
              <p className="dashboard-card-stats-description-rfte">Téléchargements ce mois-ci</p>
            </div>
          </div>

          <div className="dashboard-card-rfte dashboard-card-prof-audience-rfte">
            <div className="dashboard-card-content-stats-rfte">
              <div className="dashboard-card-stats-header-rfte">
                <div className="dashboard-card-stats-icon-wrapper-rfte dashboard-card-stats-icon-blue-rfte">
                  <span className="dashboard-card-stats-icon-rfte">👥</span>
                </div>
                <span className="dashboard-card-stats-label-rfte">Audience</span>
              </div>
              <div className="dashboard-card-stats-value-wrapper-rfte">
                <span className="dashboard-card-stats-value-rfte">142</span>
                <span className="dashboard-card-stats-unit-rfte">étudiants</span>
              </div>
              <p className="dashboard-card-stats-description-rfte">Inscrits dans vos filières</p>
            </div>
          </div>
        </div>

        {/* COURS RÉCENTS LIST */}
        <div className="dashboard-panel-rfte dashboard-panel-courses-rfte">
          <div className="dashboard-panel-header-rfte">
            <h2 className="dashboard-panel-title-rfte dashboard-panel-title-large-rfte">
              <span className="dashboard-panel-icon-rfte">⏰</span>
              Vos dernières publications
            </h2>
            <Link to="/cours-prof" className="dashboard-panel-link-rfte">
              Gérer tout <span>→</span>
            </Link>
          </div>
          <div className="dashboard-panel-courses-grid-rfte">
            {recentCourses.length === 0 ? (
              <div className="dashboard-panel-empty-center-rfte">
                Vous n'avez pas encore publié de cours.
              </div>
            ) : (
              recentCourses.map((course) => (
                <div key={course.id} className="dashboard-panel-course-item-rfte">
                  <div className="dashboard-panel-course-icon-rfte">📄</div>
                  <div className="dashboard-panel-course-content-rfte">
                    <div className="dashboard-panel-course-header-rfte">
                      <h4 className="dashboard-panel-course-title-rfte">{course.titre}</h4>
                      <span className="dashboard-panel-course-date-rfte">{new Date(course.created_at).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <div className="dashboard-panel-course-filieres-rfte">
                      {course.filieres && course.filieres.slice(0, 3).map((f, i) => (
                        <span key={i} className="dashboard-panel-course-filiere-rfte">{f.filiere}</span>
                      ))}
                      {course.filieres && course.filieres.length > 3 && (
                        <span className="dashboard-panel-course-filiere-more-rfte">+{course.filieres.length - 3}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default DashboardProf
