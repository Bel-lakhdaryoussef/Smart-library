import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import Modal from '../../components/Modal'
import { adminAPI } from '../../api/api'
import './UsersManagement.css'

const UsersManagement = () => {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'etudiant',
    filiere: ''
  })

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const response = await adminAPI.getUsers()
      // Gérer la pagination Laravel si présente
      let usersList = []
      if (response?.data) {
        // Si c'est une pagination Laravel
        usersList = Array.isArray(response.data) ? response.data : (response.data?.data || [])
      } else if (Array.isArray(response)) {
        usersList = response
      }
      setUsers(usersList)
    } catch (err) {
      setError('Erreur lors du chargement des utilisateurs')
      console.error('Erreur fetchUsers:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditingUser(user)
      setFormData({
        name: user.name || '',
        email: user.email || '',
        password: '',
        role: user.role || 'etudiant',
        filiere: user.filiere || ''
      })
    } else {
      setEditingUser(null)
      setFormData({
        name: '',
        email: '',
        password: '',
        role: 'etudiant',
        filiere: ''
      })
    }
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingUser(null)
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'etudiant',
      filiere: ''
    })
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData({
      ...formData,
      [name]: value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validation
    if (!formData.name || !formData.email) {
      setError('Le nom et l\'email sont requis')
      return
    }

    if (!editingUser && !formData.password) {
      setError('Le mot de passe est requis pour créer un utilisateur')
      return
    }

    if (formData.role === 'etudiant' && !formData.filiere) {
      setError('La filière est requise pour les étudiants')
      return
    }

    try {
      const userData = { ...formData }
      
      // Nettoyer les données selon les règles backend
      if (editingUser && !userData.password) {
        delete userData.password
      }
      
      // Si ce n'est pas un étudiant, ne pas envoyer filiere
      if (userData.role !== 'etudiant') {
        delete userData.filiere
      } else if (!userData.filiere) {
        // Si étudiant sans filière, utiliser une valeur par défaut
        userData.filiere = 'IL'
      }

      if (editingUser) {
        await adminAPI.updateUser(editingUser.id, userData)
      } else {
        await adminAPI.createUser(userData)
      }
      handleCloseModal()
      fetchUsers()
    } catch (err) {
      const errorMessage = err.response?.data?.message || 
                          (err.response?.data?.errors ? 
                            Object.values(err.response.data.errors).flat().join(', ') : 
                            'Problème d\'enregistrement')
      setError(errorMessage)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
      return
    }

    try {
      await adminAPI.deleteUser(id)
      setUsers(users.filter((user) => user.id !== id))
    } catch (err) {
      setError(err.response?.data?.message || 'Problème de suppression')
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
        <div className="page-header">
        <h1 className="page-title">Gestion des Utilisateurs</h1>
          <button
            className="btn btn-primary"
            onClick={() => handleOpenModal()}
          >
            Ajouter un utilisateur
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nom</th>
                <th>Email</th>
                <th>Rôle</th>
                <th>Filière</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center' }}>
                    Aucun utilisateur trouvé
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>
                      <span className="badge badge-role">{user.role}</span>
                    </td>
                    <td>{user.filiere || '-'}</td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenModal(user)}
                        style={{ marginRight: '0.5rem' }}
                      >
                        Modifier
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(user.id)}
                      >
                        Supprimer
                      </button>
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
          title={editingUser ? 'Modifier l\'utilisateur' : 'Ajouter un utilisateur'}
        >
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="name" className="form-label">
                Nom complet *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                className="form-input"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                Email *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                className="form-input"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="password" className="form-label">
                Mot de passe {!editingUser && '*'}
                {editingUser && <span style={{ fontSize: '0.9rem', color: '#666' }}> (laisser vide pour ne pas changer)</span>}
              </label>
              <input
                type="password"
                id="password"
                name="password"
                className="form-input"
                value={formData.password}
                onChange={handleChange}
                required={!editingUser}
                minLength={8}
              />
            </div>
            <div className="form-group">
              <label htmlFor="role" className="form-label">
                Rôle *
              </label>
              <select
                id="role"
                name="role"
                className="form-input"
                value={formData.role}
                onChange={handleChange}
                required
              >
                <option value="etudiant">Étudiant</option>
                <option value="prof">Professeur</option>
                <option value="bibliothecaire">Bibliothécaire</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>
            {formData.role === 'etudiant' && (
              <div className="form-group">
                <label htmlFor="filiere" className="form-label">
                  Filière * (pour étudiants)
                </label>
                <select
                  id="filiere"
                  name="filiere"
                  className="form-input"
                  value={formData.filiere}
                  onChange={handleChange}
                  required={formData.role === 'etudiant'}
                >
                  <option value="">Sélectionner une filière</option>
                  <option value="IL">IL</option>
                  <option value="ADIA">ADIA</option>
                </select>
              </div>
            )}
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button type="submit" className="btn btn-primary">
                {editingUser ? 'Modifier' : 'Ajouter'}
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

export default UsersManagement

