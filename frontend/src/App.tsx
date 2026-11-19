import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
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

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard/schedule" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route path="/dashboard" element={<MasterLayout />}>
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
  )
}

export default App
