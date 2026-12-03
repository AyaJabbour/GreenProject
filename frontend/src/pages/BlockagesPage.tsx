import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Clock, Edit2, Flame, Plus, Search, ShieldAlert } from 'lucide-react'
import api from '@/api/client'
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui/primitives'
import { extractErrorMessage, formatDateTime } from '@/lib/utils'
import { Acteur, Blocage, BlockagePriority, Tache } from '@/types'

export default function BlockagesPage() {
  const [searchParams] = useSearchParams()
  const [blocages, setBlocages] = useState<Blocage[]>([])
  const [taches, setTaches] = useState<Tache[]>([])
  const [acteurs, setActeurs] = useState<Acteur[]>([])
  const [loading, setLoading] = useState(true)

  const [statut, setStatut] = useState(searchParams.get('statut') || '')
  const [priorite, setPriorite] = useState('')
  const [acteurAttenduId, setActeurAttenduId] = useState('')
  const [q, setQ] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Blocage | null>(null)
  const [resolveTarget, setResolveTarget] = useState<Blocage | null>(null)
  const [resolveComment, setResolveComment] = useState('')
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    description: '',
    tache_id: '',
    acteur_attendu_id: '',
    action_attendue: '',
    priorite: 'Haute' as BlockagePriority,
  })

  const fetchBlocages = async () => {
    setLoading(true)
    try {
      const { data } = await api.get<Blocage[]>('/api/blocages', {
        params: {
          statut: statut || undefined,
          priorite: priorite || undefined,
          acteur_attendu_id: acteurAttenduId || undefined,
          q: q || undefined,
        },
      })
      setBlocages(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.all([api.get<Tache[]>('/api/taches'), api.get<Acteur[]>('/api/acteurs')]).then(
      ([tRes, aRes]) => {
        setTaches(tRes.data)
        setActeurs(aRes.data)
      }
    )
  }, [])

  useEffect(() => {
    fetchBlocages()
  }, [statut, priorite, acteurAttenduId, q])

  const openCreate = () => {
    setEditing(null)
    setError(null)
    setForm({
      description: '',
      tache_id: taches[0]?.id ? String(taches[0].id) : '',
      acteur_attendu_id: acteurs[0]?.id ? String(acteurs[0].id) : '',
      action_attendue: '',
      priorite: 'Haute',
    })
    setModalOpen(true)
  }

  const openEdit = (b: Blocage) => {
    setEditing(b)
    setError(null)
    setForm({
      description: b.description,
      tache_id: String(b.tache_id),
      acteur_attendu_id: String(b.acteur_attendu_id),
      action_attendue: b.action_attendue,
      priorite: b.priorite,
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      if (editing) {
        await api.put(`/api/blocages/${editing.id}`, {
          description: form.description,
          acteur_attendu_id: Number(form.acteur_attendu_id),
          action_attendue: form.action_attendue,
          priorite: form.priorite,
        })
      } else {
        await api.post('/api/blocages', {
          description: form.description,
          tache_id: Number(form.tache_id),
          acteur_attendu_id: Number(form.acteur_attendu_id),
          action_attendue: form.action_attendue,
          priorite: form.priorite,
        })
      }
      setModalOpen(false)
      fetchBlocages()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolveTarget) return
    setError(null)
    try {
      await api.post(`/api/blocages/${resolveTarget.id}/resoudre`, {
        commentaire_resolution: resolveComment || undefined,
      })
      setResolveTarget(null)
      setResolveComment('')
      fetchBlocages()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  const nbOuverts = blocages.filter((b) => b.statut === 'Ouvert').length
  const nbAnciens = blocages.filter((b) => b.est_ancien).length
  const nbUrgents = blocages.filter((b) => b.est_urgent).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestion des blocages"
        description="Cœur du dispositif : rendez chaque blocage visible, désignez l'acteur attendu et mesurez le délai de traitement."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Signaler un blocage
          </Button>
        }
      />

      {/* Indicateurs visuels */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Blocages ouverts</span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{nbOuverts}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Blocages anciens (≥ 5 jours)</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-700">{nbAnciens}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Blocages urgents</span>
            <Flame className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-1 text-2xl font-bold text-rose-700">{nbUrgents}</div>
        </Card>
      </div>

      {/* Filtres */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher..."
              className="pl-9"
            />
          </div>
          <Select value={statut} onChange={(e) => setStatut(e.target.value)}>
            <option value="">Tous les statuts</option>
            <option value="Ouvert">Ouvert</option>
            <option value="Résolu">Résolu</option>
          </Select>
          <Select value={priorite} onChange={(e) => setPriorite(e.target.value)}>
            <option value="">Toutes priorités</option>
            <option value="Urgente">Urgente</option>
            <option value="Haute">Haute</option>
            <option value="Normale">Normale</option>
          </Select>
          <Select value={acteurAttenduId} onChange={(e) => setActeurAttenduId(e.target.value)}>
            <option value="">Tous les acteurs attendus</option>
            {acteurs.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nom} ({a.type})
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Liste */}
      <div className="space-y-3">
        {loading ? (
          <div className="h-40 animate-pulse rounded-xl bg-slate-200" />
        ) : blocages.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-500">Aucun blocage trouvé.</Card>
        ) : (
          blocages.map((b) => (
            <Card
              key={b.id}
              className={`p-5 ${
                b.statut === 'Ouvert' && b.est_urgent
                  ? 'border-l-4 border-l-rose-600'
                  : b.statut === 'Ouvert'
                  ? 'border-l-4 border-l-amber-500'
                  : 'border-l-4 border-l-emerald-600'
              }`}
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={b.statut === 'Ouvert' ? 'rose' : 'emerald'}>
                      {b.statut}
                    </Badge>
                    <Badge
                      variant={
                        b.priorite === 'Urgente'
                          ? 'rose'
                          : b.priorite === 'Haute'
                          ? 'amber'
                          : 'slate'
                      }
                    >
                      Priorité {b.priorite}
                    </Badge>
                    {b.est_ancien && <Badge variant="amber">Ancien ({b.delai_jours} j)</Badge>}
                    {b.statut === 'Résolu' && (
                      <Badge variant="emerald">Résolu en {b.delai_jours} j</Badge>
                    )}
                    <span className="text-xs text-slate-500">{b.projet_nom}</span>
                  </div>

                  <h3 className="text-sm font-semibold text-slate-900">
                    Tâche : {b.tache_titre}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-700">{b.description}</p>
                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <strong>Action attendue :</strong> {b.action_attendue}
                  </div>
                  <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-slate-500">
                    <span>
                      Acteur attendu : <strong className="text-slate-800">{b.acteur_attendu_nom}</strong>
                    </span>
                    <span>Signalé par : {b.signale_par_nom || 'Coordinateur'}</span>
                    <span>Ouvert le : {formatDateTime(b.date_ouverture)}</span>
                    {b.date_resolution && (
                      <span>Résolu le : {formatDateTime(b.date_resolution)}</span>
                    )}
                  </div>
                  {b.commentaire_resolution && (
                    <div className="text-xs text-emerald-800">
                      Résolution : {b.commentaire_resolution}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {b.statut === 'Ouvert' && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => openEdit(b)}>
                        <Edit2 className="h-3.5 w-3.5" />
                        Modifier
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setError(null)
                          setResolveTarget(b)
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Résoudre
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Modal Signal / Edit Blocage */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier le blocage' : 'Signaler un blocage'}
        subtitle="Désignez explicitement l'acteur attendu et l'action requise."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          {!editing && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tâche concernée *
              </label>
              <Select
                required
                value={form.tache_id}
                onChange={(e) => setForm({ ...form, tache_id: e.target.value })}
              >
                {taches.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.titre} ({t.projet_nom})
                  </option>
                ))}
              </Select>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Acteur attendu *
              </label>
              <Select
                required
                value={form.acteur_attendu_id}
                onChange={(e) => setForm({ ...form, acteur_attendu_id: e.target.value })}
              >
                {acteurs.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nom} ({a.type})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Priorité</label>
              <Select
                value={form.priorite}
                onChange={(e) => setForm({ ...form, priorite: e.target.value as BlockagePriority })}
              >
                <option value="Normale">Normale</option>
                <option value="Haute">Haute</option>
                <option value="Urgente">Urgente</option>
              </Select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Description du blocage *
            </label>
            <Textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Action attendue *
            </label>
            <Textarea
              required
              rows={2}
              value={form.action_attendue}
              onChange={(e) => setForm({ ...form, action_attendue: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit">{editing ? 'Enregistrer' : 'Signaler le blocage'}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Résolution */}
      <Modal
        open={!!resolveTarget}
        onClose={() => setResolveTarget(null)}
        title="Clôturer le blocage"
        subtitle={resolveTarget?.tache_titre || undefined}
      >
        <form onSubmit={handleResolve} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          <p className="text-xs text-slate-600">
            La date de résolution sera enregistrée automatiquement et le délai de traitement sera
            pris en compte dans l’indicateur de performance n°2.
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Commentaire de résolution
            </label>
            <Textarea
              rows={3}
              value={resolveComment}
              onChange={(e) => setResolveComment(e.target.value)}
              placeholder="Décrivez comment le blocage a été levé..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setResolveTarget(null)}>
              Annuler
            </Button>
            <Button type="submit">Confirmer la résolution</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
