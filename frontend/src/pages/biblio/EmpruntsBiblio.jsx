import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import { biblioAPI } from '../../api/api'
import QrScanner from '../../components/QrScanner'
import './EmpruntsBiblio.css'

const EmpruntsBiblio = () => {
  const [emprunts, setEmprunts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showQrScanner, setShowQrScanner] = useState(false)
  const [qrInput, setQrInput] = useState('')
  const [scanType, setScanType] = useState('reservation') // 'reservation' ou 'retour'
  const [scanResult, setScanResult] = useState(null) // Résultat du scan
  const [showScanResult, setShowScanResult] = useState(false) // Afficher le modal de résultat
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 640)

  // Détecter la taille de l'écran
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 640)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    fetchEmprunts()
  }, [])

  const fetchEmprunts = async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true)
      }
      const data = await biblioAPI.getEmprunts()
      setEmprunts(Array.isArray(data?.data) ? data.data : (data || []))
      setError('')
    } catch (err) {
      setError('Problème de chargement')
      console.error('Erreur fetchEmprunts:', err)
    } finally {
      // Toujours remettre loading à false, même en mode silencieux
      setLoading(false)
    }
  }

  const handleValiderRetour = async (id) => {
    try {
      await biblioAPI.validerRetour(id)
      fetchEmprunts()
      alert('Retour validé')
    } catch (err) {
      setError(err.response?.data?.message || 'Problème de validation')
    }
  }

  // Parser les données QR code (peut être JSON pur ou format hybride texte + JSON)
  const parseQrData = (qrData) => {
    try {
      // Essayer de parser comme JSON pur d'abord
      const jsonData = JSON.parse(qrData)
      return jsonData
    } catch (e) {
      // Si ce n'est pas du JSON pur, chercher le JSON dans le format hybride
      // Format: JSON_DATA_START\n{...}\nJSON_DATA_END
      const jsonStartMatch = qrData.match(/JSON_DATA_START\s*([\s\S]*?)\s*JSON_DATA_END/)
      if (jsonStartMatch && jsonStartMatch[1]) {
        try {
          return JSON.parse(jsonStartMatch[1].trim())
        } catch (e2) {
          // Si ça ne marche pas, essayer de trouver n'importe quel JSON dans le texte
          const jsonMatch = qrData.match(/\{[\s\S]*\}/)
          if (jsonMatch) {
            try {
              return JSON.parse(jsonMatch[0])
            } catch (e3) {
              return null
            }
          }
        }
      } else {
        // Essayer de trouver n'importe quel JSON dans le texte
        const jsonMatch = qrData.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          try {
            return JSON.parse(jsonMatch[0])
          } catch (e3) {
            return null
          }
        }
      }
      return null
    }
  }

  const performScan = async (qrData) => {
    if (!qrData || !qrData.trim()) {
      alert('Données de QR code vides ou invalides')
      return
    }

    try {
      // Parser les données QR pour affichage
      const parsedData = parseQrData(qrData)
      
      let result
      if (scanType === 'reservation') {
        result = await biblioAPI.scanQrReservation(qrData)
      } else {
        result = await biblioAPI.scanQrRetour(qrData)
      }
      
      // Scan réussi - fermer tout immédiatement
      setShowQrScanner(false)
      setQrInput('')
      setShowScanResult(false)
      setScanResult(null)
      setError('') // Réinitialiser les erreurs
      
      // Rafraîchir la liste des emprunts en mode silencieux
      setTimeout(async () => {
        try {
          await fetchEmprunts(true)
        } catch (err) {
          console.error('Erreur lors du rafraîchissement:', err)
        }
      }, 100)
      
      // Message de succès discret
      const validationAuto = result?.data?.valide_automatiquement || false
      if (validationAuto) {
        console.log('QR code validé. Emprunt confirmé.')
      }
    } catch (err) {
      setScanResult({
        success: false,
        type: scanType,
        error: err.response?.data?.message || 'Erreur lors du scan du QR code',
        qrData: parseQrData(qrData)
      })
      setShowScanResult(true)
    }
  }

  // Scan via champ texte (copier/coller)
  const handleScanQr = async () => {
    await performScan(qrInput)
  }

  // Scan via webcam (QrScanner)
  const handleQrDetected = async (code) => {
    console.log('QR Code détecté dans handleQrDetected:', code)
    
    // Essayer de parser les données QR pour validation
    const parsedData = parseQrData(code)
    
    // Si on peut parser, vérifier le type
    if (parsedData) {
      // Vérifier que c'est bien un QR code de réservation ou retour
      const validTypes = ['library_reservation', 'reservation', 'library_return', 'return']
      if (parsedData.type && !validTypes.includes(parsedData.type)) {
        alert(`Ce QR code n'est pas valide pour cette opération. Type détecté: ${parsedData.type}`)
        return
      }
    }
    
    // Fermer le scanner immédiatement pour éviter les scans multiples
    setShowQrScanner(false)
    
    // Envoyer au backend (le backend validera aussi)
    try {
      await performScan(code)
    } catch (err) {
      console.error('Erreur lors du scan:', err)
      // L'erreur sera gérée par performScan
      // Rouvrir le scanner en cas d'erreur
      setShowQrScanner(true)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="loading">Chargement...</div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h1 className="page-title">Gestion des Emprunts</h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                setScanType('reservation')
                setShowQrScanner(true)
              }}
            >
              📱 Scanner QR Réservation
            </button>
            <button
              className="btn btn-success"
              onClick={() => {
                setScanType('retour')
                setShowQrScanner(true)
              }}
            >
              📱 Scanner QR Retour
            </button>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Livre</th>
                <th>Étudiant</th>
                <th>Date emprunt</th>
                <th>Date retour prévue</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {emprunts.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center' }}>
                    Aucun emprunt trouvé
                  </td>
                </tr>
              ) : (
                emprunts.map((emprunt) => (
                  <tr key={emprunt.id}>
                    <td>{emprunt.id}</td>
                    <td>{emprunt.livre?.titre || 'N/A'}</td>
                    <td>{emprunt.etudiant?.name || 'N/A'}</td>
                    <td>{new Date(emprunt.date_emprunt).toLocaleDateString()}</td>
                    <td>{new Date(emprunt.date_retour_prevue).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge badge-${emprunt.statut}`}>
                        {emprunt.statut}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal Scanner QR */}
        {showQrScanner && (
          <div className="modal-overlay" onClick={() => {
            setShowQrScanner(false)
            setQrInput('')
          }}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Scanner QR Code - {scanType === 'reservation' ? 'Réservation' : 'Retour'}</h2>
                <button className="modal-close" onClick={() => {
                  setShowQrScanner(false)
                  setQrInput('')
                }}>
                  ×
                </button>
              </div>
              <div className="modal-body">
                <p style={{ marginBottom: '1rem' }}>
                  {scanType === 'reservation' 
                    ? 'Scannez le QR code de réservation de l\'étudiant ou collez sa valeur JSON ci-dessous.'
                    : 'Scannez le QR code de retour de l\'étudiant ou collez sa valeur JSON ci-dessous.'}
                </p>
                {showQrScanner && (
                  <div style={{ marginBottom: '1rem' }} key="qr-scanner">
                    <QrScanner onDetected={handleQrDetected} />
                  </div>
                )}
                <div style={{ marginBottom: '1rem' }}>
                  <label className="form-label">Données du QR Code:</label>
                  <textarea
                    className="form-input"
                    rows="5"
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    placeholder="Collez ici les données du QR code (JSON ou texte)"
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                  <button className="btn btn-secondary" onClick={() => setShowQrScanner(false)}>
                    Annuler
                  </button>
                  <button className="btn btn-primary" onClick={handleScanQr}>
                    Valider
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Résultat du Scan */}
        {showScanResult && scanResult && (
          <div className="modal-overlay" onClick={() => setShowScanResult(false)}>
            <div 
              className="modal-content scan-result-modal" 
              style={{ 
                maxWidth: '600px'
              }} 
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h2>
                  {scanResult.success 
                    ? `✅ ${scanResult.type === 'reservation' ? 'Réservation' : 'Retour'} Validé`
                    : '❌ Erreur de Scan'}
                </h2>
                <button className="modal-close" onClick={() => setShowScanResult(false)}>
                  ×
                </button>
              </div>
              <div className="modal-body">
                {scanResult.success ? (
                  <div style={{ 
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', 
                    color: 'white', 
                    padding: '1.25rem', 
                    borderRadius: '12px', 
                    marginBottom: '1.5rem',
                    textAlign: 'center',
                    fontWeight: 'bold',
                    fontSize: '1.1rem',
                    boxShadow: '0 4px 6px rgba(16, 185, 129, 0.3)'
                  }}>
                    ✓ {scanResult.message || 'Scan réussi'}
                  </div>
                ) : (
                  <div style={{ 
                    background: '#ef4444', 
                    color: 'white', 
                    padding: '1rem', 
                    borderRadius: '8px', 
                    marginBottom: '1.5rem',
                    textAlign: 'center',
                    fontWeight: 'bold'
                  }}>
                    {scanResult.error}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => {
                      setShowScanResult(false)
                      setScanResult(null)
                    }}
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

export default EmpruntsBiblio
