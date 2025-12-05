import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import Modal from '../../components/Modal'
import { adminAPI } from '../../api/api'
import api from '../../api/api'
import './BooksManagement.css'

const BooksManagement = () => {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBook, setEditingBook] = useState(null)
  const [formData, setFormData] = useState({
    titre: '',
    auteur: '',
    isbn: '',
    quantite: '',
    description: '',
    image_path: '',
    disponible_numerique: false
  })
  const [pdfFile, setPdfFile] = useState(null)
  const [uploadingFile, setUploadingFile] = useState(false)

  useEffect(() => {
    fetchBooks()
  }, [])

  const fetchBooks = async () => {
    try {
      setLoading(true)
      // Utiliser directement api.get pour éviter le cache avec timestamp
      const timestamp = Date.now()
      const response = await api.get(`/livres?t=${timestamp}`)
      const responseData = response?.data || response
      
      console.log('📥 Réponse fetchBooks:', responseData)
      
      let booksList = []
      if (responseData?.data) {
        // Pagination Laravel
        booksList = Array.isArray(responseData.data) ? responseData.data : (responseData.data?.data || [])
      } else if (Array.isArray(responseData)) {
        booksList = responseData
      }
      
      // Trier par ID décroissant
      booksList.sort((a, b) => (b.id || 0) - (a.id || 0))
      
      // Log pour vérifier les données
      console.log('📚 Livres chargés:', booksList.length)
      if (booksList.length > 0) {
        const firstBook = booksList[0]
        console.log('📖 Premier livre:', {
          id: firstBook.id,
          titre: firstBook.titre,
          disponible_numerique: firstBook.disponible_numerique,
          fichier_path: firstBook.fichier_path
        })
      }
      
      setBooks(booksList)
    } catch (err) {
      setError('Problème de chargement')
      console.error('Erreur fetchBooks:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (book = null) => {
    if (book) {
      setEditingBook(book)
      setFormData({
        titre: book.titre || '',
        auteur: book.auteur || '',
        isbn: book.isbn || '',
        quantite: book.quantite || '',
        description: book.description || '',
        image_path: book.image_path || '',
        disponible_numerique: book.disponible_numerique || false
      })
    } else {
      setEditingBook(null)
      setFormData({
        titre: '',
        auteur: '',
        isbn: '',
        quantite: '',
        description: '',
        image_path: '',
        disponible_numerique: false
      })
    }
    setPdfFile(null)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingBook(null)
    setFormData({
      titre: '',
      auteur: '',
      isbn: '',
      quantite: '',
      description: '',
      image_path: '',
      disponible_numerique: false
    })
    setPdfFile(null)
    setError('')
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    })
  }


  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      // Préparer les données
      const submitData = {
        titre: formData.titre.trim(),
        auteur: formData.auteur.trim(),
        isbn: formData.isbn.trim(),
        quantite: parseInt(formData.quantite, 10) || 0,
        description: formData.description ? formData.description.trim() : null,
        image_path: formData.image_path ? formData.image_path.trim() : null,
        disponible_numerique: Boolean(formData.disponible_numerique)
      }
      
      // Si description est vide, ne pas l'envoyer ou l'envoyer comme null
      if (!submitData.description || submitData.description === '') {
        submitData.description = null
      }
      
      // Si image_path est vide, ne pas l'envoyer ou l'envoyer comme null
      if (!submitData.image_path || submitData.image_path === '') {
        submitData.image_path = null
      }

      let livreId

      // Créer ou modifier le livre
      if (editingBook) {
        // Modification
        const response = await api.put(`/livres/${editingBook.id}`, submitData)
        livreId = editingBook.id
      } else {
        // Création
        const response = await api.post('/livres', submitData)
        livreId = response.data?.id || response.data?.data?.id
      }

      // Si un fichier PDF est sélectionné, l'uploader
      if (pdfFile && livreId) {
        setUploadingFile(true)
        try {
          await adminAPI.uploadLivreFile(livreId, pdfFile)
          alert('✅ Livre enregistré. PDF uploadé.')
        } catch (uploadErr) {
          console.error('Erreur upload PDF:', uploadErr)
          const uploadErrorMsg = uploadErr.response?.data?.message || 
                                (uploadErr.response?.data?.errors ? 
                                  Object.values(uploadErr.response.data.errors).flat().join(', ') : 
                                  'Problème d\'upload PDF')
          alert(`Livre enregistré mais problème avec le PDF: ${uploadErrorMsg}`)
        } finally {
          setUploadingFile(false)
        }
      } else if (!pdfFile && formData.disponible_numerique && !editingBook) {
        // Si disponible_numerique est coché mais aucun fichier n'est uploadé
        alert('⚠️ Attention : Vous avez coché "Disponible en version numérique" mais aucun fichier PDF n\'a été uploadé. Le livre sera créé mais le PDF devra être uploadé ultérieurement.')
      }
      
      // Fermer le modal
      handleCloseModal()
      
      // Rafraîchir la liste
      await fetchBooks()
      
    } catch (err) {
      console.error('Erreur:', err)
      const errorMsg = err.response?.data?.message || 
                      (err.response?.data?.errors ? 
                        Object.values(err.response.data.errors).flat().join(', ') : 
                        err.message)
      setError(errorMsg)
      alert(errorMsg)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce livre ?')) {
      return
    }

    try {
      await adminAPI.deleteBook(id)
      await fetchBooks() // Rafraîchir la liste
    } catch (err) {
      setError('Problème de suppression')
      alert('Problème de suppression')
    }
  }

  if (loading && books.length === 0) {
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
          <h1 className="page-title">Gestion des Livres</h1>
          <button
            className="btn btn-primary"
            onClick={() => handleOpenModal()}
          >
            Ajouter un livre
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Titre</th>
                <th>Auteur</th>
                <th>ISBN</th>
                <th>Quantité</th>
                <th>Numérique</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center' }}>
                    Aucun livre trouvé
                  </td>
                </tr>
              ) : (
                books.map((book) => (
                  <tr key={book.id}>
                    <td>{book.id}</td>
                    <td>{book.titre}</td>
                    <td>{book.auteur}</td>
                    <td>{book.isbn}</td>
                    <td>{book.quantite}</td>
                    <td>
                      {book.disponible_numerique ? (
                        <span style={{ color: '#059669', fontWeight: 'bold' }}>✓ Oui</span>
                      ) : (
                        <span style={{ color: '#dc2626' }}>✗ Non</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenModal(book)}
                        >
                          Modifier
                        </button>
                        {book.disponible_numerique && !book.fichier_path && (
                          <button
                            className="btn btn-info btn-sm"
                            style={{ backgroundColor: '#3b82f6', color: 'white', border: 'none' }}
                            onClick={() => {
                              setEditingBook(book)
                              setFormData({
                                titre: book.titre || '',
                                auteur: book.auteur || '',
                                isbn: book.isbn || '',
                                quantite: book.quantite || '',
                                description: book.description || '',
                                image_path: book.image_path || '',
                                disponible_numerique: true
                              })
                              setIsModalOpen(true)
                              // Focus sur le champ fichier après ouverture du modal
                              setTimeout(() => {
                                const fileInput = document.getElementById('pdfFile')
                                if (fileInput) fileInput.scrollIntoView({ behavior: 'smooth', block: 'center' })
                              }, 100)
                            }}
                            title="Uploader le fichier PDF"
                          >
                            📄 Upload PDF
                          </button>
                        )}
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(book.id)}
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={editingBook ? 'Modifier le livre' : 'Ajouter un livre'}
        >
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="titre" className="form-label">
                Titre *
              </label>
              <input
                type="text"
                id="titre"
                name="titre"
                className="form-input"
                value={formData.titre}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="auteur" className="form-label">
                Auteur *
              </label>
              <input
                type="text"
                id="auteur"
                name="auteur"
                className="form-input"
                value={formData.auteur}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="isbn" className="form-label">
                ISBN *
              </label>
              <input
                type="text"
                id="isbn"
                name="isbn"
                className="form-input"
                value={formData.isbn}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="quantite" className="form-label">
                Quantité *
              </label>
              <input
                type="number"
                id="quantite"
                name="quantite"
                className="form-input"
                value={formData.quantite}
                onChange={handleChange}
                required
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="description" className="form-label">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                className="form-input"
                value={formData.description}
                onChange={handleChange}
                rows="4"
                placeholder="Description du livre..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="image_path" className="form-label">
                URL de l'image
              </label>
              <input
                type="url"
                id="image_path"
                name="image_path"
                className="form-input"
                value={formData.image_path}
                onChange={handleChange}
                placeholder="https://exemple.com/image.jpg"
              />
            </div>

            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  name="disponible_numerique"
                  checked={formData.disponible_numerique}
                  onChange={handleChange}
                />
                <span>Disponible en version numérique (PDF téléchargeable)</span>
              </label>
            </div>

            {formData.disponible_numerique && (
              <div className="form-group">
                <label htmlFor="pdfFile" className="form-label">
                  Fichier PDF {editingBook ? '(laisser vide pour ne pas modifier)' : '*'}
                </label>
                <input
                  type="file"
                  id="pdfFile"
                  name="pdfFile"
                  className="form-input"
                  accept=".pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      // Vérifier la taille (max 100 MB)
                      if (file.size > 100 * 1024 * 1024) {
                        alert('Le fichier est trop volumineux. Taille maximale : 100 MB')
                        e.target.value = ''
                        return
                      }
                      // Vérifier le type
                      if (file.type !== 'application/pdf') {
                        alert('Veuillez sélectionner un fichier PDF')
                        e.target.value = ''
                        return
                      }
                      setPdfFile(file)
                    } else {
                      setPdfFile(null)
                    }
                  }}
                />
                {pdfFile && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#059669' }}>
                    ✓ Fichier sélectionné : {pdfFile.name} ({(pdfFile.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
                {editingBook && editingBook.fichier_path && !pdfFile && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#64748b' }}>
                    Fichier actuel : {editingBook.fichier_path}
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={uploadingFile}
              >
                {uploadingFile ? 'Upload en cours...' : (editingBook ? 'Modifier' : 'Ajouter')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCloseModal}
              >
                Annuler
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </Layout>
  )
}

export default BooksManagement
