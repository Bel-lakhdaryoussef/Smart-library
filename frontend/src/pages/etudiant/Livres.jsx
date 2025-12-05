import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import { studentAPI } from '../../api/api'
import api from '../../api/api'
import { Link, useSearchParams } from 'react-router-dom'
import Modal from '../../components/Modal'
import './Livres.css'

const Livres = () => {
  const [livres, setLivres] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategorie, setSelectedCategorie] = useState('TOUS')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const livresPerPage = 12
  const [selectedLivre, setSelectedLivre] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [reserving, setReserving] = useState(false)
  const [categories, setCategories] = useState([])
  const [searchParams] = useSearchParams()

  // Récupérer le paramètre de recherche depuis l'URL au chargement
  useEffect(() => {
    const queryParam = searchParams.get('q')
    if (queryParam) {
      setSearchTerm(queryParam)
    }
  }, [searchParams])

  useEffect(() => {
    fetchLivres()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, selectedCategorie])

  // Recherche avec debounce pour éviter trop de requêtes
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentPage === 1) {
        fetchLivres()
      } else {
        setCurrentPage(1)
      }
    }, 500) // Attendre 500ms après la dernière frappe

    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm])

  // Récupérer les catégories au chargement
  useEffect(() => {
    const getAllCategories = async () => {
      try {
        const response = await studentAPI.listBooks()
        const allLivres = Array.isArray(response?.data) ? response.data : (Array.isArray(response) ? response : [])
        setCategories([...new Set(allLivres.map(l => l.categorie).filter(Boolean))])
      } catch (err) {
        console.error('Erreur chargement catégories:', err)
      }
    }
    getAllCategories()
  }, [])

  const fetchLivres = async () => {
    try {
      setLoading(true)
      setError('')
      
      // Récupérer tous les livres disponibles
      const response = await studentAPI.listBooks()
      console.log('Response from listBooks:', response)
      let allLivres = Array.isArray(response?.data) ? response.data : (Array.isArray(response) ? response : [])
      console.log('All livres after parsing:', allLivres)
      
      // Filtrer par catégorie
      if (selectedCategorie !== 'TOUS') {
        allLivres = allLivres.filter(livre => livre.categorie === selectedCategorie)
      }
      
      // Filtrer par recherche
      if (searchTerm) {
        const term = searchTerm.toLowerCase()
        allLivres = allLivres.filter(livre => 
          livre.titre?.toLowerCase().includes(term) ||
          livre.auteur?.toLowerCase().includes(term) ||
          livre.isbn?.toLowerCase().includes(term) ||
          livre.description?.toLowerCase().includes(term)
        )
      }
      
      // Pagination
      const startIndex = (currentPage - 1) * livresPerPage
      const endIndex = startIndex + livresPerPage
      const paginatedLivres = allLivres.slice(startIndex, endIndex)
      
      setLivres(paginatedLivres)
      setTotalPages(Math.ceil(allLivres.length / livresPerPage))
      console.log('Livres chargés:', paginatedLivres.length, 'sur', allLivres.length)
    } catch (err) {
      console.error('Erreur chargement livres:', err)
      setError('Problème de chargement: ' + (err.message || 'Erreur'))
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setCurrentPage(1)
    // La recherche se déclenchera automatiquement via useEffect avec le debounce
  }

  const handleFilterChange = () => {
    setCurrentPage(1)
    // fetchLivres() se déclenchera automatiquement via useEffect
  }

  const handleLivreClick = (livre) => {
    setSelectedLivre(livre)
    setShowDetailsModal(true)
  }

  const handleReserve = async (livreId) => {
    if (!livreId) return

    setReserving(true)
    try {
      const rawResponse = await api.post('/reserve', { livre_id: livreId })
      const responseData = rawResponse?.data?.data || rawResponse?.data || rawResponse

      let message = '✅ Réservation effectuée !\n\n'
      if (responseData?.qr_code_available || responseData?.qr_code_url) {
        message += '📱 Un QR code a été généré pour votre réservation.\n'
        message += 'Vous pouvez le voir et le télécharger depuis "Mes Emprunts".\n\n'
      } else {
        message += '📱 Le QR code sera généré automatiquement.\n'
        message += 'Vous pouvez le voir depuis "Mes Emprunts".\n\n'
      }
      message += 'Le QR code contient toutes les informations nécessaires pour le bibliothécaire.'

      alert(message)
      setShowDetailsModal(false)
      setSelectedLivre(null)
      // Rafraîchir la liste
      fetchLivres()
    } catch (err) {
      console.error('Erreur réservation:', err)
      alert(err.response?.data?.message || 'Problème de réservation')
    } finally {
      setReserving(false)
    }
  }

  const handleDownload = async (livreId) => {
    if (!livreId) return

    try {
      const response = await studentAPI.downloadBook(livreId)
      
      // Récupérer le nom du fichier depuis les headers
      const contentDisposition = response.headers['content-disposition'] || response.headers['Content-Disposition']
      let filename = `livre-${livreId}.pdf`
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/['"]/g, '').trim()
          try {
            filename = decodeURIComponent(filename)
          } catch (e) {
            // Si le décodage échoue, utiliser le nom tel quel
          }
        }
      }
      
      // Créer le blob
      const blob = response.data instanceof Blob 
        ? response.data 
        : new Blob([response.data], { type: 'application/pdf' })
      
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      
      alert('✅ Téléchargement terminé')
    } catch (err) {
      console.error('Erreur téléchargement livre:', err)
      
      // Gérer les erreurs - avec responseType: 'blob', les erreurs JSON sont dans un blob
      let errorMessage = 'Erreur lors du téléchargement'
      
      if (err.response?.data instanceof Blob) {
        // Lire le blob pour extraire le message d'erreur JSON
        try {
          const text = await err.response.data.text()
          const errorData = JSON.parse(text)
          errorMessage = errorData?.message || errorData?.errors?.livre?.[0] || errorMessage
        } catch (e) {
          errorMessage = `Erreur ${err.response.status}: ${err.response.statusText || 'Erreur serveur'}`
        }
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message
      } else if (err.response?.data?.errors?.livre?.[0]) {
        errorMessage = err.response.data.errors.livre[0]
      } else if (err.response?.status) {
        errorMessage = `Erreur ${err.response.status}: ${err.response.statusText || 'Erreur serveur'}`
      } else if (err.message) {
        errorMessage = err.message
      }
      
      alert(errorMessage)
    }
  }

  if (loading && livres.length === 0) {
    return (
      <Layout>
        <div className="livres-page-rfte">
          <div className="livres-loading-rfte">
            <div className="livres-spinner-rfte"></div>
            <p>Chargement...</p>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="livres-page-rfte">
        {/* Header Section */}
        <div className="livres-header-rfte">
          <div className="livres-header-content-rfte">
            <div className="livres-header-text-rfte">
              <h1 className="livres-title-rfte">📚 Catalogue des Livres</h1>
              <p className="livres-subtitle-rfte">
                Trouvez et réservez les livres dont vous avez besoin
              </p>
            </div>
          </div>
        </div>

        {/* Filters Section */}
        <div className="livres-filters-rfte">
          <form onSubmit={handleSearch} className="livres-search-form-rfte">
            <div className="livres-search-wrapper-rfte">
              <input
                type="text"
                placeholder="Rechercher un livre, auteur, ISBN..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value)
                  setCurrentPage(1)
                }}
                className="livres-search-input-rfte"
              />
              <button type="submit" className="livres-search-btn-rfte">
                <span>🔍</span>
                Rechercher
              </button>
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('')
                    setCurrentPage(1)
                  }}
                  className="livres-search-clear-rfte"
                  title="Effacer la recherche"
                >
                  ✕
                </button>
              )}
            </div>
          </form>

          <div className="livres-filters-row-rfte">
            <div className="livres-filter-group-rfte">
              <label className="livres-filter-label-rfte">Catégorie</label>
              <select
                value={selectedCategorie}
                onChange={(e) => {
                  setSelectedCategorie(e.target.value)
                  handleFilterChange()
                }}
                className="livres-filter-select-rfte"
              >
                <option value="TOUS">Toutes les catégories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="livres-error-rfte">
            <span>⚠️</span> {error}
          </div>
        )}

        {/* Books Grid */}
        {livres.length > 0 ? (
          <>
            <div className="livres-grid-rfte">
              {livres.map(livre => (
                <div key={livre.id} className="livre-card-rfte">
                  <div className="livre-card-image-rfte">
                    {livre.image_url || livre.image_path ? (
                      <img 
                        src={livre.image_url || livre.image_path} 
                        alt={livre.titre}
                        onError={(e) => {
                          // Si l'image échoue, afficher le placeholder
                          e.target.style.display = 'none';
                          e.target.nextElementSibling?.classList.add('show');
                        }}
                      />
                    ) : null}
                    <div className={`livre-card-placeholder-rfte ${!livre.image_url && !livre.image_path ? 'show' : ''}`}>
                      <span className="livre-card-icon-rfte">📖</span>
                    </div>
                    {livre.disponible ? (
                      <span className="livre-badge-available-rfte">Disponible</span>
                    ) : (
                      <span className="livre-badge-unavailable-rfte">Indisponible</span>
                    )}
                    {livre.disponible_numerique && (
                      <span className="livre-badge-numerique-rfte">📄 PDF</span>
                    )}
                  </div>
                  
                  <div className="livre-card-content-rfte">
                    <div className="livre-card-header-rfte">
                      <h3 className="livre-card-title-rfte" title={livre.titre}>
                        {livre.titre}
                      </h3>
                      {livre.filiere && (
                        <span className="livre-card-filiere-rfte">{livre.filiere}</span>
                      )}
                    </div>
                    
                    <div className="livre-card-meta-rfte">
                      <p className="livre-card-auteur-rfte">
                        <span className="livre-meta-icon-rfte">✍️</span>
                        {livre.auteur || 'Auteur inconnu'}
                      </p>
                      {livre.isbn && (
                        <p className="livre-card-isbn-rfte">
                          <span className="livre-meta-icon-rfte">🔖</span>
                          ISBN: {livre.isbn}
                        </p>
                      )}
                      {livre.categorie && (
                        <p className="livre-card-categorie-rfte">
                          <span className="livre-meta-icon-rfte">📚</span>
                          {livre.categorie}
                        </p>
                      )}
                    </div>

                    {livre.description && (
                      <p className="livre-card-description-rfte">
                        {livre.description.length > 120 
                          ? `${livre.description.substring(0, 120)}...` 
                          : livre.description}
                      </p>
                    )}

                    <div className="livre-card-footer-rfte">
                      <button
                        onClick={() => handleLivreClick(livre)}
                        className="livre-card-btn-rfte"
                      >
                        Voir les détails
                        <span className="livre-card-arrow-rfte">→</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="livres-pagination-rfte">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="livres-pagination-btn-rfte"
                >
                  ← Précédent
                </button>
                
                <div className="livres-pagination-info-rfte">
                  Page {currentPage} sur {totalPages}
                </div>
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="livres-pagination-btn-rfte"
                >
                  Suivant →
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="livres-empty-rfte">
            <div className="livres-empty-icon-rfte">📚</div>
            <h3 className="livres-empty-title-rfte">Aucun livre trouvé</h3>
            <p className="livres-empty-text-rfte">
              {searchTerm || selectedCategorie !== 'TOUS'
                ? 'Essayez de modifier vos critères de recherche.'
                : 'Aucun livre disponible pour le moment.'}
            </p>
            {(searchTerm || selectedCategorie !== 'TOUS') && (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setSelectedCategorie('TOUS')
                  setCurrentPage(1)
                }}
                className="livres-reset-btn-rfte"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        )}

        {/* Modal Détails du Livre */}
        {selectedLivre && (
          <Modal
            isOpen={showDetailsModal}
            onClose={() => {
              setShowDetailsModal(false)
              setSelectedLivre(null)
            }}
            title={selectedLivre.titre}
          >
            <div className="livre-details-modal-rfte">
              <div className="livre-details-image-rfte">
                {selectedLivre.image_url || selectedLivre.image_path ? (
                  <img 
                    src={selectedLivre.image_url || selectedLivre.image_path} 
                    alt={selectedLivre.titre}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextElementSibling?.classList.add('show');
                    }}
                  />
                ) : null}
                <div className={`livre-details-placeholder-rfte ${!selectedLivre.image_url && !selectedLivre.image_path ? 'show' : ''}`}>
                  <span className="livre-details-icon-rfte">📖</span>
                </div>
                {selectedLivre.disponible ? (
                  <span className="livre-details-badge-available-rfte">Disponible</span>
                ) : (
                  <span className="livre-details-badge-unavailable-rfte">Indisponible</span>
                )}
              </div>

              <div className="livre-details-content-rfte">
                <div className="livre-details-header-rfte">
                  <h3 className="livre-details-title-rfte">{selectedLivre.titre}</h3>
                  {selectedLivre.filiere && (
                    <span className="livre-details-filiere-rfte">{selectedLivre.filiere}</span>
                  )}
                </div>

                <div className="livre-details-info-rfte">
                  <div className="livre-details-item-rfte">
                    <span className="livre-details-label-rfte">✍️ Auteur:</span>
                    <span className="livre-details-value-rfte">{selectedLivre.auteur || 'Auteur inconnu'}</span>
                  </div>

                  {selectedLivre.isbn && (
                    <div className="livre-details-item-rfte">
                      <span className="livre-details-label-rfte">🔖 ISBN:</span>
                      <span className="livre-details-value-rfte">{selectedLivre.isbn}</span>
                    </div>
                  )}

                  {selectedLivre.categorie && (
                    <div className="livre-details-item-rfte">
                      <span className="livre-details-label-rfte">📚 Catégorie:</span>
                      <span className="livre-details-value-rfte">{selectedLivre.categorie}</span>
                    </div>
                  )}

                  <div className="livre-details-item-rfte">
                    <span className="livre-details-label-rfte">📦 Disponibilité:</span>
                    <span className={`livre-details-value-rfte ${selectedLivre.disponible ? 'livre-available-rfte' : 'livre-unavailable-rfte'}`}>
                      {selectedLivre.disponible ? `${selectedLivre.quantite || 0} exemplaire(s) disponible(s)` : 'Indisponible'}
                    </span>
                  </div>

                  {selectedLivre.disponible_numerique && (
                    <div className="livre-details-item-rfte">
                      <span className="livre-details-label-rfte">📄 Version numérique:</span>
                      <span className="livre-details-value-rfte livre-available-rfte">
                        Disponible en PDF
                        {selectedLivre.format && ` (${selectedLivre.format.toUpperCase()})`}
                        {selectedLivre.taille_fichier && ` - ${(selectedLivre.taille_fichier / 1024 / 1024).toFixed(2)} MB`}
                      </span>
                    </div>
                  )}
                </div>

                {selectedLivre.description && (
                  <div className="livre-details-description-rfte">
                    <h4 className="livre-details-description-title-rfte">Description</h4>
                    <p className="livre-details-description-text-rfte">{selectedLivre.description}</p>
                  </div>
                )}

                <div className="livre-details-actions-rfte">
                  {selectedLivre.disponible_numerique && (
                    <button
                      onClick={() => handleDownload(selectedLivre.id)}
                      className="livre-details-download-btn-rfte"
                    >
                      📥 Télécharger le PDF
                    </button>
                  )}
                  {selectedLivre.disponible && selectedLivre.quantite > 0 ? (
                    <button
                      onClick={() => handleReserve(selectedLivre.id)}
                      disabled={reserving}
                      className="livre-details-reserve-btn-rfte"
                    >
                      {reserving ? 'Réservation en cours...' : '📚 Réserver ce livre'}
                    </button>
                  ) : (
                    <div className="livre-details-unavailable-message-rfte">
                      <span>⚠️ Ce livre n'est pas disponible pour le moment</span>
                    </div>
                  )}
                  <Link
                    to="/emprunts"
                    className="livre-details-emprunts-link-rfte"
                  >
                    Voir mes emprunts
                  </Link>
                </div>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </Layout>
  )
}

export default Livres

