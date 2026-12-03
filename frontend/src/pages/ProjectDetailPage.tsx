import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, CheckCircle2, FileCheck2, ShieldAlert, Users } from 'lucide-react'
import api from '@/api/client'
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives'
import { formatDate, formatDateTime } from '@/lib/utils'
import { Blocage, Decision, Projet, Tache } from '@/types'

export default function ProjectDetailPage() {
  const { id } = useParams()
  const [detail, setDetail] = useState<{
    projet: Projet
    taches: Tache[]
    blocages: Blocage[]
    decisions: Decision[]
  } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get(`/api/projets/${id}`)
      .then((res) => setDetail(res.data))
      .finally(() => setLoading(false))
  }, [id])

  if (loading || !detail) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-200" />
  }

  const { projet, taches, blocages, decisions } = detail

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/projects" className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour aux projets
        </Link>
      </div>

      <PageHeader
        title={projet.nom}
        description={projet.description || projet.programme}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={projet.statut === 'Terminé' ? 'emerald' : projet.statut === 'Bloqué' ? 'rose' : 'blue'}>
              {projet.statut}
            </Badge>
            <Badge variant="emerald">{projet.avancement_pct} % avancement</Badge>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Calendar className="h-4 w-4 text-emerald-700" />
            Calendrier du projet
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-900">
            {formatDate(projet.date_debut)} → {formatDate(projet.date_fin)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Commune : {projet.commune_nom || '—'} · École : {projet.ecole || '—'}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            Progression des tâches
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-900">
            {projet.nb_taches_terminees} terminée(s) sur {projet.nb_taches}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600"
              style={{ width: `${projet.avancement_pct}%` }}
            />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Users className="h-4 w-4 text-emerald-700" />
            Acteurs associés ({projet.acteurs.length})
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {projet.acteurs.map((a) => (
              <Badge key={a.id} variant="slate">
                {a.nom} ({a.type})
              </Badge>
            ))}
          </div>
        </Card>
      </div>

      {/* Tâches du projet */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Tâches du projet ({taches.length})</h2>
          <Link to="/tasks">
            <Button variant="outline" size="sm">
              Gérer les tâches
            </Button>
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {taches.map((t) => (
            <div key={t.id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-slate-900">{t.titre}</span>
                  {t.est_jalon && <Badge variant="emerald">Jalon</Badge>}
                  {t.est_ambigue && <Badge variant="rose">Ambiguë</Badge>}
                  {t.sans_responsable && <Badge variant="rose">Sans responsable</Badge>}
                  {t.est_en_retard && <Badge variant="amber">En retard</Badge>}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  Responsable : {t.responsable_nom || 'Non attribué'} · Valideur :{' '}
                  {t.valideur_nom || '—'} · Échéance : {formatDate(t.echeance)}
                </div>
              </div>
              <Badge variant={t.statut === 'Terminée' ? 'emerald' : t.statut === 'En cours' ? 'blue' : 'slate'}>
                {t.statut}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Blocages du projet */}
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            <h2 className="text-sm font-semibold text-slate-900">Blocages ({blocages.length})</h2>
          </div>
          {blocages.length === 0 ? (
            <p className="text-xs text-slate-500">Aucun blocage enregistré sur ce projet.</p>
          ) : (
            <div className="space-y-3">
              {blocages.map((b) => (
                <div key={b.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">{b.tache_titre}</span>
                    <Badge variant={b.statut === 'Ouvert' ? 'rose' : 'emerald'}>
                      {b.statut} ({b.delai_jours} j)
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{b.description}</p>
                  <div className="mt-1 text-[11px] text-slate-500">
                    Acteur attendu : <strong>{b.acteur_attendu_nom}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Décisions du projet */}
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-emerald-700" />
            <h2 className="text-sm font-semibold text-slate-900">Décisions ({decisions.length})</h2>
          </div>
          {decisions.length === 0 ? (
            <p className="text-xs text-slate-500">Aucune décision enregistrée sur ce projet.</p>
          ) : (
            <div className="space-y-3">
              {decisions.map((d) => (
                <div key={d.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{d.objet}</span>
                    <Badge variant={d.statut_reception === 'Reçue' ? 'emerald' : 'amber'}>
                      {d.statut_reception}
                    </Badge>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {d.emetteur_nom} → {d.destinataire_nom} · Émise le {formatDateTime(d.date_emission)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
