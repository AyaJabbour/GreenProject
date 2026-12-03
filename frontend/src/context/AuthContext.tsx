import React, { createContext, useContext, useEffect, useState } from 'react'
import api from '@/api/client'
import { RoleType, User } from '@/types'

interface AuthContextValue {
  user: User | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (payload: {
    email: string
    full_name: string
    password: string
    role: RoleType
  }) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('greenproject_token'))
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('greenproject_user')
    if (!raw) return null
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState<boolean>(!!token && !user)

  const refreshUser = async () => {
    try {
      const { data } = await api.get<User>('/api/auth/me')
      setUser(data)
      localStorage.setItem('greenproject_user', JSON.stringify(data))
    } catch {
      localStorage.removeItem('greenproject_token')
      localStorage.removeItem('greenproject_user')
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      refreshUser()
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email: string, password: string) => {
    const { data } = await api.post<{ access_token: string; user: User }>('/api/auth/login', {
      email,
      password,
    })
    localStorage.setItem('greenproject_token', data.access_token)
    localStorage.setItem('greenproject_user', JSON.stringify(data.user))
    setToken(data.access_token)
    setUser(data.user)
  }

  const register = async (payload: {
    email: string
    full_name: string
    password: string
    role: RoleType
  }) => {
    const { data } = await api.post<{ access_token: string; user: User }>(
      '/api/auth/register',
      payload
    )
    localStorage.setItem('greenproject_token', data.access_token)
    localStorage.setItem('greenproject_user', JSON.stringify(data.user))
    setToken(data.access_token)
    setUser(data.user)
  }

  const logout = () => {
    localStorage.removeItem('greenproject_token')
    localStorage.removeItem('greenproject_user')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider')
  return ctx
}
