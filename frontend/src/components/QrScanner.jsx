import { useEffect, useRef, useState } from 'react'

/**
 * Scanner QR code via webcam utilisant html5-qrcode (chargé via CDN).
 */
const QrScanner = ({ onDetected, onError }) => {
  const scannerIdRef = useRef(`qr-scanner-${Math.random().toString(36).substr(2, 9)}`)
  const [supported, setSupported] = useState(true)
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState(null)
  const [lastResult, setLastResult] = useState(null)
  const html5QrCodeRef = useRef(null)
  const [libraryLoaded, setLibraryLoaded] = useState(false)
  const [cameraPermission, setCameraPermission] = useState(null)

  // Vérifier si la bibliothèque html5-qrcode est chargée
  useEffect(() => {
    const checkLibrary = () => {
      if (window.Html5Qrcode) {
        setLibraryLoaded(true)
        return true
      }
      return false
    }

    // Vérifier immédiatement
    if (checkLibrary()) {
      return
    }

    // Attendre que le script soit chargé
    const interval = setInterval(() => {
      if (checkLibrary()) {
        clearInterval(interval)
      }
    }, 100)

    // Timeout après 5 secondes
    const timeout = setTimeout(() => {
      clearInterval(interval)
      if (!window.Html5Qrcode) {
        setSupported(false)
        setError('La bibliothèque de scan QR code n\'a pas pu être chargée.')
        if (onError) {
          onError(new Error('Html5Qrcode library not loaded'))
        }
      }
    }, 5000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [onError])

  // Fonction pour démarrer le scan
  const startScanning = async () => {
    if (!libraryLoaded || !window.Html5Qrcode) {
      console.error('Html5Qrcode library not loaded')
      return
    }

    let html5QrCode = null

    try {
      // Vérifier si la caméra est disponible
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setSupported(false)
        setError('La caméra n\'est pas disponible sur ce navigateur.')
        setCameraPermission('denied')
        return
      }

      // Créer une instance Html5Qrcode
      const Html5Qrcode = window.Html5Qrcode
      html5QrCode = new Html5Qrcode(scannerIdRef.current)
      html5QrCodeRef.current = html5QrCode

      console.log('Démarrage du scanner QR code...')

      // Obtenir la largeur de l'élément pour calculer la taille du qrbox
      const element = document.getElementById(scannerIdRef.current)
      const width = element ? Math.min(element.offsetWidth || 300, 400) : 300
      const qrboxSize = Math.min(width * 0.9, 300) // Zone de scan plus grande

      // Démarrer le scan avec une configuration optimisée pour la détection
      await html5QrCode.start(
        { 
          facingMode: 'environment' // Caméra arrière sur mobile
        },
        {
          fps: 20, // FPS plus élevé pour une détection plus rapide
          qrbox: function(viewfinderWidth, viewfinderHeight) {
            // Utiliser une zone de scan plus grande (90% de la vue)
            const minEdgePercentage = 0.9
            const minEdgeSize = Math.min(viewfinderWidth, viewfinderHeight)
            const qrboxSize = Math.floor(minEdgeSize * minEdgePercentage)
            return {
              width: qrboxSize,
              height: qrboxSize
            }
          },
          aspectRatio: 1.0,
          disableFlip: false, // Permettre la rotation
          rememberLastUsedCamera: true, // Se souvenir de la caméra utilisée
          videoConstraints: {
            facingMode: 'environment',
            width: { ideal: 1280, min: 640 },
            height: { ideal: 720, min: 480 }
          }
        },
        (decodedText, decodedResult) => {
          // QR code détecté avec succès
          console.log('QR Code détecté:', decodedText)
          console.log('Résultat complet:', decodedResult)
          
          if (decodedText && decodedText.trim() !== '') {
            // Vérifier si c'est un nouveau QR code (éviter les doublons)
            if (decodedText !== lastResult) {
              setLastResult(decodedText)
              setIsScanning(false)
              
              // Feedback visuel et sonore
              try {
                // Vibration si disponible (mobile)
                if (navigator.vibrate) {
                  navigator.vibrate(200)
                }
              } catch (e) {
                // Ignorer les erreurs de vibration
              }
              
              // Arrêter le scan après détection
              if (html5QrCode) {
                html5QrCode.stop().then(() => {
                  html5QrCode.clear()
                  // Petit délai pour que l'utilisateur voie le feedback
                  setTimeout(() => {
                    if (onDetected) {
                      onDetected(decodedText)
                    }
                  }, 500)
                }).catch((err) => {
                  console.error('Erreur lors de l\'arrêt:', err)
                  if (onDetected) {
                    onDetected(decodedText)
                  }
                })
              } else {
                if (onDetected) {
                  onDetected(decodedText)
                }
              }
            }
          }
        },
        (errorMessage) => {
          // Erreur de scan (normal pendant la recherche)
          // Ne pas afficher d'erreur pour les erreurs de scan normales
          // Les erreurs "NotFoundException" sont normales quand aucun QR code n'est détecté
          if (errorMessage && !errorMessage.includes('NotFoundException')) {
            console.log('Scan en cours...', errorMessage)
          }
        }
      )

      setIsScanning(true)
      setError(null)
      setCameraPermission('granted')
      console.log('Scanner démarré avec succès')
    } catch (err) {
      console.error('Erreur lors du démarrage du scanner:', err)
      setSupported(false)
      setIsScanning(false)
      
      let errorMsg = 'Impossible de démarrer le scanner QR code'
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMsg = 'Permission de caméra refusée. Veuillez autoriser l\'accès à la caméra.'
        setCameraPermission('denied')
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorMsg = 'Aucune caméra trouvée sur cet appareil.'
        setCameraPermission('notfound')
      } else if (err.message) {
        errorMsg = err.message
      }
      
      setError(errorMsg)
      if (onError) {
        onError(err)
      }
    }
  }

  useEffect(() => {
    if (!libraryLoaded || !window.Html5Qrcode) {
      return
    }

    // Démarrer le scan au montage du composant
    startScanning()

    // Nettoyage lors du démontage
    return () => {
      if (html5QrCodeRef.current) {
        html5QrCodeRef.current
          .stop()
          .then(() => {
            html5QrCodeRef.current.clear()
          })
          .catch((err) => {
            console.error('Erreur lors de l\'arrêt du scanner:', err)
          })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libraryLoaded])

  const handleRetry = () => {
    setError(null)
    setLastResult(null)
    setIsScanning(false)
    setCameraPermission(null)
    if (html5QrCodeRef.current) {
      html5QrCodeRef.current.stop().then(() => {
        html5QrCodeRef.current.clear()
        startScanning()
      }).catch(() => {
        startScanning()
      })
    } else {
      startScanning()
    }
  }

  if (!supported || !libraryLoaded) {
    return (
      <div style={{ 
        padding: '1rem', 
        background: '#fef2f2', 
        border: '1px solid #fecaca', 
        borderRadius: '0.5rem',
        marginBottom: '1rem'
      }}>
        <p style={{ fontSize: '0.9rem', color: '#b91c1c', margin: 0 }}>
          ⚠️ Le scan webcam n&apos;est pas disponible sur ce navigateur.
        </p>
        {error && (
          <p style={{ fontSize: '0.85rem', color: '#991b1b', marginTop: '0.5rem', marginBottom: 0 }}>
            {error}
          </p>
        )}
        <p style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: '0.5rem', marginBottom: 0 }}>
          Vous pouvez toujours coller les données du QR code dans la zone de texte ci-dessous.
        </p>
      </div>
    )
  }

  return (
    <div style={{ width: '100%', maxWidth: 400, margin: '0 auto' }}>
      <div
        id={scannerIdRef.current}
        style={{
          width: '100%',
          minHeight: '300px',
          borderRadius: '0.5rem',
          overflow: 'hidden',
          border: '2px solid #3b82f6',
          background: '#000',
          position: 'relative'
        }}
      />
      {isScanning && !lastResult && (
        <div style={{ 
          marginTop: '0.5rem', 
          padding: '0.75rem', 
          background: '#dbeafe', 
          borderRadius: '0.5rem',
          border: '1px solid #3b82f6',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '0.85rem', color: '#1e40af', margin: 0, fontWeight: '600' }}>
            📷 Scanner actif - Pointez la caméra vers le QR code
          </p>
          <p style={{ fontSize: '0.75rem', color: '#3b82f6', marginTop: '0.25rem', margin: 0 }}>
            Assurez-vous que le QR code est bien éclairé et centré
          </p>
        </div>
      )}
      {lastResult && (
        <div style={{ 
          marginTop: '0.5rem', 
          padding: '0.75rem', 
          background: '#d1fae5', 
          borderRadius: '0.5rem',
          border: '1px solid #10b981'
        }}>
          <p style={{ fontSize: '0.85rem', color: '#065f46', margin: 0, fontWeight: '600' }}>
            ✅ QR Code détecté !
          </p>
        </div>
      )}
      {error && (
        <div style={{ 
          marginTop: '0.5rem', 
          padding: '0.75rem', 
          background: '#fef2f2', 
          borderRadius: '0.5rem',
          border: '1px solid #fecaca'
        }}>
          <p style={{ 
            fontSize: '0.85rem', 
            color: '#b91c1c',
            margin: 0,
            marginBottom: '0.5rem'
          }}>
            ⚠️ {error}
          </p>
          {(cameraPermission === 'denied' || cameraPermission === 'notfound') && (
            <button
              onClick={handleRetry}
              style={{
                padding: '0.5rem 1rem',
                background: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: '600'
              }}
            >
              Réessayer
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default QrScanner
