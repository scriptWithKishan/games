import { Navigate } from 'react-router'
import { useAuth } from '../context/useAuth'

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-emerald-900">Loading table...</div>
  }

  return user ? children : <Navigate to="/auth" replace />
}

export default ProtectedRoute
