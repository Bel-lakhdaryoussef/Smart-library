import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import BroadcastBanner from '../../components/BroadcastBanner'
import { studentAPI } from '../../api/api'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { BarChartComponent, LineChartComponent, PieChartComponent, AreaChartComponent } from '../../components/StatsChart'
import '../../components/StatsChart.css'
import './DashboardEtudiant.css'

const DashboardEtudiant = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [courses, setCourses] = useState([])
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const [annonces, setAnnonces] = useState([])

  const fetchData = async () => {
    try {
      const [statsData, coursesData, loansData, annoncesData] = await Promise.all([
        studentAPI.getStats().catch(() => null),
        studentAPI.getCourses(),
        studentAPI.getEmprunts(),
        studentAPI.getAnnonces().catch(() => []) // Ne pas bloquer si les annonces échouent
      ])
      
      // Gérer la structure des données stats (peut être statsData.data ou statsData directement)
      setStats(statsData?.data || statsData || null)
      setCourses(Array.isArray(coursesData?.data) ? coursesData.data : (coursesData || []))
      setLoans(Array.isArray(loansData?.data) ? loansData.data : (loansData || []))
      setAnnonces(Array.isArray(annoncesData) ? annoncesData : (annoncesData?.data || []))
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

  const activeLoans = loans.filter(l => l.statut === 'en_cours' || l.statut === 'en_attente_validation').length
  const reservations = loans.filter(l => l.statut === 'en_attente_validation').length
  const recentCourses = courses.slice(0, 3)
  const activeLoansList = loans.filter(l => l.statut === 'en_cours' || l.statut === 'en_attente_validation' || l.statut === 'retard').slice(0, 3)
  const recentAnnonces = annonces.slice(0, 3)

  return (
    <Layout>
      <div className="dashboard-rfte">
        <BroadcastBanner />
        {/* Hero Section */}
        <div className="dashboard-hero-rfte dashboard-hero-student-rfte">
          <div className="dashboard-hero-bg-rfte">
            <img 
              src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" 
              alt="University" 
              className="dashboard-hero-img-rfte"
            />
          </div>
          <div className="dashboard-hero-content-rfte">
            <div className="dashboard-hero-text-rfte">
              <span className="dashboard-hero-badge-rfte">
                Filière {user?.filiere || 'N/A'}
              </span>
              <h1 className="dashboard-hero-title-rfte">Bonjour, {user?.name?.split(' ')[0] || 'Étudiant'} !</h1>
              <p className="dashboard-hero-description-rfte">
                Situation actuelle : <strong>{activeLoans} emprunt(s)</strong> actif(s), <strong>{reservations} réservation(s)</strong> et <strong>{recentAnnonces.length} nouvelle(s) annonce(s)</strong>.
              </p>
            </div>
            <Link to="/livres" className="dashboard-hero-btn-rfte">
              <span>📚</span>
              Consulter les livres
            </Link>
          </div>
        </div>

        {/* Cards Navigation Visuelle */}
        <div className="dashboard-cards-grid-rfte">
          <Link to="/cours-etudiant" className="dashboard-card-rfte dashboard-card-courses-rfte">
            <div className="dashboard-card-bg-rfte">
              <img src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Cours" />
              <div className="dashboard-card-overlay-rfte"></div>
            </div>
            <div className="dashboard-card-content-rfte">
              <div className="dashboard-card-text-rfte">
                <h3 className="dashboard-card-title-rfte">Mes Cours</h3>
                <p className="dashboard-card-subtitle-rfte">Accédez aux ressources de {user?.filiere || 'votre filière'}</p>
              </div>
              <div className="dashboard-card-arrow-rfte">→</div>
            </div>
          </Link>

          <Link to="/emprunts" className="dashboard-card-rfte dashboard-card-loans-rfte">
            <div className="dashboard-card-bg-rfte">
              <img src="https://images.unsplash.com/photo-1481627834876-b7833e8f5570?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Bibliothèque" />
              <div className="dashboard-card-overlay-rfte"></div>
            </div>
            <div className="dashboard-card-content-rfte">
              <div className="dashboard-card-text-rfte">
                <h3 className="dashboard-card-title-rfte">Mes Emprunts</h3>
                <p className="dashboard-card-subtitle-rfte">Suivre mes réservations et retours</p>
              </div>
              <div className="dashboard-card-arrow-rfte">→</div>
            </div>
          </Link>

          <Link to="/reclamations" className="dashboard-card-rfte dashboard-card-claims-rfte">
            <div className="dashboard-card-bg-rfte">
              <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Support" />
              <div className="dashboard-card-overlay-rfte"></div>
            </div>
            <div className="dashboard-card-content-rfte">
              <div className="dashboard-card-text-rfte">
                <h3 className="dashboard-card-title-rfte">Aide & Réclamations</h3>
                <p className="dashboard-card-subtitle-rfte">Besoin d'aide ? Contactez-nous</p>
              </div>
              <div className="dashboard-card-arrow-rfte">→</div>
            </div>
          </Link>

          <Link to="/annonces" className="dashboard-card-rfte dashboard-card-annonces-rfte">
            <div className="dashboard-card-bg-rfte">
              <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Annonces" />
              <div className="dashboard-card-overlay-rfte dashboard-card-overlay-purple-rfte"></div>
            </div>
            <div className="dashboard-card-content-rfte">
              <div className="dashboard-card-text-rfte">
                <h3 className="dashboard-card-title-rfte">Annonces</h3>
                <p className="dashboard-card-subtitle-rfte">
                  {recentAnnonces.length > 0 
                    ? `${recentAnnonces.length} nouvelle(s) annonce(s)`
                    : 'Consultez les annonces de vos professeurs'}
                </p>
              </div>
              <div className="dashboard-card-arrow-rfte">→</div>
            </div>
          </Link>
        </div>

        {/* Graphiques Statistiques */}
        {stats && stats.graphiques && (
          <div className="dashboard-etudiant-charts-grid-rfte">
            {/* Emprunts par statut */}
            {stats.graphiques.emprunts_par_statut && stats.graphiques.emprunts_par_statut.length > 0 && (
              <div className="dashboard-etudiant-chart-card-rfte">
                <PieChartComponent
                  data={stats.graphiques.emprunts_par_statut.map(item => ({
                    name: item.statut === 'en_cours' ? 'En cours' :
                          item.statut === 'en_retard' ? 'En retard' :
                          item.statut === 'retourne' ? 'Retourné' :
                          item.statut === 'en_attente_validation' ? 'En attente' : item.statut,
                    value: item.total
                  }))}
                  title="📖 Mes Emprunts par Statut"
                  height={280}
                />
              </div>
            )}

            {/* Historique des emprunts */}
            {stats.graphiques.historique_emprunts && stats.graphiques.historique_emprunts.length > 0 && (
              <div className="dashboard-etudiant-chart-card-rfte">
                <AreaChartComponent
                  data={stats.graphiques.historique_emprunts.map(item => ({
                    name: new Date(item.mois + '-01').toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }),
                    total: item.total
                  }))}
                  dataKey="total"
                  nameKey="name"
                  title="📈 Historique des Emprunts (6 derniers mois)"
                  color="#10b981"
                  height={280}
                />
              </div>
            )}

            {/* Livres favoris */}
            {stats.graphiques.livres_favoris && stats.graphiques.livres_favoris.length > 0 && (
              <div className="dashboard-etudiant-chart-card-rfte dashboard-etudiant-chart-card-full-rfte">
                <BarChartComponent
                  data={stats.graphiques.livres_favoris.map(item => ({
                    name: item.titre?.length > 20 ? item.titre.substring(0, 20) + '...' : item.titre,
                    total: item.total_emprunts || 0
                  }))}
                  dataKey="total"
                  nameKey="name"
                  title="⭐ Mes Livres les Plus Empruntés"
                  color="#f59e0b"
                  height={300}
                />
              </div>
            )}
          </div>
        )}

        {/* Dernière Annonce - Section Principale */}
        {recentAnnonces.length > 0 && (
          <div className="dashboard-annonce-featured-rfte">
            <div className="dashboard-annonce-featured-header-rfte">
              <div className="dashboard-annonce-featured-badge-rfte">
                <span className="dashboard-annonce-featured-icon-rfte">📢</span>
                <span>Dernière Annonce</span>
              </div>
              <Link to="/annonces" className="dashboard-annonce-featured-link-rfte">
                Voir toutes les annonces →
              </Link>
            </div>
            <div className="dashboard-annonce-featured-content-rfte">
              <h3 className="dashboard-annonce-featured-title-rfte">{recentAnnonces[0].titre}</h3>
              <p className="dashboard-annonce-featured-text-rfte">
                {recentAnnonces[0].contenu?.length > 150 
                  ? `${recentAnnonces[0].contenu.substring(0, 150)}...` 
                  : recentAnnonces[0].contenu}
              </p>
              <div className="dashboard-annonce-featured-meta-rfte">
                <span className="dashboard-annonce-featured-author-rfte">
                  Par {recentAnnonces[0].prof?.name || 'Professeur'}
                </span>
                <span className="dashboard-annonce-featured-date-rfte">
                  {new Date(recentAnnonces[0].date_publication || recentAnnonces[0].created_at).toLocaleDateString('fr-FR', { 
                    day: 'numeric', 
                    month: 'long', 
                    year: 'numeric' 
                  })}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Section Détails */}
        <div className="dashboard-details-grid-rfte">
          {/* Derniers cours ajoutés */}
          <div className="dashboard-panel-rfte">
            <div className="dashboard-panel-header-rfte">
              <h3 className="dashboard-panel-title-rfte">
                <span className="dashboard-panel-icon-rfte">🎓</span>
                Nouveaux cours en {user?.filiere || 'votre filière'}
              </h3>
              <Link to="/cours-etudiant" className="dashboard-panel-link-rfte">Voir tout</Link>
            </div>
            <div className="dashboard-panel-content-rfte">
              {recentCourses.length > 0 ? (
                recentCourses.map(course => (
                  <div key={course.id} className="dashboard-panel-item-rfte">
                    <div className="dashboard-panel-item-icon-rfte">📚</div>
                    <div className="dashboard-panel-item-text-rfte">
                      <h4 className="dashboard-panel-item-title-rfte">{course.titre}</h4>
                      <p className="dashboard-panel-item-description-rfte">{course.description?.substring(0, 50) || 'Aucune description'}...</p>
                      <span className="dashboard-panel-item-date-rfte">Ajouté le {new Date(course.created_at).toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="dashboard-panel-empty-rfte">Aucun nouveau cours.</p>
              )}
            </div>
          </div>


          {/* Emprunts en cours */}
          <div className="dashboard-panel-rfte">
            <div className="dashboard-panel-header-rfte">
              <h3 className="dashboard-panel-title-rfte">
                <span className="dashboard-panel-icon-rfte">⏰</span>
                Activité Récente
              </h3>
              <Link to="/emprunts" className="dashboard-panel-link-rfte">Détails</Link>
            </div>
            <div className="dashboard-panel-content-rfte">
              {activeLoansList.length > 0 ? (
                activeLoansList.map(loan => (
                  <div key={loan.id} className={`dashboard-panel-loan-rfte ${loan.statut === 'en_attente_validation' ? 'dashboard-panel-loan-reserved-rfte' : 'dashboard-panel-loan-active-rfte'}`}>
                    <h4 className="dashboard-panel-loan-title-rfte">{loan.livre?.titre || 'Livre'}</h4>
                    <div className="dashboard-panel-loan-meta-rfte">
                      <span className="dashboard-panel-loan-date-rfte">
                        {loan.statut === 'en_attente_validation' ? 'Réservé le' : 'Emprunté le'} {new Date(loan.date_emprunt).toLocaleDateString('fr-FR')}
                      </span>
                      <span className={`dashboard-panel-loan-status-rfte ${loan.statut === 'retard' ? 'dashboard-panel-loan-overdue-rfte' : loan.statut === 'en_attente_validation' ? 'dashboard-panel-loan-reserved-text-rfte' : 'dashboard-panel-loan-active-text-rfte'}`}>
                        {loan.statut === 'retard' ? 'En retard !' : loan.statut === 'en_attente_validation' ? 'En attente de retrait' : `Retour le ${new Date(loan.date_retour_prevue).toLocaleDateString('fr-FR')}`}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="dashboard-panel-empty-center-rfte">
                  <span className="dashboard-panel-empty-icon-rfte">📖</span>
                  <p>Aucun emprunt en cours</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default DashboardEtudiant
