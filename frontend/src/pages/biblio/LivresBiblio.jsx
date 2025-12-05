import { useState, useEffect } from 'react'
import LayoutBiblio from '../../components/LayoutBiblio'
import { biblioAPI } from '../../api/api'
import './LivresBiblio.css'

const LivresBiblio = () => {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchBooks()
  }, [])

  const fetchBooks = async () => {
    try {
      const response = await biblioAPI.getLivres()
      const booksList = Array.isArray(response?.data) 
        ? response.data 
        : (Array.isArray(response) ? response : [])
      setBooks(booksList)
    } catch (err) {
      setError('Problème de chargement')
      console.error('Erreur fetchBooks:', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredBooks = books.filter(book => {
    if (!search) return true
    const searchLower = search.toLowerCase()
    return (
      book.titre?.toLowerCase().includes(searchLower) ||
      book.auteur?.toLowerCase().includes(searchLower) ||
      book.isbn?.toLowerCase().includes(searchLower)
    )
  })

  if (loading) {
    return (
      <LayoutBiblio>
        <div className="livres-loading-rfte">Chargement...</div>
      </LayoutBiblio>
    )
  }

  return (
    <LayoutBiblio>
      <div className="livres-container-rfte">
        <div className="livres-header-rfte">
          <div>
            <h1 className="livres-title-rfte">Inventaire des Livres</h1>
            <p className="livres-subtitle-rfte">Visualisation de tous les livres disponibles</p>
          </div>
        </div>

        {error && <div className="livres-error-rfte">{error}</div>}

        <div className="livres-search-rfte">
          <div className="livres-search-wrapper-rfte">
            <span className="livres-search-icon-rfte">🔍</span>
            <input
              type="text"
              placeholder="Rechercher un livre par titre, auteur ou ISBN..."
              className="livres-search-input-rfte"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="livres-stats-rfte">
          <span className="livres-stats-text-rfte">
            {filteredBooks.length} livre{filteredBooks.length > 1 ? 's' : ''} trouvé{filteredBooks.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="livres-table-container-rfte">
          <table className="livres-table-rfte">
            <thead>
              <tr>
                <th>ID</th>
                <th>Image</th>
                <th>Titre</th>
                <th>Auteur</th>
                <th>ISBN</th>
                <th>Quantité</th>
                <th>Disponible</th>
                <th>Numérique</th>
              </tr>
            </thead>
            <tbody>
              {filteredBooks.length === 0 ? (
                <tr>
                  <td colSpan="8" className="livres-empty-rfte">
                    {search ? 'Aucun livre ne correspond à votre recherche' : 'Aucun livre trouvé'}
                  </td>
                </tr>
              ) : (
                filteredBooks.map((book) => (
                  <tr key={book.id}>
                    <td className="livres-id-rfte">{book.id}</td>
                    <td className="livres-image-cell-rfte">
                      {book.image_url || book.image_path ? (
                        <img 
                          src={book.image_url || book.image_path} 
                          alt={book.titre}
                          className="livres-image-rfte"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            const placeholder = e.target.parentElement.querySelector('.livres-image-placeholder-rfte');
                            if (placeholder) placeholder.classList.add('show');
                          }}
                        />
                      ) : null}
                      <div className={`livres-image-placeholder-rfte ${!book.image_url && !book.image_path ? 'show' : ''}`}>📚</div>
                    </td>
                    <td className="livres-titre-rfte">
                      <strong>{book.titre || 'Sans titre'}</strong>
                      {book.description && (
                        <p className="livres-description-rfte">{book.description.substring(0, 100)}...</p>
                      )}
                    </td>
                    <td className="livres-auteur-rfte">{book.auteur || 'N/A'}</td>
                    <td className="livres-isbn-rfte">{book.isbn || 'N/A'}</td>
                    <td className="livres-quantite-rfte">
                      <span className={`livres-quantite-badge-rfte ${book.quantite > 0 ? 'livres-quantite-available-rfte' : 'livres-quantite-out-rfte'}`}>
                        {book.quantite || 0}
                      </span>
                    </td>
                    <td className="livres-disponible-rfte">
                      {book.quantite > 0 ? (
                        <span className="livres-status-available-rfte">✓ Disponible</span>
                      ) : (
                        <span className="livres-status-out-rfte">✗ Rupture</span>
                      )}
                    </td>
                    <td className="livres-numerique-rfte">
                      {book.disponible_numerique ? (
                        <span className="livres-status-yes-rfte">✓ Oui</span>
                      ) : (
                        <span className="livres-status-no-rfte">✗ Non</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </LayoutBiblio>
  )
}

export default LivresBiblio

