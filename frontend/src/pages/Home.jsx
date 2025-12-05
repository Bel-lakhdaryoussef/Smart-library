import { Link } from 'react-router-dom'
import './Home.css'

const Home = () => {
  return (
    <div className="home-rfte">
      {/* Navbar */}
      <nav className="nav-rfte">
        <div className="nav-container-rfte">
          <div className="nav-brand-rfte">
            <span className="nav-logo-icon-rfte">📖</span>
            <span className="nav-logo-text-rfte">Smart Library</span>
          </div>
          <div className="nav-actions-rfte">
            <Link to="/login" className="nav-link-rfte">Se connecter</Link>
            <Link to="/register" className="nav-btn-rfte">S'inscrire</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="hero-rfte">
        <div className="hero-bg-rfte">
          <div className="hero-bg-gradient-rfte"></div>
          <div className="hero-bg-blur-rfte"></div>
        </div>

        <div className="hero-container-rfte">
          <div className="hero-grid-rfte">
            <div className="hero-content-rfte">
              <span className="hero-badge-rfte">Nouvelle Version 2.0</span>
              <h1 className="hero-title-rfte">
                La Bibliothèque <br />
                <span className="hero-title-highlight-rfte">Numérique Intelligente</span>
              </h1>
              <p className="hero-description-rfte">
                Accédez à des milliers d'ouvrages, gérez vos cours et collaborez avec vos étudiants sur une plateforme unifiée, moderne et intuitive.
              </p>
              <div className="hero-actions-rfte">
                <Link to="/register" className="btn-hero-primary-rfte">
                  Commencer maintenant <span>→</span>
                </Link>
                <Link to="/login" className="btn-hero-secondary-rfte">
                  Accès Membre
                </Link>
              </div>
            </div>
            <div className="hero-visual-rfte">
              <img 
                src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" 
                alt="Library Interface" 
                className="hero-image-rfte"
              />
              <div className="stats-card-rfte">
                 <div className="stats-dots-rfte">
                    <div className="stats-dots-container-rfte">
                       <div className="stats-dot-rfte stats-dot-blue-rfte"></div>
                       <div className="stats-dot-rfte stats-dot-green-rfte"></div>
                       <div className="stats-dot-rfte stats-dot-purple-rfte"></div>
                    </div>
                    <div>
                       <p className="stats-value-rfte">1,200+</p>
                       <p className="stats-label-rfte">Étudiants connectés</p>
                    </div>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="features-rfte">
        <div className="features-container-rfte">
          <div className="features-header-rfte">
            <h2 className="features-title-rfte">Tout ce dont vous avez besoin</h2>
            <p className="features-subtitle-rfte">Une suite complète d'outils pour les étudiants, professeurs et bibliothécaires.</p>
          </div>

          <div className="features-grid-rfte">
            <div className="feature-card-rfte">
              <div className="feature-icon-wrapper-rfte feature-icon-blue-rfte">
                <span>📚</span>
              </div>
              <h3 className="feature-title-rfte">Catalogue Riche</h3>
              <p className="feature-description-rfte">
                Accédez à une collection vaste de livres physiques et numériques. Réservez en un clic et suivez vos emprunts.
              </p>
            </div>

            <div className="feature-card-rfte">
              <div className="feature-icon-wrapper-rfte feature-icon-indigo-rfte">
                <span>🎓</span>
              </div>
              <h3 className="feature-title-rfte">Espace Pédagogique</h3>
              <p className="feature-description-rfte">
                Professeurs, partagez vos cours par filière. Étudiants, téléchargez vos supports et restez à jour.
              </p>
            </div>

            <div className="feature-card-rfte">
              <div className="feature-icon-wrapper-rfte feature-icon-purple-rfte">
                <span>👥</span>
              </div>
              <h3 className="feature-title-rfte">Gestion Centralisée</h3>
              <p className="feature-description-rfte">
                Un tableau de bord puissant pour les administrateurs et bibliothécaires afin de gérer les flux et les utilisateurs.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="footer-rfte">
        <div className="footer-container-rfte">
          <div className="footer-brand-rfte">
             <span className="footer-logo-icon-rfte">📖</span>
             <span className="footer-logo-text-rfte">Smart Library</span>
          </div>
          <p className="footer-text-rfte">© 2025 Smart Library. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  )
}

export default Home
