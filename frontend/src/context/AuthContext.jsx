import { createContext, useContext, useState, useEffect } from 'react'
import { TOKEN_KEYS } from '../api/api'

const AuthContext = createContext(null)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

const readUserFromStorage = () => {
  const rawUser = localStorage.getItem(TOKEN_KEYS.user)
  return rawUser ? JSON.parse(rawUser) : null
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [accessToken, setAccessToken] = useState(null)
  const [refreshToken, setRefreshToken] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedAccess = localStorage.getItem(TOKEN_KEYS.access)
    const storedRefresh = localStorage.getItem(TOKEN_KEYS.refresh)
    const storedUser = readUserFromStorage()

    if (storedAccess && storedUser) {
      setAccessToken(storedAccess)
      setRefreshToken(storedRefresh)
      setUser(storedUser)
    }
    setLoading(false)
  }, [])

  const persistSession = ({ access_token, refresh_token, user: userData }) => {
    if (!access_token || !userData) {
      throw new Error('Session data is incomplete')
    }

    localStorage.setItem(TOKEN_KEYS.access, access_token)
    if (refresh_token) {
      localStorage.setItem(TOKEN_KEYS.refresh, refresh_token)
      setRefreshToken(refresh_token)
    }
    localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(userData))

    setAccessToken(access_token)
    setUser(userData)
  }

  const login = (session) => {
    persistSession(session)
  }

  const logout = () => {
    localStorage.removeItem(TOKEN_KEYS.access)
    localStorage.removeItem(TOKEN_KEYS.refresh)
    localStorage.removeItem(TOKEN_KEYS.user)
    setAccessToken(null)
    setRefreshToken(null)
    setUser(null)
  }

  const value = {
    user,
    accessToken,
    refreshToken,
    login,
    logout,
    isAuthenticated: !!accessToken,
    loading
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

