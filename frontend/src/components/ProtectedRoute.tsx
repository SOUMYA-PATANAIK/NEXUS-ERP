
import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import api from '../services/api'

export default function ProtectedRoute() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null)

  useEffect(() => {
    const verifyUser = async () => {
      const token = localStorage.getItem('access_token')

      if (!token) {
        setAuthenticated(false)
        return
      }

      try {
        const response = await api.get('/auth/me')

        localStorage.setItem('user', JSON.stringify(response.data))
        setAuthenticated(true)
      } catch {
        localStorage.removeItem('access_token')
        localStorage.removeItem('user')
        setAuthenticated(false)
      }
    }

    verifyUser()
  }, [])

  if (authenticated === null) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: '#f7f8f5',
        color: '#263e22',
        fontSize: '14px'
      }}>
        Verifying your workspace access...
      </div>
    )
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
