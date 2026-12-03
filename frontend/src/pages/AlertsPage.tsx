import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react'
import api from '@/api/client'
import { Badge, Button, Card, PageHeader, Select } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'
import { AlertItem } from '@/types'

const CATEGORY_LABELS: Record<string, string> = {
  tache_ambigue: 'Ambiguïté de responsabilité',
  tache_sans_responsable: 'Tâche sans responsable',
  tache_en_retard: 'Tâche en retard',
  blocage_ancien: 'Blocage ancien (≥ 5 j)',
  blocage_ouvert: 'Blocage ouvert',
  decision_non_recue: 'Décision sans accusé de réception',
  echeance_proche: 'Échéance proche',
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api
      .get<AlertItem[]>('/api/alerts', { params: { category: category || undefined } })
      .then((res) => setAlerts(res.data))
      .finally(() => setLoading(false))
  }, [category])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Centre de notifications & alertes"
        description="Détection automatique des retards, responsabilités manquantes, blocages anciens et décisions non réceptionnées."
        actions={
          <Select className="w-64" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Toutes les catégories ({alerts.length})</option>
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
        }
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-slate-200" />
      ) : alerts.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">Aucune alerte active</h3>
          <p className="mt-1 text-xs text-slate-500">
            Toutes les tâches ont un responsable, aucun blocage ouvert et toutes les décisions ont
            été accusées.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map((a) => (
            <Card key={a.id} className="p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle
                      className={`h-4 w-4 ${
                        a.severity === 'critical'
                          ? 'text-rose-600'
                          : a.severity === 'high'
                          ? 'text-amber-600'
                          : 'text-sky-600'
                      }`}
                    />
                    <Badge
                      variant={
                        a.severity === 'critical'
                          ? 'rose'
                          : a.severity === 'high'
                          ? 'amber'
                          : 'blue'
                      }
                    >
                      {a.titre}
                    </Badge>
                    <span className="text-xs font-medium text-slate-500">
                      {CATEGORY_LABELS[a.category] || a.category}
                    </span>
                    {a.projet_nom && (
                      <span className="text-xs text-slate-400">· {a.projet_nom}</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-800">{a.message}</p>
                  <div className="text-xs text-slate-500">
                    Acteur concerné : <strong>{a.acteur_concerne || '—'}</strong> · Référence :{' '}
                    {formatDate(a.date_reference)}
                  </div>
                </div>
                <Link to={a.route} className="shrink-0">
                  <Button variant="secondary" size="sm">
                    Traiter
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
