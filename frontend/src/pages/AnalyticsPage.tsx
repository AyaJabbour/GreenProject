import React, { useEffect, useState } from 'react'
import { BarChart3, CheckCircle2, Clock, Target, TrendingUp } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import api from '@/api/client'
import { Badge, Card, PageHeader } from '@/components/ui/primitives'
import { AnalyticsData } from '@/types'

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get<AnalyticsData>('/api/analytics')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading || !data) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-200" />
  }

  const { indicateurs, charts, decisions_summary } = data

  return (
    <div className="space-y-6">
      <PageHeader
        title="Indicateurs de performance (Section 14)"
        description="Calculés exclusivement à partir des données enregistrées dans PostgreSQL, sans valeurs statiques."
      />

      {/* 3 Indicateurs principaux */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Indicateur 1 */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <Target className="h-5 w-5" />
            </div>
            <Badge variant={indicateurs.proportion_taches_attribuees.atteint ? 'emerald' : 'rose'}>
              Cible : 100 %
            </Badge>
          </div>
          <h2 className="mt-3 text-sm font-semibold text-slate-900">
            1. Proportion de tâches attribuées à un responsable
          </h2>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {indicateurs.proportion_taches_attribuees.valeur !== null
              ? `${indicateurs.proportion_taches_attribuees.valeur} %`
              : 'Aucune donnée'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {indicateurs.proportion_taches_attribuees.num} tâche(s) attribuée(s) sur{' '}
            {indicateurs.proportion_taches_attribuees.den} au total.
          </p>
          <div className="mt-3 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
            Formule : (Tâches avec responsable / Total tâches) × 100. Mesure la clarté des
            responsabilités nominatives.
          </div>
        </Card>

        {/* Indicateur 2 */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-sky-50 p-2 text-sky-700">
              <Clock className="h-5 w-5" />
            </div>
            <Badge variant={indicateurs.delai_moyen_blocages.atteint ? 'emerald' : 'amber'}>
              Cible : ≤ 5 jours
            </Badge>
          </div>
          <h2 className="mt-3 text-sm font-semibold text-slate-900">
            2. Délai moyen de traitement des blocages
          </h2>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {indicateurs.delai_moyen_blocages.valeur !== null
              ? `${indicateurs.delai_moyen_blocages.valeur} j`
              : 'Aucun blocage résolu'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Basé sur {indicateurs.delai_moyen_blocages.nb_resolus} blocage(s) résolu(s) (
            {indicateurs.delai_moyen_blocages.nb_ouverts} encore ouvert(s)).
          </p>
          <div className="mt-3 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
            Formule : Moyenne de (date_résolution − date_ouverture) en jours. Mesure la réactivité
            face aux blocages.
          </div>
        </Card>

        {/* Indicateur 3 */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <Badge variant={indicateurs.respect_jalons.atteint ? 'emerald' : 'amber'}>
              Cible : ≥ 80 %
            </Badge>
          </div>
          <h2 className="mt-3 text-sm font-semibold text-slate-900">
            3. Respect des jalons
          </h2>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {indicateurs.respect_jalons.valeur !== null
              ? `${indicateurs.respect_jalons.valeur} %`
              : 'Aucun jalon échu'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {indicateurs.respect_jalons.num} jalon(s) respecté(s) sur{' '}
            {indicateurs.respect_jalons.den} échu(s) ({indicateurs.respect_jalons.total_jalons} au
            total).
          </p>
          <div className="mt-3 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
            Formule : (Jalons terminés à temps / Jalons échus) × 100. Mesure la maîtrise du
            calendrier.
          </div>
        </Card>
      </div>

      {/* Graphiques analytiques */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-700" />
            <h3 className="text-sm font-semibold text-slate-900">
              Délai de résolution par blocage clôturé (jours)
            </h3>
          </div>
          {charts.delais_par_blocage.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs text-slate-500">
              Aucun blocage résolu disponible pour le graphique.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.delais_par_blocage}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" j" />
                  <Tooltip formatter={(val: number) => `${val} jours`} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <ReferenceLine y={5} stroke="#e11d48" strokeDasharray="4 4" label="Seuil 5 j" />
                  <Bar
                    dataKey="delai_jours"
                    name="Délai réel (jours)"
                    fill="#059669"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-700" />
            <h3 className="text-sm font-semibold text-slate-900">
              Réponse à la question de soutenance (Section 16)
            </h3>
          </div>
          <div className="space-y-3 text-xs leading-relaxed text-slate-700">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
              <strong className="text-emerald-900">
                La plateforme réduit-elle réellement les ambiguïtés ou se contente-t-elle de les
                rendre visibles ?
              </strong>
              <p className="mt-1.5 text-emerald-950/90">
                Rendre un blocage visible ne le résout pas par lui-même. GreenProject réduit
                réellement les ambiguïtés lorsqu’elle impose un <strong>responsable unique</strong>{' '}
                (indicateur 1 vers 100 %), déclenche une <strong>alerte datée</strong> (centre
                d’alertes), désigne explicitement un <strong>acteur attendu</strong> sur chaque
                blocage (indicateur 2 ≤ 5 jours) et trace chaque{' '}
                <strong>accusé de réception</strong> de décision.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="text-lg font-bold text-slate-900">{decisions_summary.total}</div>
                <div className="text-[11px] text-slate-500">Décisions émises</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="text-lg font-bold text-emerald-700">{decisions_summary.recues}</div>
                <div className="text-[11px] text-slate-500">Accusées reçues</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="text-lg font-bold text-amber-700">
                  {decisions_summary.en_attente}
                </div>
                <div className="text-[11px] text-slate-500">En attente</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
