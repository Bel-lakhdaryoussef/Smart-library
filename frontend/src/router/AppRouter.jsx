import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { studentAPI } from '../api/api'

// Auth pages
import Login from '../pages/Login'
import Register from '../pages/Register'
import Home from '../pages/Home'

// Admin pages
import DashboardAdmin from '../pages/admin/DashboardAdmin'
import UsersManagement from '../pages/admin/UsersManagement'
import BooksManagement from '../pages/admin/BooksManagement'
import CoursesManagement from '../pages/admin/CoursesManagement'

// Bibliothecaire pages
import DashboardBiblio from '../pages/biblio/DashboardBiblio'
import EmpruntsBiblio from '../pages/biblio/EmpruntsBiblio'
import ReclamationsBiblio from '../pages/biblio/ReclamationsBiblio'
import LivresBiblio from '../pages/biblio/LivresBiblio'

// Professor pages
import DashboardProf from '../pages/prof/DashboardProf'
import MesCoursProf from '../pages/prof/MesCoursProf'
import MesAnnoncesProf from '../pages/prof/MesAnnoncesProf'

// Student pages
import DashboardEtudiant from '../pages/etudiant/DashboardEtudiant'
import MesCoursEtudiant from '../pages/etudiant/MesCoursEtudiant'
import Livres from '../pages/etudiant/Livres'
import EmpruntsEtudiant from '../pages/etudiant/EmpruntsEtudiant'
import ReclamationsEtudiant from '../pages/etudiant/ReclamationsEtudiant'
import AnnoncesEtudiant from '../pages/etudiant/AnnoncesEtudiant'

// Shared pages
import Profil from '../pages/Profil'
import Maintenance from '../pages/Maintenance'

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth()
  const [maintenanceMode, setMaintenanceMode] = useState(null)
  const [checkingMaintenance, setCheckingMaintenance] = useState(true)

  useEffect(() => {
    const checkMaintenance = async () => {
      try {
        // Les admins ne sont pas bloqués par le mode maintenance
        if (user?.role === 'admin') {
          setMaintenanceMode(false)
          setCheckingMaintenance(false)
          return
        }

        // Vérifier le mode maintenance pour les autres utilisateurs
        const status = await studentAPI.checkMaintenance()
        setMaintenanceMode(status?.enabled || false)
      } catch (err) {
        // Si erreur, considérer que le mode maintenance n'est pas activé
        setMaintenanceMode(false)
      } finally {
        setCheckingMaintenance(false)
      }
    }

    if (isAuthenticated && user) {
      checkMaintenance()
    } else {
      setCheckingMaintenance(false)
    }
  }, [isAuthenticated, user])

  if (loading || checkingMaintenance) {
    return <div className="loading">Chargement...</div>
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Si mode maintenance activé et utilisateur n'est pas admin, rediriger vers maintenance
  if (maintenanceMode && user?.role !== 'admin') {
    return <Navigate to="/maintenance" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={`/dashboard-${user?.role}`} replace />
  }

  return children
}

// Public Route Component (redirect if authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, user, loading } = useAuth()

  if (loading) {
    return <div className="loading">Chargement...</div>
  }

  if (isAuthenticated) {
    const role = user?.role
    const dashboardMap = {
      admin: '/dashboard-admin',
      bibliothecaire: '/dashboard-biblio',
      prof: '/dashboard-prof',
      etudiant: '/dashboard-etudiant'
    }
    return <Navigate to={dashboardMap[role] || '/dashboard-etudiant'} replace />
  }

  return children
}

function AppRouter() {
  return (
    <Routes>
      {/* Public landing */}
      <Route path="/" element={<Home />} />

      {/* Public routes */}
      <Route path="/maintenance" element={<Maintenance />} />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* Admin routes */}
      <Route
        path="/dashboard-admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardAdmin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <UsersManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/livres"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <BooksManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/cours-admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <CoursesManagement />
          </ProtectedRoute>
        }
      />

      {/* Bibliothecaire routes */}
      <Route
        path="/dashboard-biblio"
        element={
          <ProtectedRoute allowedRoles={['bibliothecaire']}>
            <DashboardBiblio />
          </ProtectedRoute>
        }
      />
      <Route
        path="/biblio/emprunts"
        element={
          <ProtectedRoute allowedRoles={['admin', 'bibliothecaire']}>
            <EmpruntsBiblio />
          </ProtectedRoute>
        }
      />
      <Route
        path="/biblio/reclamations"
        element={
          <ProtectedRoute allowedRoles={['bibliothecaire']}>
            <ReclamationsBiblio />
          </ProtectedRoute>
        }
      />
      <Route
        path="/biblio/livres"
        element={
          <ProtectedRoute allowedRoles={['bibliothecaire']}>
            <LivresBiblio />
          </ProtectedRoute>
        }
      />

      {/* Professor routes */}
      <Route
        path="/dashboard-prof"
        element={
          <ProtectedRoute allowedRoles={['prof']}>
            <DashboardProf />
          </ProtectedRoute>
        }
      />
      <Route
        path="/cours-prof"
        element={
          <ProtectedRoute allowedRoles={['prof']}>
            <MesCoursProf />
          </ProtectedRoute>
        }
      />
      <Route
        path="/annonces-prof"
        element={
          <ProtectedRoute allowedRoles={['prof']}>
            <MesAnnoncesProf />
          </ProtectedRoute>
        }
      />

      {/* Student routes */}
      <Route
        path="/dashboard-etudiant"
        element={
          <ProtectedRoute allowedRoles={['etudiant']}>
            <DashboardEtudiant />
          </ProtectedRoute>
        }
      />
      <Route
        path="/cours-etudiant"
        element={
          <ProtectedRoute allowedRoles={['etudiant']}>
            <MesCoursEtudiant />
          </ProtectedRoute>
        }
      />
      <Route
        path="/livres"
        element={
          <ProtectedRoute allowedRoles={['etudiant']}>
            <Livres />
          </ProtectedRoute>
        }
      />
      <Route
        path="/emprunts"
        element={
          <ProtectedRoute allowedRoles={['etudiant']}>
            <EmpruntsEtudiant />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reclamations"
        element={
          <ProtectedRoute allowedRoles={['etudiant']}>
            <ReclamationsEtudiant />
          </ProtectedRoute>
        }
      />
      <Route
        path="/annonces"
        element={
          <ProtectedRoute allowedRoles={['etudiant']}>
            <AnnoncesEtudiant />
          </ProtectedRoute>
        }
      />

      {/* Shared routes */}
      <Route
        path="/profil"
        element={
          <ProtectedRoute>
            <Profil />
          </ProtectedRoute>
        }
      />

      {/* Default redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRouter

