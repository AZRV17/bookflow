import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppProvider, useApp } from './context/AppContext'
import { MasterLayout } from './components/MasterLayout'
import { Toast } from './components/Toast'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { SchedulePage } from './pages/SchedulePage'
import { ServicesPage } from './pages/ServicesPage'
import { ScheduleSettingsPage } from './pages/ScheduleSettingsPage'
import { ProfilePage } from './pages/ProfilePage'
import { PublicBookingPage } from './pages/PublicBookingPage'
import { ClientBookingPage } from './pages/ClientBookingPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
    },
  },
})

function ProtectedMasterLayout() {
  const { isAuthenticated, isLoadingAuth } = useApp()

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center text-sm text-zinc-500">
        Загрузка кабинета...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <MasterLayout />
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard/schedule" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route path="/dashboard" element={<ProtectedMasterLayout />}>
              <Route index element={<Navigate to="/dashboard/schedule" replace />} />
              <Route path="schedule" element={<SchedulePage />} />
              <Route path="services" element={<ServicesPage />} />
              <Route path="schedule-settings" element={<ScheduleSettingsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="/m/:slug" element={<PublicBookingPage />} />
            <Route path="/booking/:token" element={<ClientBookingPage />} />
            <Route path="*" element={<Navigate to="/dashboard/schedule" replace />} />
          </Routes>
          <Toast />
        </BrowserRouter>
      </AppProvider>
    </QueryClientProvider>
  )
}

export default App
