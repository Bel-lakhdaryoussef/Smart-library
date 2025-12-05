import axios from 'axios'

const API_BASE_URL = import.meta.env?.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'

export const TOKEN_KEYS = {
  access: 'library.access_token',
  refresh: 'library.refresh_token',
  user: 'library.user'
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json'
  }
})

const getAccessToken = () => localStorage.getItem(TOKEN_KEYS.access)
const clearSession = () => {
  localStorage.removeItem(TOKEN_KEYS.access)
  localStorage.removeItem(TOKEN_KEYS.refresh)
  localStorage.removeItem(TOKEN_KEYS.user)
}

const unwrap = (promise) =>
  promise.then((response) => {
    if (!response || typeof response !== 'object') {
      return response
    }
    const { data } = response
    if (data && Object.prototype.hasOwnProperty.call(data, 'data')) {
      return data.data
    }
    return data
  })

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearSession()
      if (window.location.pathname !== '/login') {
      window.location.href = '/login'
      }
    }
    // Gérer le mode maintenance (503)
    // Ne pas rediriger si on est sur la page de login ou d'authentification
    if (error.response?.status === 503 && error.response?.data?.maintenance) {
      const currentPath = window.location.pathname
      const isAuthPage = currentPath === '/login' || currentPath === '/register' || currentPath === '/'
      
      // Ne pas rediriger depuis les pages d'authentification
      if (!isAuthPage && currentPath !== '/maintenance') {
        // Utiliser replace pour éviter que l'utilisateur puisse revenir en arrière
        window.history.replaceState(null, '', '/maintenance')
        window.location.href = '/maintenance'
      }
    }
    return Promise.reject(error)
  }
)

// Auth endpoints
export const authAPI = {
  login: (credentials) => unwrap(api.post('/auth/login', credentials)),
  register: (payload) => unwrap(api.post('/auth/register', payload)),
  logout: () => api.post('/auth/logout'),
  refresh: (refreshToken) => unwrap(api.post('/auth/refresh', { refresh_token: refreshToken }))
    }

// Admin endpoints
export const adminAPI = {
  getUsers: () => unwrap(api.get('/admin/users')),
  createUser: (userData) => api.post('/admin/users', userData),
  updateUser: (id, userData) => api.put(`/admin/users/${id}`, userData),
      deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getBooks: () => unwrap(api.get('/livres')),
      createBook: (bookData) => api.post('/livres', bookData),
      updateBook: (id, bookData) => api.put(`/livres/${id}`, bookData),
      deleteBook: (id) => api.delete(`/livres/${id}`),
  uploadLivreFile: (id, file) => {
    const formData = new FormData()
    formData.append('fichier', file)
    // Axios définira automatiquement le Content-Type avec boundary pour FormData
    return api.post(`/livres/${id}/upload-file`, formData)
  },
  getCourses: () => unwrap(api.get('/cours')),
      deleteCourse: (id) => api.delete(`/cours/${id}`),
  getStats: () => unwrap(api.get('/admin/stats')),
  // Exports
  exportUsers: () => api.get('/admin/export/users', { responseType: 'blob' }),
  exportBooks: () => api.get('/admin/export/books', { responseType: 'blob' }),
  // Broadcast
  getBroadcast: () => unwrap(api.get('/admin/broadcast')),
  updateBroadcast: (data) => api.post('/admin/broadcast', data),
  disableBroadcast: () => api.post('/admin/broadcast/disable'),
  // Maintenance
  getMaintenanceMode: () => unwrap(api.get('/admin/maintenance')),
  toggleMaintenanceMode: (enabled) => api.post('/admin/maintenance', { enabled }),
  // Logs
  getLogs: (limit) => {
    return api.get('/admin/logs', { params: { limit } })
      .then(response => {
        // Le backend retourne directement un tableau ou { data: [...] }
        const data = response.data
        return Array.isArray(data) ? data : (data?.data || [])
      })
      .catch(err => {
        console.error('Erreur récupération logs:', err)
        return []
      })
    }
    }

// Bibliothecaire endpoints
export const biblioAPI = {
  getEmprunts: () => unwrap(api.get('/biblio/emprunts')),
      validerRetour: (id) => api.post(`/biblio/valider-retour/${id}`),
  getReclamations: () => unwrap(api.get('/biblio/reclamations')),
  repondreReclamation: (id, data) => api.post(`/biblio/reclamations/${id}/repondre`, data),
  updateStatutReclamation: (id, statut) => api.put(`/biblio/reclamations/${id}/statut`, { statut }),
  scanQrReservation: (qrData) => api.post('/biblio/scan-qr-reservation', { qr_data: qrData }),
  scanQrRetour: (qrData) => api.post('/biblio/scan-qr-retour', { qr_data: qrData }),
  getStats: () => unwrap(api.get('/biblio/stats')),
  getLivres: () => unwrap(api.get('/livres')),
  getBroadcast: () => unwrap(api.get('/broadcast'))
    }

// Professor endpoints
export const profAPI = {
      publishCourse: (courseData) => api.post('/cours', courseData),
  updateCourse: (id, courseData) => {
    if (courseData instanceof FormData) {
      courseData.append('_method', 'PUT')
      return api.post(`/cours/${id}`, courseData)
    }
    return api.put(`/cours/${id}`, courseData)
  },
      deleteCourse: (id) => api.delete(`/cours/${id}`),
  getMyCourses: () => unwrap(api.get('/mes-cours')),
  getStats: () => unwrap(api.get('/prof/stats')),
  // Annonces
  getMyAnnonces: () => unwrap(api.get('/mes-annonces')),
  createAnnonce: (annonceData) => api.post('/annonces', annonceData),
  updateAnnonce: (id, annonceData) => api.put(`/annonces/${id}`, annonceData),
  deleteAnnonce: (id) => api.delete(`/annonces/${id}`),
  getBroadcast: () => unwrap(api.get('/broadcast'))
    }

// Student endpoints
export const studentAPI = {
  getCourses: () => unwrap(api.get('/cours')),
      downloadCourse: (id) => api.get(`/cours/${id}/download`, { responseType: 'blob' }),
  searchBooks: (query) => unwrap(api.get('/search', { params: { q: query } })),
  listBooks: () => unwrap(api.get('/livres')),
  downloadBook: (id) => api.get(`/livres/${id}/download`, { responseType: 'blob' }),
      reserveBook: (bookId) => api.post('/reserve', { livre_id: bookId }),
  getEmprunts: () => unwrap(api.get('/emprunts')),
      returnBook: (empruntId) => api.post('/retour', { emprunt_id: empruntId }),
  annulerReservation: (empruntId) => api.delete(`/emprunts/${empruntId}/annuler`),
  downloadQrCode: (id) => api.get(`/emprunts/${id}/qr-code`, { responseType: 'blob' }),
  // Utilise unwrap pour récupérer directement le champ "data" du backend
  getQrCodeInfo: (id) => unwrap(api.get(`/emprunts/${id}/qr-info`)),
  regenerateQrCode: (id) => api.post(`/emprunts/${id}/regenerate-qr`),
      submitReclamation: (data) => api.post('/reclamations', data),
  getReclamations: () => unwrap(api.get('/reclamations')),
  updateReclamation: (id, data) => api.put(`/reclamations/${id}`, data),
  deleteReclamation: (id) => api.delete(`/reclamations/${id}`),
  getStats: () => unwrap(api.get('/etudiant/stats')),
  getRecommendations: () => unwrap(api.get('/etudiant/recommandations')),
  getAnnonces: () => unwrap(api.get('/annonces')),
  getBroadcast: () => unwrap(api.get('/broadcast')),
  checkMaintenance: () => unwrap(api.get('/maintenance/status'))
    }

export default api

