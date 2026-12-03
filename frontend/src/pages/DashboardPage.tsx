import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  FolderKanban,
  Info,
  ShieldAlert,
  UserX,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import api from '@/api/client'
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives'
import { formatDate, formatDateTime, cn } from '@/lib/utils'
import { DashboardData } from '@/types'

const PIE_COLORS = ['#94a3b8', '#059669', '#064e3b', '#f59e0b', '#e11d48']

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get<DashboardData>('/api/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      </div>
    )
  }

  const { kpis, charts, indicateurs } = data

  const kpiCards = [
    {
      label: 'Total projets',
      value: kpis.total_projets,
      icon: FolderKanban,
      tone: 'emerald',
      to: '/projects',
    },
    {
      label: 'Total tâches',
      value: kpis.total_taches,
      icon: ClipboardList,
      tone: 'slate',
      to: '/tasks',
    },
    {
      label: 'Tâches terminées',
      value: kpis.taches_terminees,
      icon: CheckCircle2,
      tone: 'emerald',
      to: '/tasks?statut=Terminée',
    },
    {
      label: 'Tâches en cours',
      value: kpis.taches_en_cours,
      icon: Clock,
      tone: 'blue',
      to: '/tasks?statut=En%20cours',
    },
    {
      label: 'Tâches en retard',
      value: kpis.taches_en_retard,
      icon: AlertTriangle,
      tone: kpis.taches_en_retard > 0 ? 'rose' : 'emerald',
      to: '/tasks?filter=overdue',
    },
    {
      label: 'Tâches sans responsable',
      value: kpis.taches_sans_responsable,
      icon: UserX,
      tone: kpis.taches_sans_responsable > 0 ? 'rose' : 'emerald',
      to: '/tasks?filter=unassigned',
    },
    {
      label: 'Blocages ouverts',
      value: kpis.blocages_ouverts,
      icon: ShieldAlert,
      tone: kpis.blocages_ouverts > 0 ? 'amber' : 'emerald',
      to: '/blockages?statut=Ouvert',
    },
    {
      label: 'Décisions en attente',
      value: kpis.decisions_en_attente,
      icon: FileWarning,
      tone: kpis.decisions_en_attente > 0 ? 'amber' : 'emerald',
      to: '/decisions?statut=En%20attente',
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tableau de bord de coordination"
        description="Programme « Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma » — indicateurs calculés en temps réel depuis PostgreSQL."
        actions={
          <>
            <Link to="/scenarios">
              <Button variant="secondary" size="sm">
                Tester les 3 conflits
              </Button>
            </Link>
            <Link to="/analytics">
              <Button size="sm">
                Voir les 3 indicateurs clés
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </>
        }
      />

      {/* Bandeau pédagogique */}
      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        <span>
          <strong>Données simulées à des fins pédagogiques :</strong> l’ensemble des écoles,
          acteurs, dates, blocages et décisions présentés dans cette démonstration proviennent de
          PostgreSQL pour illustrer les mécanismes de coordination.
        </span>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((item) => {
          const Icon = item.icon
          const iconBg =
            item.tone === 'rose'
              ? 'bg-rose-50 text-rose-700'
              : item.tone === 'amber'
              ? 'bg-amber-50 text-amber-700'
              : item.tone === 'blue'
              ? 'bg-sky-50 text-sky-700'
              : item.tone === 'slate'
              ? 'bg-slate-100 text-slate-700'
              : 'bg-emerald-50 text-emerald-700'
          return (
            <Link key={item.label} to={item.to}>
              <Card className="p-4 transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{item.label}</span>
                  <div className={cn('rounded-lg p-2', iconBg)}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">{item.value}</span>
                </div>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Section Alertes Importantes + Mini résumé 3 indicateurs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-rose-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Alertes importantes ({data.total_alertes})
              </h2>
            </div>
            <Link to="/alerts" className="text-xs font-medium text-emerald-700 hover:underline">
              Centre d’alertes →
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.alertes.slice(0, 5).map((alert) => (
              <Link
                key={alert.id}
                to={alert.route}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition-colors hover:border-emerald-300 hover:bg-white"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        alert.severity === 'critical'
                          ? 'rose'
                          : alert.severity === 'high'
                          ? 'amber'
                          : 'blue'
                      }
                    >
                      {alert.titre}
                    </Badge>
                    {alert.projet_nom && (
                      <span className="text-[11px] font-medium text-slate-500">
                        {alert.projet_nom}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-700">{alert.message}</p>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">
                  {alert.acteur_concerne}
                </span>
              </Link>
            ))}
          </div>
        </Card>

        {/* 3 Indicateurs clés du cahier des charges */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">3 Indicateurs de performance</h2>
            <Link to="/analytics" className="text-xs font-medium text-emerald-700 hover:underline">
              Détails →
            </Link>
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Tâches avec responsable</span>
                <Badge variant={indicateurs.proportion_taches_attribuees.atteint ? 'emerald' : 'rose'}>
                  Cible 100 %
                </Badge>
              </div>
              <div className="mt-1.5 text-xl font-bold text-slate-900">
                {indicateurs.proportion_taches_attribuees.valeur !== null
                  ? `${indicateurs.proportion_taches_attribuees.valeur} %`
                  : 'N/A'}
              </div>
              <div className="text-[11px] text-slate-500">
                {indicateurs.proportion_taches_attribuees.num} /{' '}
                {indicateurs.proportion_taches_attribuees.den} tâches attribuées
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Délai moyen blocages</span>
                <Badge variant={indicateurs.delai_moyen_blocages.atteint ? 'emerald' : 'amber'}>
                  Cible ≤ 5 j
                </Badge>
              </div>
              <div className="mt-1.5 text-xl font-bold text-slate-900">
                {indicateurs.delai_moyen_blocages.valeur !== null
                  ? `${indicateurs.delai_moyen_blocages.valeur} jours`
                  : 'Aucun résolu'}
              </div>
              <div className="text-[11px] text-slate-500">
                Sur {indicateurs.delai_moyen_blocages.nb_resolus} blocage(s) résolu(s)
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Respect des jalons</span>
                <Badge variant={indicateurs.respect_jalons.atteint ? 'emerald' : 'amber'}>
                  Cible ≥ 80 %
                </Badge>
              </div>
              <div className="mt-1.5 text-xl font-bold text-slate-900">
                {indicateurs.respect_jalons.valeur !== null
                  ? `${indicateurs.respect_jalons.valeur} %`
                  : 'Aucun jalon échu'}
              </div>
              <div className="text-[11px] text-slate-500">
                {indicateurs.respect_jalons.num} / {indicateurs.respect_jalons.den} jalons échus
                respectés
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Visualisations (Recharts) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-1 text-sm font-semibold text-slate-900">
            Évolution des tâches par semaine d’échéance
          </h3>
          <p className="mb-4 text-xs text-slate-500">Planifiées, terminées et en retard</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.evolution_taches}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="periode" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="planifiees"
                  name="Planifiées"
                  stroke="#047857"
                  fill="#d1fae5"
                />
                <Area
                  type="monotone"
                  dataKey="terminees"
                  name="Terminées"
                  stroke="#059669"
                  fill="#6ee7b7"
                />
                <Area
                  type="monotone"
                  dataKey="en_retard"
                  name="En retard"
                  stroke="#e11d48"
                  fill="#ffe4e6"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-1 text-sm font-semibold text-slate-900">Progression des projets (%)</h3>
          <p className="mb-4 text-xs text-slate-500">Avancement calculé selon les tâches terminées</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.progression_projets} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <YAxis dataKey="ecole" type="category" width={130} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: number) => `${val} %`} />
                <Bar dataKey="avancement" name="Avancement" fill="#059669" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-1 text-sm font-semibold text-slate-900">
            Répartition des tâches & projets par statut
          </h3>
          <p className="mb-4 text-xs text-slate-500">Vue consolidée du portefeuille</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="h-56">
              <div className="mb-1 text-center text-xs font-medium text-slate-500">Tâches</div>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.taches_par_statut}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={42}
                    outerRadius={68}
                    paddingAngle={3}
                  >
                    {charts.taches_par_statut.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="h-56">
              <div className="mb-1 text-center text-xs font-medium text-slate-500">Projets</div>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.projets_par_statut}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={42}
                    outerRadius={68}
                    paddingAngle={3}
                  >
                    {charts.projets_par_statut.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[(idx + 1) % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-1 text-sm font-semibold text-slate-900">Évolution des blocages</h3>
          <p className="mb-4 text-xs text-slate-500">Blocages ouverts vs résolus dans le temps</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.evolution_blocages}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="periode" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="ouverts" name="Ouverts" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolus" name="Résolus" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Tâches urgentes + Calendrier des échéances */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Tâches urgentes & à risque</h3>
            <Link to="/tasks" className="text-xs font-medium text-emerald-700 hover:underline">
              Toutes les tâches →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {data.taches_urgentes.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-900">{t.titre}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {t.projet_nom} · Resp :{' '}
                    <span className={t.sans_responsable ? 'font-semibold text-rose-600' : ''}>
                      {t.responsable_nom || 'Non attribué'}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {t.est_ambigue && <Badge variant="rose">Ambiguë</Badge>}
                  {t.sans_responsable && <Badge variant="rose">Sans resp.</Badge>}
                  {t.est_en_retard && <Badge variant="amber">En retard</Badge>}
                  <span className="text-[11px] text-slate-500">{formatDate(t.echeance)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-emerald-700" />
            <h3 className="text-sm font-semibold text-slate-900">Calendrier des échéances</h3>
          </div>
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1 custom-scrollbar">
            {data.echeances_calendrier.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-800">{formatDate(item.echeance)}</span>
                    {item.est_jalon && <Badge variant="emerald">Jalon</Badge>}
                    {item.est_en_retard && <Badge variant="rose">Dépassée</Badge>}
                  </div>
                  <div className="truncate text-xs text-slate-700">{item.titre}</div>
                </div>
                <Badge variant={item.statut === 'Terminée' ? 'emerald' : 'slate'}>
                  {item.statut}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Derniers blocages + Dernières décisions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Derniers blocages signalés</h3>
            <Link to="/blockages" className="text-xs font-medium text-emerald-700 hover:underline">
              Gérer les blocages →
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.derniers_blocages.map((b) => (
              <div key={b.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{b.tache_titre}</span>
                  <Badge variant={b.statut === 'Ouvert' ? 'rose' : 'emerald'}>
                    {b.statut} ({b.delai_jours} j)
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-600">{b.description}</p>
                <div className="mt-1.5 text-[11px] text-slate-500">
                  Acteur attendu : <strong>{b.acteur_attendu_nom}</strong>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Dernières décisions</h3>
            <Link to="/decisions" className="text-xs font-medium text-emerald-700 hover:underline">
              Suivi des décisions →
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.dernieres_decisions.map((d) => (
              <div key={d.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{d.objet}</span>
                  <Badge variant={d.statut_reception === 'Reçue' ? 'emerald' : 'amber'}>
                    {d.statut_reception}
                  </Badge>
                </div>
                <div className="mt-1 text-[11px] text-slate-600">
                  {d.emetteur_nom} → <strong>{d.destinataire_nom}</strong> · Émise le{' '}
                  {formatDateTime(d.date_emission)}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
