import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  Scissors,
  Clock,
  User,
  ExternalLink,
  LogOut,
} from 'lucide-react'
import { BrandLogo } from './BrandLogo'
import { useApp } from '../context/AppContext'
import { useBookings } from '../api/hooks'

const NAV_ITEMS = [
  { to: '/dashboard/schedule', label: 'Расписание', icon: CalendarDays },
  { to: '/dashboard/services', label: 'Услуги', icon: Scissors },
  { to: '/dashboard/schedule-settings', label: 'График', icon: Clock },
  { to: '/dashboard/profile', label: 'Профиль', icon: User },
]

export function MasterLayout() {
  const { profile, logout } = useApp()
  const { data: bookings = [] } = useBookings()
  const navigate = useNavigate()

  if (!profile) return null

  const pendingCount = bookings.filter((b) => b.status === 'pending').length

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-8">
            <Link to="/dashboard/schedule" className="focus:outline-none">
              <BrandLogo />
            </Link>

            <nav className="flex items-center gap-1" aria-label="Основная навигация">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-zinc-100 text-zinc-900'
                        : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {to === '/dashboard/schedule' && pendingCount > 0 && (
                    <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800 tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/m/${profile.slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100/80"
            >
              <span>Публичная страница</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <div className="h-5 w-px bg-zinc-200" />

            <Link
              to="/dashboard/profile"
              className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition-colors hover:bg-zinc-100"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white">
                {initials}
              </span>
              <span className="hidden text-sm font-medium text-zinc-800 sm:inline">
                {profile.name}
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title="Выйти из кабинета"
              className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-7">
        <Outlet />
      </main>
    </div>
  )
}
