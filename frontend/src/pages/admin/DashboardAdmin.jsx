import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import { adminAPI } from '../../api/api'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { BarChartComponent, LineChartComponent, PieChartComponent, AreaChartComponent } from '../../components/StatsChart'
import '../../components/StatsChart.css'
import './DashboardAdmin.css'

const DashboardAdmin = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [adminTab, setAdminTab] = useState('overview')
  
  // Control Center states
  const [broadcast, setBroadcast] = useState({ message: '', type: 'info', active: false })
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const [loadingControl, setLoadingControl] = useState(false)

  useEffect(() => {
    fetchStats()
  }, [])

  useEffect(() => {
    if (adminTab === 'control') {
      fetchControlData()
    }
  }, [adminTab])

  const fetchStats = async () => {
    try {
      const response = await adminAPI.getStats()
      // Le backend retourne { message: "...", data: { ... } }
      setStats(response?.data || response || {})
    } catch (err) {
      setError('Problème de chargement')
      console.error('Erreur stats:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchControlData = async () => {
    try {
      setLoadingControl(true)
      const [broadcastData, maintenanceData] = await Promise.all([
        adminAPI.getBroadcast().catch(() => ({ message: '', type: 'info', active: false })),
        adminAPI.getMaintenanceMode().catch(() => ({ enabled: false })),
      ])
      
      setBroadcast(broadcastData || { message: '', type: 'info', active: false })
      setMaintenanceMode(maintenanceData?.enabled || false)
    } catch (err) {
      console.error('Erreur chargement contrôle:', err)
    } finally {
      setLoadingControl(false)
    }
  }

  const handleExportUsers = async () => {
    try {
      const response = await adminAPI.exportUsers()
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `utilisateurs_${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      console.error('Erreur export utilisateurs:', err)
      alert('Problème d\'export')
    }
  }

  const handleExportBooks = async () => {
    try {
      const response = await adminAPI.exportBooks()
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `livres_${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      console.error('Erreur export livres:', err)
      alert('Problème d\'export')
    }
  }

  const handlePublishBroadcast = async () => {
    try {
      const message = document.querySelector('.dashboard-admin-textarea-rfte')?.value || ''
      const type = document.querySelector('.dashboard-admin-select-rfte')?.value || 'info'
      
      if (!message.trim()) {
        alert('Veuillez saisir un message')
        return
      }

      await adminAPI.updateBroadcast({ message, type, active: true })
      setBroadcast({ message, type, active: true })
      alert('Annonce publiée')
      fetchControlData()
    } catch (err) {
      console.error('Erreur publication annonce:', err)
      alert('Problème de publication')
    }
  }

  const handleDisableBroadcast = async () => {
    try {
      await adminAPI.disableBroadcast()
      setBroadcast(prev => ({ ...prev, active: false }))
      alert('Annonce désactivée')
      fetchControlData()
    } catch (err) {
      console.error('Erreur désactivation annonce:', err)
      alert('Problème de désactivation')
    }
  }

  const handleToggleMaintenance = async () => {
    try {
      const newState = !maintenanceMode
      await adminAPI.toggleMaintenanceMode(newState)
      setMaintenanceMode(newState)
      alert(`Mode maintenance ${newState ? 'activé' : 'désactivé'}`)
    } catch (err) {
      console.error('Erreur toggle maintenance:', err)
      alert('Problème de modification')
    }
  }


  if (loading) {
    return (
      <Layout>
        <div className="dashboard-loading-rfte">Chargement...</div>
      </Layout>
    )
  }

  const totalUsers = stats?.total_users || 0
  const totalBooks = stats?.total_livres || stats?.total_books || 0
  const totalCourses = stats?.total_cours || stats?.total_courses || 0

  return (
    <Layout>
      <div className="dashboard-rfte">
        {/* HERO SECTION ADMIN */}
        <div className="dashboard-hero-rfte dashboard-hero-admin-rfte">
          <div className="dashboard-hero-bg-rfte">
            <img 
              src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" 
              alt="Cybersecurity" 
              className="dashboard-hero-img-rfte dashboard-hero-img-admin-rfte"
            />
          </div>
          <div className="dashboard-hero-overlay-admin-rfte"></div>
          <div className="dashboard-hero-content-rfte dashboard-hero-content-admin-rfte">
            <div className="dashboard-hero-text-rfte">
              <span className="dashboard-hero-badge-rfte dashboard-hero-badge-admin-rfte">
                <span>🛡️</span> Accès Super-Administrateur
              </span>
              <h1 className="dashboard-hero-title-rfte dashboard-hero-title-admin-rfte">Vue Globale Système</h1>
              <p className="dashboard-hero-description-rfte dashboard-hero-description-admin-rfte">
                Contrôle total sur <strong>{totalUsers} utilisateurs</strong>, <strong>{totalCourses} cours</strong> et <strong>{totalBooks} ouvrages</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* ADMIN TABS */}
        <div className="dashboard-admin-tabs-rfte">
          <button 
            onClick={() => setAdminTab('overview')}
            className={`dashboard-admin-tab-rfte ${adminTab === 'overview' ? 'dashboard-admin-tab-active-rfte' : ''}`}
          >
            Vue d'ensemble
          </button>
          <button 
            onClick={() => setAdminTab('control')}
            className={`dashboard-admin-tab-rfte ${adminTab === 'control' ? 'dashboard-admin-tab-active-rfte dashboard-admin-tab-active-red-rfte' : ''}`}
          >
            Centre de Contrôle (Avancé)
          </button>
        </div>

        {/* TAB CONTENT: OVERVIEW */}
        {adminTab === 'overview' && (
          <div className="dashboard-admin-overview-rfte">
            {/* Graphiques Statistiques */}
            {stats && stats.graphiques && (
              <div className="dashboard-admin-charts-grid-rfte">
                {/* Répartition par rôle */}
                {stats.graphiques.repartition_roles && stats.graphiques.repartition_roles.length > 0 && (
                  <div className="dashboard-admin-chart-card-rfte">
                    <PieChartComponent
                      data={stats.graphiques.repartition_roles.map(item => ({
                        name: item.role === 'admin' ? 'Admin' : 
                              item.role === 'bibliothecaire' ? 'Bibliothécaire' :
                              item.role === 'prof' ? 'Professeur' : 'Étudiant',
                        value: item.total
                      }))}
                      title="📊 Répartition par Rôle"
                      height={280}
                    />
                  </div>
                )}

                {/* Emprunts par mois */}
                {stats.graphiques.emprunts_par_mois && stats.graphiques.emprunts_par_mois.length > 0 && (
                  <div className="dashboard-admin-chart-card-rfte">
                    <AreaChartComponent
                      data={stats.graphiques.emprunts_par_mois.map(item => ({
                        name: new Date(item.mois + '-01').toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }),
                        total: item.total
                      }))}
                      dataKey="total"
                      nameKey="name"
                      title="📈 Emprunts par Mois (6 derniers mois)"
                      color="#2563eb"
                      height={280}
                    />
                  </div>
                )}

                {/* Répartition par filière */}
                {stats.graphiques.repartition_filiere && stats.graphiques.repartition_filiere.length > 0 && (
                  <div className="dashboard-admin-chart-card-rfte">
                    <PieChartComponent
                      data={stats.graphiques.repartition_filiere.map(item => ({
                        name: item.filiere || 'N/A',
                        value: item.total
                      }))}
                      title="🎓 Répartition par Filière"
                      height={280}
                    />
                  </div>
                )}

                {/* Top livres */}
                {stats.graphiques.top_livres && stats.graphiques.top_livres.length > 0 && (
                  <div className="dashboard-admin-chart-card-rfte dashboard-admin-chart-card-full-rfte">
                    <BarChartComponent
                      data={stats.graphiques.top_livres.slice(0, 10).map(item => ({
                        name: item.titre?.length > 20 ? item.titre.substring(0, 20) + '...' : item.titre,
                        total: item.emprunts_count || 0
                      }))}
                      dataKey="total"
                      nameKey="name"
                      title="📚 Top 10 Livres les Plus Empruntés"
                      color="#10b981"
                      height={300}
                    />
                  </div>
                )}

                {/* Statuts des emprunts */}
                {stats.statistiques_precises?.emprunts && (
                  <div className="dashboard-admin-chart-card-rfte">
                    <PieChartComponent
                      data={[
                        { name: 'En cours', value: stats.statistiques_precises.emprunts.en_cours || 0 },
                        { name: 'En retard', value: stats.statistiques_precises.emprunts.en_retard || 0 },
                        { name: 'En attente retour', value: stats.statistiques_precises.emprunts.en_attente_retour || 0 },
                        { name: 'Retournés', value: stats.statistiques_precises.emprunts.retournes || 0 }
                      ]}
                      title="📖 Statuts des Emprunts"
                      height={280}
                    />
                  </div>
                )}

                {/* Statuts des réclamations */}
                {stats.statistiques_precises?.reclamations && (
                  <div className="dashboard-admin-chart-card-rfte">
                    <PieChartComponent
                      data={[
                        { name: 'En attente', value: stats.statistiques_precises.reclamations.en_attente || 0 },
                        { name: 'Résolues', value: stats.statistiques_precises.reclamations.resolues || 0 }
                      ]}
                      title="⚠️ Statuts des Réclamations"
                      height={280}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="dashboard-admin-cards-grid-rfte">
              <Link to="/admin/users" className="dashboard-admin-card-rfte dashboard-admin-card-users-rfte">
                <div className="dashboard-admin-card-content-rfte">
                  <div className="dashboard-admin-card-header-rfte">
                    <div className="dashboard-admin-card-icon-wrapper-rfte dashboard-admin-card-icon-red-rfte">
                      <span className="dashboard-admin-card-icon-rfte">👥</span>
                    </div>
                    {loading ? (
                      <div className="dashboard-admin-card-spinner-rfte"></div>
                    ) : (
                      <span className="dashboard-admin-card-value-rfte">{totalUsers}</span>
                    )}
                  </div>
                  <div className="dashboard-admin-card-footer-rfte">
                    <h3 className="dashboard-admin-card-title-rfte">Utilisateurs</h3>
                    <p className="dashboard-admin-card-subtitle-rfte">Gérer les accès</p>
                  </div>
                </div>
              </Link>

              <Link to="/cours-admin" className="dashboard-admin-card-rfte dashboard-admin-card-courses-rfte">
                <div className="dashboard-admin-card-content-rfte">
                  <div className="dashboard-admin-card-header-rfte">
                    <div className="dashboard-admin-card-icon-wrapper-rfte dashboard-admin-card-icon-indigo-rfte">
                      <span className="dashboard-admin-card-icon-rfte">🎓</span>
                    </div>
                    {loading ? (
                      <div className="dashboard-admin-card-spinner-rfte"></div>
                    ) : (
                      <span className="dashboard-admin-card-value-rfte">{totalCourses}</span>
                    )}
                  </div>
                  <div className="dashboard-admin-card-footer-rfte">
                    <h3 className="dashboard-admin-card-title-rfte">Cours & Contenus</h3>
                    <p className="dashboard-admin-card-subtitle-rfte">Modération globale</p>
                  </div>
                </div>
              </Link>

              <Link to="/admin/livres" className="dashboard-admin-card-rfte dashboard-admin-card-books-rfte">
                <div className="dashboard-admin-card-content-rfte">
                  <div className="dashboard-admin-card-header-rfte">
                    <div className="dashboard-admin-card-icon-wrapper-rfte dashboard-admin-card-icon-green-rfte">
                      <span className="dashboard-admin-card-icon-rfte">📚</span>
                    </div>
                    {loading ? (
                      <div className="dashboard-admin-card-spinner-rfte"></div>
                    ) : (
                      <span className="dashboard-admin-card-value-rfte">{totalBooks}</span>
                    )}
                  </div>
                  <div className="dashboard-admin-card-footer-rfte">
                    <h3 className="dashboard-admin-card-title-rfte">Bibliothèque</h3>
                    <p className="dashboard-admin-card-subtitle-rfte">Stock & Inventaire</p>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        )}

        {/* TAB CONTENT: CONTROL CENTER */}
        {adminTab === 'control' && (
          <div className="dashboard-admin-control-rfte">
            <div className="dashboard-admin-control-grid-rfte">
              <div className="dashboard-admin-control-panels-rfte">
                {/* BROADCAST MANAGER */}
                <div className="dashboard-admin-panel-rfte">
                  <h3 className="dashboard-admin-panel-title-rfte">
                    <span className="dashboard-admin-panel-icon-rfte">🔊</span>
                    Annonces Globales (Broadcast)
                  </h3>
                  <div className="dashboard-admin-panel-content-rfte">
                    <textarea 
                      className="dashboard-admin-textarea-rfte"
                      placeholder="Message d'annonce (ex: Maintenance à 18h...)"
                      defaultValue={broadcast.message}
                      key={broadcast.message}
                    />
                    <div className="dashboard-admin-panel-actions-rfte">
                      <select className="dashboard-admin-select-rfte" defaultValue={broadcast.type}>
                        <option value="info">Info (Bleu)</option>
                        <option value="alert">Alerte (Rouge)</option>
                        <option value="success">Succès (Vert)</option>
                      </select>
                      <button className="dashboard-admin-btn-primary-rfte" onClick={handlePublishBroadcast}>
                        <span>💾</span> Publier
                      </button>
                      <button className="dashboard-admin-btn-secondary-rfte" onClick={handleDisableBroadcast}>
                        Désactiver
                      </button>
                    </div>
                  </div>
                </div>

                {/* DATA EXPORT & ACTIONS */}
                <div className="dashboard-admin-actions-grid-rfte">
                  <div className="dashboard-admin-panel-rfte">
                    <h3 className="dashboard-admin-panel-title-rfte">
                      <span className="dashboard-admin-panel-icon-rfte">⚙️</span>
                      Exports
                    </h3>
                    <div className="dashboard-admin-panel-content-rfte">
                      <button className="dashboard-admin-export-btn-rfte" onClick={handleExportUsers}>
                        Utilisateurs (CSV) <span>⬇</span>
                      </button>
                      <button className="dashboard-admin-export-btn-rfte" onClick={handleExportBooks}>
                        Livres (CSV) <span>⬇</span>
                      </button>
                    </div>
                  </div>

                  <div className="dashboard-admin-panel-rfte dashboard-admin-panel-maintenance-rfte">
                    <h3 className="dashboard-admin-panel-title-rfte dashboard-admin-panel-title-maintenance-rfte">Mode Maintenance</h3>
                    <p className="dashboard-admin-panel-description-rfte">Verrouiller l'accès :</p>
                    <button 
                      className={`dashboard-admin-toggle-rfte ${maintenanceMode ? 'dashboard-admin-toggle-active-rfte' : ''}`}
                      onClick={handleToggleMaintenance}
                    >
                      <div className={`dashboard-admin-toggle-slider-rfte ${maintenanceMode ? 'dashboard-admin-toggle-slider-active-rfte' : ''}`}></div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

export default DashboardAdmin
