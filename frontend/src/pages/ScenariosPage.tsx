import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import api from '@/api/client'
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives'
import { useAuth } from '@/context/AuthContext'
import { extractErrorMessage } from '@/lib/utils'
import { AnalyticsData, ScenarioItem } from '@/types'

export default function ScenariosPage() {
  const { user } = useAuth()
  const isCoordinator = user?.role === 'coordinateur'

  const [scenarios, setScenarios] = useState<ScenarioItem[]>([])
  const [indicateurs, setIndicateurs] = useState<AnalyticsData['indicateurs'] | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const fetchScenarios = async () => {
    setLoading(true)
    try {
      const { data } = await api.get<{
        scenarios: ScenarioItem[]
        indicateurs: AnalyticsData['indicateurs']
      }>('/api/scenarios')
      setScenarios(data.scenarios)
      setIndicateurs(data.indicateurs)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchScenarios()
  }, [])

  const handleResetDemo = async () => {
    if (
      !window.confirm(
        'Réinitialiser les données de démonstration pour rejouer les 3 scénarios de conflit depuis l’état initial ?'
      )
    )
      return
    setBusy(true)
    try {
      await api.post('/api/scenarios/reset-demo')
      await fetchScenarios()
    } catch (err) {
      alert(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleRecreate = async (num: number) => {
    setBusy(true)
    try {
      await api.post(`/api/scenarios/${num}/recreer`)
      await fetchScenarios()
    } catch (err) {
      alert(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const scenarioActionRoute = (num: number) => {
    if (num === 1) return '/tasks?filter=ambigue'
    if (num === 2) return '/tasks?filter=unassigned'
    return '/decisions?statut=En%20attente'
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Protocole de vérification : les 3 scénarios de conflit"
        description="Section 13 du cahier des charges — testez en direct la détection et la résolution des 3 situations critiques sur PostgreSQL."
        actions={
          isCoordinator && (
            <Button variant="outline" onClick={handleResetDemo} disabled={busy}>
              <RotateCcw className="h-4 w-4" />
              Réinitialiser la démo
            </Button>
          )
        }
      />

      {indicateurs && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="p-4">
            <div className="text-xs text-slate-500">Indicateur 1 · Tâches attribuées</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-xl font-bold text-slate-900">
                {indicateurs.proportion_taches_attribuees.valeur ?? '—'} %
              </span>
              <Badge
                variant={indicateurs.proportion_taches_attribuees.atteint ? 'emerald' : 'rose'}
              >
                Cible 100 %
              </Badge>
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-slate-500">Indicateur 2 · Délai moyen blocages</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-xl font-bold text-slate-900">
                {indicateurs.delai_moyen_blocages.valeur ?? '—'} j
              </span>
              <Badge variant={indicateurs.delai_moyen_blocages.atteint ? 'emerald' : 'amber'}>
                Cible ≤ 5 j
              </Badge>
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-slate-500">Indicateur 3 · Respect des jalons</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-xl font-bold text-slate-900">
                {indicateurs.respect_jalons.valeur ?? '—'} %
              </span>
              <Badge variant={indicateurs.respect_jalons.atteint ? 'emerald' : 'amber'}>
                Cible ≥ 80 %
              </Badge>
            </div>
          </Card>
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-slate-200" />
      ) : (
        <div className="space-y-4">
          {scenarios.map((s) => (
            <Card
              key={s.numero}
              className={`p-5 border-l-4 ${
                s.etat === 'conflit_actif' ? 'border-l-rose-600' : 'border-l-emerald-600'
              }`}
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-emerald-700" />
                    <h2 className="text-base font-semibold text-slate-900">{s.titre}</h2>
                    {s.etat === 'conflit_actif' ? (
                      <Badge variant="rose">
                        <AlertTriangle className="h-3 w-3" /> Conflit détecté ({s.nb_cas_actifs})
                      </Badge>
                    ) : (
                      <Badge variant="emerald">
                        <CheckCircle2 className="h-3 w-3" /> Résolu
                      </Badge>
                    )}
                    <Badge variant="slate">{s.source_entretien}</Badge>
                  </div>

                  <p className="text-xs text-slate-700">{s.description}</p>
                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <strong>Comportement attendu :</strong> {s.comportement_attendu}
                  </div>

                  {s.elements.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {s.elements.map((el, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs text-rose-900"
                        >
                          {s.numero === 1 && (
                            <>
                              <strong>{el.titre}</strong> — {el.acteurs_en_conflit} ({el.projet_nom})
                            </>
                          )}
                          {s.numero === 2 && (
                            <>
                              <strong>{el.titre}</strong> — Aucun responsable ({el.projet_nom})
                            </>
                          )}
                          {s.numero === 3 && (
                            <>
                              <strong>{el.decision_objet}</strong> ({el.emetteur_nom} →{' '}
                              {el.destinataire_nom}) · Tâche en retard :{' '}
                              <strong>{el.tache_titre}</strong>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {s.etat === 'conflit_actif' ? (
                    <Link to={scenarioActionRoute(s.numero)}>
                      <Button size="sm">
                        Résoudre le conflit
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  ) : (
                    isCoordinator && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRecreate(s.numero)}
                        disabled={busy}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Rejouer ce scénario
                      </Button>
                    )
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
