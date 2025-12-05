import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import './Profil.css'

const Profil = () => {
  const { user } = useAuth()

  if (!user) {
    return (
      <Layout>
        <div className="loading">Chargement...</div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="container">
        <h1 className="page-title">Mon Profil</h1>
        <div className="card">
          <div className="profile-info">
            <div className="profile-field">
              <label>Nom complet</label>
              <p>{user.name}</p>
            </div>
            <div className="profile-field">
              <label>Email</label>
              <p>{user.email}</p>
            </div>
            <div className="profile-field">
              <label>Rôle</label>
              <p>
                <span className="badge badge-role">{user.role}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default Profil

