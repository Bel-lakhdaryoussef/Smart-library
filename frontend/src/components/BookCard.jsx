import { useState } from 'react'
import Modal from './Modal'
import { studentAPI } from '../api/api'
import './BookCard.css'

const BookCard = ({ book, onReserve, showReserve = false }) => {
  const [showDetails, setShowDetails] = useState(false)
  const [showEvaluationModal, setShowEvaluationModal] = useState(false)
  const [newEvaluation, setNewEvaluation] = useState({ note: 5, commentaire: '' })

  const averageRating = book.evaluations && book.evaluations.length > 0
    ? (book.evaluations.reduce((sum, e) => sum + e.note, 0) / book.evaluations.length).toFixed(1)
    : 0

  const renderStars = (rating) => {
    const fullStars = Math.floor(rating)
    const hasHalfStar = rating % 1 >= 0.5
    return (
      <div className="stars">
        {[...Array(5)].map((_, i) => (
          <span key={i} className={i < fullStars ? 'star filled' : i === fullStars && hasHalfStar ? 'star half' : 'star'}>
            ★
          </span>
        ))}
        <span className="rating-text">{rating}</span>
      </div>
    )
  }

  const handleSubmitEvaluation = (e) => {
    e.preventDefault()
    if (book.evaluations) {
      const newEval = {
        id: book.evaluations.length + 1,
        user: 'Vous',
        note: newEvaluation.note,
        commentaire: newEvaluation.commentaire
      }
      book.evaluations.push(newEval)
    }
    setShowEvaluationModal(false)
    setNewEvaluation({ note: 5, commentaire: '' })
  }


  return (
    <>
      <div className="book-card">
        <div className="book-image-container">
          {book.image_url || book.image_path || book.image ? (
            <img 
              src={book.image_url || book.image_path || book.image} 
              alt={book.titre}
              className="book-image"
              onError={(e) => {
                e.target.style.display = 'none';
                const placeholder = e.target.parentElement.querySelector('.book-image-placeholder');
                if (placeholder) placeholder.classList.add('show');
              }}
            />
          ) : null}
          <div className={`book-image-placeholder ${!book.image_url && !book.image_path && !book.image ? 'show' : ''}`}>
            <span className="book-placeholder-icon">📖</span>
          </div>
          {book.quantite === 0 && (
            <div className="book-unavailable">Indisponible</div>
          )}
        </div>
        <div className="book-content">
          <h3 className="book-title">{book.titre}</h3>
          <p className="book-author">par {book.auteur}</p>
          {book.evaluations && book.evaluations.length > 0 && (
            <div className="book-rating">
              {renderStars(parseFloat(averageRating))}
              <span className="rating-count">({book.evaluations.length} avis)</span>
            </div>
          )}
          {book.description && (
            <p className="book-description">
              {book.description.length > 150 
                ? `${book.description.substring(0, 150)}...` 
                : book.description}
            </p>
          )}
          <div className="book-info">
            <span className="book-isbn">ISBN: {book.isbn}</span>
            <span className={`book-availability ${book.quantite > 0 ? 'available' : 'unavailable'}`}>
              {book.quantite > 0 ? `${book.quantite} disponible(s)` : 'Indisponible'}
            </span>
          </div>
          <div className="book-actions">
            <button 
              className="btn btn-secondary btn-sm"
              onClick={() => setShowDetails(true)}
            >
              Détails
            </button>
            {showReserve && book.quantite > 0 && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onReserve && onReserve(book.id)}
              >
                Réserver
              </button>
            )}
            {showReserve && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowEvaluationModal(true)}
              >
                Noter
              </button>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={showDetails}
        onClose={() => setShowDetails(false)}
        title={book.titre}
      >
        <div className="book-details">
          <div className="book-details-image">
            {book.image_url || book.image_path || book.image ? (
              <img 
                src={book.image_url || book.image_path || book.image} 
                alt={book.titre}
                onError={(e) => {
                  e.target.style.display = 'none';
                  const placeholder = e.target.parentElement.querySelector('.book-details-placeholder');
                  if (placeholder) placeholder.classList.add('show');
                }}
              />
            ) : null}
            <div className={`book-details-placeholder ${!book.image_url && !book.image_path && !book.image ? 'show' : ''}`}>
              <span className="book-details-placeholder-icon">📖</span>
            </div>
          </div>
          <div className="book-details-content">
            <p><strong>Auteur:</strong> {book.auteur}</p>
            <p><strong>ISBN:</strong> {book.isbn}</p>
            <p><strong>Disponibilité:</strong> {book.quantite > 0 ? `${book.quantite} exemplaire(s)` : 'Indisponible'}</p>
            {book.disponible_numerique && (
              <p style={{ color: '#059669', fontWeight: 'bold' }}>
                📥 Disponible en version numérique
              </p>
            )}
            {book.description && (
              <div className="book-details-description">
                <strong>Description:</strong>
                <p>{book.description}</p>
              </div>
            )}
            {book.evaluations && book.evaluations.length > 0 && (
              <div className="book-details-evaluations">
                <strong>Évaluations ({book.evaluations.length}):</strong>
                <div className="average-rating">
                  Note moyenne: {renderStars(parseFloat(averageRating))}
                </div>
                <div className="evaluations-list">
                  {book.evaluations.map((evaluation) => (
                    <div key={evaluation.id} className="evaluation-item">
                      <div className="evaluation-header">
                        <strong>{evaluation.user}</strong>
                        <div className="evaluation-stars">
                          {[...Array(5)].map((_, i) => (
                            <span key={i} className={i < evaluation.note ? 'star filled' : 'star'}>
                              ★
                            </span>
                          ))}
                        </div>
                      </div>
                      {evaluation.commentaire && (
                        <p className="evaluation-comment">{evaluation.commentaire}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showEvaluationModal}
        onClose={() => setShowEvaluationModal(false)}
        title="Noter ce livre"
      >
        <form onSubmit={handleSubmitEvaluation}>
          <div className="form-group">
            <label className="form-label">Note (1-5 étoiles)</label>
            <div className="rating-input">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`star-button ${star <= newEvaluation.note ? 'active' : ''}`}
                  onClick={() => setNewEvaluation({ ...newEvaluation, note: star })}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="commentaire" className="form-label">
              Commentaire (optionnel)
            </label>
            <textarea
              id="commentaire"
              className="form-input"
              rows="4"
              value={newEvaluation.commentaire}
              onChange={(e) => setNewEvaluation({ ...newEvaluation, commentaire: e.target.value })}
              placeholder="Partagez votre avis sur ce livre..."
            />
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button type="submit" className="btn btn-primary">
              Publier l'avis
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowEvaluationModal(false)}
            >
              Annuler
            </button>
          </div>
        </form>
      </Modal>
    </>
  )
}

export default BookCard

