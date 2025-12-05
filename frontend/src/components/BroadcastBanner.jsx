import { useState, useEffect } from 'react'
import { studentAPI, profAPI, biblioAPI } from '../api/api'
import { useAuth } from '../context/AuthContext'
import './BroadcastBanner.css'

const BroadcastBanner = () => {
  const { user } = useAuth()
  const [broadcast, setBroadcast] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user && ['etudiant', 'prof', 'bibliothecaire'].includes(user.role)) {
      fetchBroadcast()
    } else {
      setLoading(false)
    }
  }, [user])

  const fetchBroadcast = async () => {
    try {
      setLoading(true)
      // L'endpoint /broadcast est accessible à tous les utilisateurs authentifiés
      let data
      if (user?.role === 'prof') {
        data = await profAPI.getBroadcast()
      } else if (user?.role === 'bibliothecaire') {
        data = await biblioAPI.getBroadcast()
      } else {
        data = await studentAPI.getBroadcast()
      }
      
      if (data && data.active) {
        setBroadcast(data)
      } else {
        setBroadcast(null)
      }
    } catch (err) {
      console.error('Erreur récupération broadcast:', err)
      setBroadcast(null)
    } finally {
      setLoading(false)
    }
  }

  if (loading || !broadcast || !broadcast.active) {
    return null
  }

  const getTypeClass = () => {
    switch (broadcast.type) {
      case 'alert':
        return 'broadcast-banner-alert'
      case 'success':
        return 'broadcast-banner-success'
      default:
        return 'broadcast-banner-info'
    }
  }

  const getIcon = () => {
    switch (broadcast.type) {
      case 'alert':
        return '⚠️'
      case 'success':
        return '✅'
      default:
        return 'ℹ️'
    }
  }

  return (
    <div className={`broadcast-banner ${getTypeClass()}`}>
      <div className="broadcast-banner-content">
        <span className="broadcast-banner-icon">{getIcon()}</span>
        <span className="broadcast-banner-message">{broadcast.message}</span>
      </div>
    </div>
  )
}

export default BroadcastBanner

