import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api, { clearSession } from '../services/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('erp_user')
    const token  = localStorage.getItem('erp_token')
    if (stored && token) {
      try {
        setUser(JSON.parse(stored))
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      } catch {
        clearSession()
      }
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    const { accessToken, refreshToken, ...userData } = data.data
    localStorage.setItem('erp_token',         accessToken)
    localStorage.setItem('erp_refresh_token', refreshToken)
    localStorage.setItem('erp_user',          JSON.stringify(userData))
    api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
    setUser(userData)
    return userData
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  // Keep the cached profile in sync after the user edits it
  const updateUser = useCallback((changes) => {
    setUser((prev) => {
      const next = { ...prev, ...changes }
      localStorage.setItem('erp_user', JSON.stringify(next))
      return next
    })
  }, [])

  const isAdmin   = user?.role === 'ADMIN'
  const isFaculty = user?.role === 'FACULTY'
  const isStudent = user?.role === 'STUDENT'

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, isAdmin, isFaculty, isStudent }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
