import React, { createContext, useCallback, useContext, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, getAuthToken, setAuthToken } from '../api/client'
import { queryKeys, useMe } from '../api/hooks'
import type { MasterProfile } from '../types'

interface ToastMessage {
  id: number
  text: string
}

interface AppContextValue {
  profile: MasterProfile | null
  isAuthenticated: boolean
  isLoadingAuth: boolean
  toast: ToastMessage | null
  showToast: (text: string) => void
  login: (email: string, password: string) => Promise<void>
  register: (data: {
    email: string
    password: string
    name: string
    specialization: string
  }) => Promise<MasterProfile>
  logout: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient()
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getAuthToken()))
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const { data: profile = null, isLoading, isError } = useMe()

  if (hasToken && isError) {
    setAuthToken(null)
    setHasToken(false)
  }

  const showToast = useCallback((text: string) => {
    const id = Date.now()
    setToast({ id, text })
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr))
    }, 3200)
  }, [])

  const login = async (email: string, password: string) => {
    const res = await api.login({ email, password })
    setAuthToken(res.token)
    setHasToken(true)
    qc.setQueryData(queryKeys.me, res.profile)
    showToast('Вы вошли в личный кабинет')
  }

  const register = async (data: {
    email: string
    password: string
    name: string
    specialization: string
  }) => {
    const res = await api.register(data)
    setAuthToken(res.token)
    setHasToken(true)
    qc.setQueryData(queryKeys.me, res.profile)
    showToast(`Аккаунт создан. Публичная страница: /m/${res.profile.slug}`)
    return res.profile
  }

  const logout = () => {
    setAuthToken(null)
    setHasToken(false)
    qc.clear()
  }

  return (
    <AppContext.Provider
      value={{
        profile,
        isAuthenticated: hasToken && Boolean(profile),
        isLoadingAuth: hasToken && isLoading,
        toast,
        showToast,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
