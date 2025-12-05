import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import LayoutBiblio from '../../components/LayoutBiblio'
import BroadcastBanner from '../../components/BroadcastBanner'
import { biblioAPI } from '../../api/api'
import { useAuth } from '../../context/AuthContext'
import { BarChartComponent, PieChartComponent, AreaChartComponent } from '../../components/StatsChart'
import '../../components/StatsChart.css'
import './DashboardBiblio.css'

const DashboardBiblio = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [reservations, setReservations] = useState([])
  const [reclamations, setReclamations] = useState([])
  const [overdueLoans, setOverdueLoans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [statsData, empruntsData, reclamationsData] = await Promise.all([
        biblioAPI.getStats(),
        biblioAPI.getEmprunts(),
        biblioAPI.getReclamations()
      ])
      
      setStats(statsData)
      
      const emprunts = Array.isArray(empruntsData?.data) ? empruntsData.data : (empruntsData || [])
      const pendingReservations = emprunts
        .filter(e => e.statut === 'en_attente_validation')
        .slice(0, 4)
      setReservations(pendingReservations)
      
      const overdue = emprunts
        .filter(e => e.statut === 'retard')
        .slice(0, 4)
      setOverdueLoans(overdue)
      
      const reclamationsList = Array.isArray(reclamationsData?.data) ? reclamationsData.data : (reclamationsData || [])
      const pendingReclamations = reclamationsList
        .filter(r => r.statut === 'en_attente')
        .slice(0, 3)
      setReclamations(pendingReclamations)
    } catch (err) {
      console.error('Erreur:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <LayoutBiblio>
        <div className="dashboard-loading-rfte">Chargement...</div>
      </LayoutBiblio>
    )
  }

  const pendingReservationsCount = reservations.length
  const pendingReclamationsCount = reclamations.length
  const delaysCount = stats?.emprunts_retard || overdueLoans.length

  return (
    <LayoutBiblio>
      <div className="dashboard-rfte">
        <BroadcastBanner />
        {/* HERO SECTION */}
        <div className="dashboard-hero-rfte dashboard-hero-librarian-rfte">
          <div className="dashboard-hero-bg-rfte">
            <img 
              src="https://images.unsplash.com/photo-1481627834876-b7833e8f5570?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" 
              alt="Library Control" 
              className="dashboard-hero-img-rfte"
            />
          </div>
          <div className="dashboard-hero-content-rfte dashboard-hero-content-librarian-rfte">
            <div className="dashboard-hero-text-rfte">
              <span className="dashboard-hero-badge-rfte dashboard-hero-badge-librarian-rfte">
                Administration
              </span>
              <h1 className="dashboard-hero-title-rfte">Centre de Gestion</h1>
              <p className="dashboard-hero-description-rfte">
                Bonjour {user?.name?.split(' ')[0] || 'Bibliothécaire'}. Vous avez <strong className="dashboard-hero-highlight-purple-rfte">{pendingReservationsCount} réservations</strong> à valider et <strong className="dashboard-hero-highlight-orange-rfte">{delaysCount} retards</strong> à gérer.
              </p>
            </div>
            <div className="dashboard-hero-actions-rfte">
              <Link to="/biblio/emprunts" className="dashboard-hero-btn-primary-rfte">
                <span>🎫</span>
                Valider Retraits
              </Link>
              <Link to="/biblio/livres" className="dashboard-hero-btn-secondary-rfte">
                Catalogue
              </Link>
            </div>
          </div>
        </div>

        {/* VISUAL NAVIGATION CARDS */}
        <div className="dashboard-cards-grid-rfte">
          <Link to="/biblio/emprunts" className="dashboard-card-rfte dashboard-card-loans-biblio-rfte">
            <div className="dashboard-card-bg-rfte">
              <img src="https://images.unsplash.com/photo-1532012197267-da84d127e765?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Prêts" />
              <div className="dashboard-card-overlay-rfte dashboard-card-overlay-blue-rfte"></div>
            </div>
            <div className="dashboard-card-content-rfte">
              <div className="dashboard-card-icon-large-rfte">📖</div>
              <h3 className="dashboard-card-title-rfte">Prêts & Retours</h3>
              <p className="dashboard-card-subtitle-rfte">Scanner et valider</p>
            </div>
          </Link>

          <Link to="/biblio/livres" className="dashboard-card-rfte dashboard-card-inventory-rfte">
            <div className="dashboard-card-bg-rfte">
              <img src="https://images.unsplash.com/photo-1495446815901-a7297e633e8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Catalogue" />
              <div className="dashboard-card-overlay-rfte dashboard-card-overlay-green-rfte"></div>
            </div>
            <div className="dashboard-card-content-rfte">
              <div className="dashboard-card-icon-large-rfte">📚</div>
              <h3 className="dashboard-card-title-rfte">Inventaire</h3>
              <p className="dashboard-card-subtitle-rfte">Consulter les livres</p>
            </div>
          </Link>

          <Link to="/biblio/reclamations" className="dashboard-card-rfte dashboard-card-reclamations-rfte">
            <div className="dashboard-card-bg-rfte">
              <img src="https://images.unsplash.com/photo-1521791136064-7986c2920216?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Support" />
              <div className="dashboard-card-overlay-rfte dashboard-card-overlay-orange-rfte"></div>
            </div>
            <div className="dashboard-card-content-rfte">
              <div className="dashboard-card-header-rfte">
                <div className="dashboard-card-icon-large-rfte">💬</div>
                {pendingReclamationsCount > 0 && (
                  <span className="dashboard-card-badge-rfte">{pendingReclamationsCount} Action(s)</span>
                )}
              </div>
              <h3 className="dashboard-card-title-rfte">Réclamations</h3>
              <p className="dashboard-card-subtitle-rfte">Support utilisateurs</p>
            </div>
          </Link>
        </div>

        {/* Graphiques Statistiques */}
        {stats && stats.graphiques && (
          <div className="dashboard-biblio-charts-grid-rfte">
            {/* Emprunts par statut */}
            {stats.graphiques.emprunts_par_statut && stats.graphiques.emprunts_par_statut.length > 0 && (
              <div className="dashboard-biblio-chart-card-rfte">
                <PieChartComponent
                  data={stats.graphiques.emprunts_par_statut.map(item => ({
                    name: item.statut === 'en_cours' ? 'En cours' :
                          item.statut === 'en_retard' ? 'En retard' :
                          item.statut === 'retourne' ? 'Retourné' :
                          item.statut === 'en_attente_validation' ? 'En attente' : item.statut,
                    value: item.total
                  }))}
                  title="📖 Emprunts par Statut"
                  height={280}
                />
              </div>
            )}

            {/* Réclamations par statut */}
            {stats.graphiques.reclamations_par_statut && stats.graphiques.reclamations_par_statut.length > 0 && (
              <div className="dashboard-biblio-chart-card-rfte">
                <PieChartComponent
                  data={stats.graphiques.reclamations_par_statut.map(item => ({
                    name: item.statut === 'en_attente' ? 'En attente' :
                          item.statut === 'en_cours' ? 'En cours' :
                          item.statut === 'resolu' ? 'Résolu' : item.statut,
                    value: item.total
                  }))}
                  title="⚠️ Réclamations par Statut"
                  height={280}
                />
              </div>
            )}

            {/* Emprunts des 7 derniers jours */}
            {stats.graphiques.emprunts_7_jours && stats.graphiques.emprunts_7_jours.length > 0 && (
              <div className="dashboard-biblio-chart-card-rfte dashboard-biblio-chart-card-full-rfte">
                <AreaChartComponent
                  data={stats.graphiques.emprunts_7_jours.map(item => ({
                    name: new Date(item.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
                    total: item.total
                  }))}
                  dataKey="total"
                  nameKey="name"
                  title="📈 Emprunts des 7 Derniers Jours"
                  color="#2563eb"
                  height={300}
                />
              </div>
            )}
          </div>
        )}

        {/* LISTS GRID */}
        <div className="dashboard-details-grid-rfte">
          {/* Réservations */}
          <div className="dashboard-panel-rfte dashboard-panel-reservations-rfte">
            <div className="dashboard-panel-header-rfte dashboard-panel-header-purple-rfte">
              <h3 className="dashboard-panel-title-rfte">
                <span className="dashboard-panel-dot-rfte dashboard-panel-dot-purple-rfte"></span>
                Réservations
              </h3>
              <Link to="/biblio/emprunts" className="dashboard-panel-link-small-rfte">Tout voir</Link>
            </div>
            <div className="dashboard-panel-content-rfte">
              {reservations.length > 0 ? (
                reservations.map(loan => (
                  <div key={loan.id} className="dashboard-panel-reservation-item-rfte">
                    <div className="dashboard-panel-reservation-icon-rfte">🎫</div>
                    <div className="dashboard-panel-reservation-text-rfte">
                      <p className="dashboard-panel-reservation-title-rfte">{loan.livre?.titre || 'Livre'}</p>
                      <p className="dashboard-panel-reservation-meta-rfte">{loan.etudiant?.name || 'Étudiant'} • {new Date(loan.date_emprunt).toLocaleDateString('fr-FR')}</p>
                    </div>
                    <Link to="/biblio/emprunts" className="dashboard-panel-reservation-btn-rfte">Valider</Link>
                  </div>
                ))
              ) : (
                <div className="dashboard-panel-empty-center-rfte">Aucune réservation en attente.</div>
              )}
            </div>
          </div>

          {/* Réclamations */}
          <div className="dashboard-panel-rfte dashboard-panel-reclamations-rfte">
            <div className="dashboard-panel-header-rfte dashboard-panel-header-orange-rfte">
              <h3 className="dashboard-panel-title-rfte">
                <span className="dashboard-panel-dot-rfte dashboard-panel-dot-orange-rfte"></span>
                Réclamations
              </h3>
              <Link to="/biblio/reclamations" className="dashboard-panel-link-small-rfte">Gérer</Link>
            </div>
            <div className="dashboard-panel-content-rfte">
              {reclamations.length > 0 ? (
                reclamations.map(claim => (
                  <div key={claim.id} className="dashboard-panel-reclamation-item-rfte">
                    <div className="dashboard-panel-reclamation-header-rfte">
                      <span className="dashboard-panel-reclamation-title-rfte">{claim.titre || 'Sans titre'}</span>
                      <span className="dashboard-panel-reclamation-date-rfte">{new Date(claim.created_at).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <p className="dashboard-panel-reclamation-description-rfte">{claim.description || ''}</p>
                    <div className="dashboard-panel-reclamation-footer-rfte">
                      <div className="dashboard-panel-reclamation-user-rfte">
                        <div className="dashboard-panel-reclamation-avatar-rfte">
                          {claim.etudiant?.name?.[0]?.toUpperCase() || 'E'}
                        </div>
                        <span className="dashboard-panel-reclamation-user-name-rfte">{claim.etudiant?.name || 'Étudiant'}</span>
                      </div>
                      <Link to="/biblio/reclamations" className="dashboard-panel-reclamation-reply-rfte">
                        Répondre <span>→</span>
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="dashboard-panel-empty-center-rfte">Aucune réclamation.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </LayoutBiblio>
  )
}

export default DashboardBiblio
