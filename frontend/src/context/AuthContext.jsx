import { useEffect, useMemo, useState } from 'react'
import { request } from '../services/api'
import { AuthContext } from './authContextValue'

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('poker_user')
    return saved ? JSON.parse(saved) : null
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadProfile = async () => {
      if (!localStorage.getItem('poker_token')) {
        setLoading(false)
        return
      }

      try {
        const profile = await request('/auth/me')
        setUser(profile)
        localStorage.setItem('poker_user', JSON.stringify(profile))
      } catch {
        localStorage.removeItem('poker_token')
        localStorage.removeItem('poker_user')
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  const login = async (mode, form) => {
    const data = await request(`/auth/${mode}`, {
      method: 'POST',
      body: JSON.stringify(form),
    })
    localStorage.setItem('poker_token', data.token)
    localStorage.setItem('poker_user', JSON.stringify(data.user))
    setUser(data.user)
  }

  const logout = () => {
    localStorage.removeItem('poker_token')
    localStorage.removeItem('poker_user')
    setUser(null)
  }

  const value = useMemo(() => ({ user, setUser, loading, login, logout }), [user, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
