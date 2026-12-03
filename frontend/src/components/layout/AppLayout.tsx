import React, { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  FlaskConical,
  FolderKanban,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldAlert,
  Sun,
  Users,
  X,
} from 'lucide-react'
import api from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { ROLE_SHORT_LABELS, cn } from '@/lib/utils'
import { AlertItem } from '@/types'

const NAV_ITEMS = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projets', icon: FolderKanban },
  { to: '/tasks', label: 'Tâches & Jalons', icon: ClipboardList },
  { to: '/blockages', label: 'Blocages', icon: ShieldAlert },
  { to: '/decisions', label: 'Décisions', icon: FileCheck2 },
  { to: '/actors', label: 'Acteurs & RACI', icon: Users },
  { to: '/analytics', label: 'Indicateurs KPI', icon: BarChart3 },
  { to: '/scenarios', label: '3 Scénarios de test', icon: FlaskConical },
  { to: '/alerts', label: 'Centre d’alertes', icon: AlertTriangle },
  { to: '/audit', label: 'Audit & Traçabilité', icon: History },
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [notifOpen, setNotifOpen] = useState(false)

  useEffect(() => {
    let mounted = true
    const fetchAlerts = async () => {
      try {
        const { data } = await api.get<AlertItem[]>('/api/alerts')
        if (mounted) setAlerts(data)
      } catch {
        // Ignore silent background polling failure
      }
    }
    fetchAlerts()
    const timer = setInterval(fetchAlerts, 20000)
    return () => {
      mounted = false
      clearInterval(timer)
    }
  }, [])

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchTerm.trim()
    if (!q) return
    navigate(`/projects?q=${encodeURIComponent(q)}`)
  }

  const criticalCount = alerts.filter(
    (a) => a.severity === 'critical' || a.severity === 'high'
  ).length

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-emerald-950/10 bg-emerald-950 text-emerald-50 transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-emerald-900/80 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
              <Sun className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">GreenProject</div>
              <div className="text-[11px] text-emerald-300/80">Coordination Bas-Carbone</div>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 py-3">
          <div className="rounded-xl border border-emerald-800/70 bg-emerald-900/50 px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              Programme pilote
            </div>
            <div className="mt-0.5 text-xs font-medium leading-snug text-white">
              Solaire sur les écoles — Tanger–Tétouan–Al Hoceïma
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2 custom-scrollbar">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const showBadge = item.to === '/alerts' && alerts.length > 0
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-emerald-700/80 text-white shadow-sm'
                      : 'text-emerald-100/80 hover:bg-emerald-900/70 hover:text-white'
                  )
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {showBadge && (
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    {alerts.length}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-emerald-900/80 p-3">
          <div className="flex items-center gap-2 rounded-lg bg-emerald-900/40 px-3 py-2 text-[11px] text-emerald-200/90">
            <Activity className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>Données simulées à des fins pédagogiques</span>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <form onSubmit={handleGlobalSearch} className="relative hidden sm:block sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher un projet, une école..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {alerts.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {alerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Alertes de coordination
                      </div>
                      <div className="text-xs text-slate-500">
                        {criticalCount} prioritaire(s) sur {alerts.length} alerte(s)
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setNotifOpen(false)
                        navigate('/alerts')
                      }}
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Tout voir
                    </button>
                  </div>
                  <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto custom-scrollbar">
                    {alerts.length === 0 ? (
                      <div className="flex items-center gap-2 px-4 py-6 text-sm text-slate-500">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Aucune alerte active.
                      </div>
                    ) : (
                      alerts.slice(0, 6).map((a) => (
                        <button
                          key={a.id}
                          onClick={() => {
                            setNotifOpen(false)
                            navigate(a.route)
                          }}
                          className="w-full px-4 py-3 text-left transition-colors hover:bg-slate-50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">{a.titre}</span>
                            <span
                              className={cn(
                                'rounded-full px-2 py-0.5 text-[10px] font-medium',
                                a.severity === 'critical'
                                  ? 'bg-rose-50 text-rose-700'
                                  : a.severity === 'high'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-sky-50 text-sky-700'
                              )}
                            >
                              {a.entity_type}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500">{a.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User profile */}
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 py-1 pl-2.5 pr-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 text-xs font-semibold text-white">
                {user?.full_name?.slice(0, 2).toUpperCase() || 'GP'}
              </div>
              <div className="hidden text-left md:block">
                <div className="text-xs font-semibold text-slate-900">{user?.full_name}</div>
                <div className="text-[11px] font-medium text-emerald-700">
                  {user ? ROLE_SHORT_LABELS[user.role] : ''}
                </div>
              </div>
              <button
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
                title="Se déconnecter"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
