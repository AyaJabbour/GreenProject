import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Edit2,
  Flag,
  Gavel,
  Plus,
  Search,
  Trash2,
  UserX,
} from 'lucide-react'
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
import { useAuth } from '@/context/AuthContext'
import { extractErrorMessage, formatDate } from '@/lib/utils'
import { Acteur, Projet, Tache, TaskStatus } from '@/types'

const TASK_STATUSES: TaskStatus[] = ['À faire', 'En cours', 'Terminée']

export default function TasksPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const isCoordinator = user?.role === 'coordinateur'

  const [taches, setTaches] = useState<Tache[]>([])
  const [projets, setProjets] = useState<Projet[]>([])
  const [acteurs, setActeurs] = useState<Acteur[]>([])
  const [loading, setLoading] = useState(true)

  const [q, setQ] = useState('')
  const [projetId, setProjetId] = useState('')
  const [responsableId, setResponsableId] = useState('')
  const [statut, setStatut] = useState(searchParams.get('statut') || '')
  const [specialFilter, setSpecialFilter] = useState(searchParams.get('filter') || '')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Tache | null>(null)
  const [arbitreTask, setArbitreTask] = useState<Tache | null>(null)
  const [arbitreRespId, setArbitreRespId] = useState<string>('')
  const [arbitreNote, setArbitreNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    titre: '',
    description: '',
    projet_id: '',
    responsable_id: '',
    valideur_id: '',
    echeance: '',
    statut: 'À faire' as TaskStatus,
    est_jalon: false,
    est_ambigue: false,
    acteurs_en_conflit: '',
  })

  const fetchTaches = async () => {
    setLoading(true)
    try {
      const { data } = await api.get<Tache[]>('/api/taches', {
        params: {
          q: q || undefined,
          projet_id: projetId || undefined,
          responsable_id: responsableId || undefined,
          statut: statut || undefined,
          sans_responsable: specialFilter === 'unassigned' ? true : undefined,
          en_retard: specialFilter === 'overdue' ? true : undefined,
          est_ambigue: specialFilter === 'ambigue' ? true : undefined,
          est_jalon: specialFilter === 'jalon' ? true : undefined,
        },
      })
      setTaches(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.all([
      api.get<{ items: Projet[] }>('/api/projets', { params: { page_size: 100 } }),
      api.get<Acteur[]>('/api/acteurs'),
    ]).then(([pRes, aRes]) => {
      setProjets(pRes.data.items)
      setActeurs(aRes.data)
    })
  }, [])

  useEffect(() => {
    fetchTaches()
  }, [q, projetId, responsableId, statut, specialFilter])

  const openCreate = () => {
    setEditing(null)
    setError(null)
    setForm({
      titre: '',
      description: '',
      projet_id: projets[0]?.id ? String(projets[0].id) : '',
      responsable_id: '',
      valideur_id: '',
      echeance: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      statut: 'À faire',
      est_jalon: false,
      est_ambigue: false,
      acteurs_en_conflit: '',
    })
    setModalOpen(true)
  }

  const openEdit = (t: Tache) => {
    setEditing(t)
    setError(null)
    setForm({
      titre: t.titre,
      description: t.description || '',
      projet_id: String(t.projet_id),
      responsable_id: t.responsable_id ? String(t.responsable_id) : '',
      valideur_id: t.valideur_id ? String(t.valideur_id) : '',
      echeance: t.echeance,
      statut: t.statut,
      est_jalon: t.est_jalon,
      est_ambigue: t.est_ambigue,
      acteurs_en_conflit: t.acteurs_en_conflit || '',
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const payload = {
      titre: form.titre,
      description: form.description || null,
      projet_id: Number(form.projet_id),
      responsable_id: form.responsable_id ? Number(form.responsable_id) : null,
      valideur_id: form.valideur_id ? Number(form.valideur_id) : null,
      echeance: form.echeance,
      statut: form.statut,
      est_jalon: form.est_jalon,
      est_ambigue: form.est_ambigue,
      acteurs_en_conflit: form.acteurs_en_conflit || null,
    }
    try {
      if (editing) {
        await api.put(`/api/taches/${editing.id}`, payload)
      } else {
        await api.post('/api/taches', payload)
      }
      setModalOpen(false)
      fetchTaches()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  const handleQuickStatus = async (t: Tache, newStatus: TaskStatus) => {
    try {
      await api.put(`/api/taches/${t.id}`, { statut: newStatus })
      fetchTaches()
    } catch (err) {
      alert(extractErrorMessage(err))
    }
  }

  const handleArbitrate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!arbitreTask || !arbitreRespId) return
    await api.post(`/api/taches/${arbitreTask.id}/arbitrer`, {
      responsable_id: Number(arbitreRespId),
      note_arbitrage: arbitreNote || undefined,
    })
    setArbitreTask(null)
    setArbitreNote('')
    fetchTaches()
  }

  const handleDelete = async (t: Tache) => {
    if (!window.confirm(`Supprimer la tâche « ${t.titre} » ?`)) return
    await api.delete(`/api/taches/${t.id}`)
    fetchTaches()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestion des tâches & jalons"
        description="Responsable unique, valideur, détection automatique des retards, des tâches sans responsable et des ambiguïtés."
        actions={
          isCoordinator && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Nouvelle tâche
            </Button>
          )
        }
      />

      {/* Filtres */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher..."
              className="pl-9"
            />
          </div>
          <Select value={projetId} onChange={(e) => setProjetId(e.target.value)}>
            <option value="">Tous les projets</option>
            {projets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </Select>
          <Select value={responsableId} onChange={(e) => setResponsableId(e.target.value)}>
            <option value="">Tous responsables</option>
            {acteurs.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nom} ({a.type})
              </option>
            ))}
          </Select>
          <Select value={statut} onChange={(e) => setStatut(e.target.value)}>
            <option value="">Tous les statuts</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select value={specialFilter} onChange={(e) => setSpecialFilter(e.target.value)}>
            <option value="">Tous les indicateurs</option>
            <option value="unassigned">Sans responsable</option>
            <option value="overdue">En retard</option>
            <option value="ambigue">Ambiguës (Conflit 1)</option>
            <option value="jalon">Jalons uniquement</option>
          </Select>
        </div>
      </Card>

      {/* Liste */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Tâche / Projet</th>
                <th className="px-4 py-3">Responsable</th>
                <th className="px-4 py-3">Valideur</th>
                <th className="px-4 py-3">Échéance</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                    Chargement des tâches...
                  </td>
                </tr>
              ) : taches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    Aucune tâche trouvée avec ces filtres.
                  </td>
                </tr>
              ) : (
                taches.map((t) => (
                  <tr
                    key={t.id}
                    className={
                      t.est_ambigue || t.sans_responsable
                        ? 'bg-rose-50/40 hover:bg-rose-50/70'
                        : 'hover:bg-slate-50/80'
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-slate-900">{t.titre}</span>
                        {t.est_jalon && (
                          <Badge variant="emerald">
                            <Flag className="h-3 w-3" /> Jalon
                          </Badge>
                        )}
                        {t.est_ambigue && (
                          <Badge variant="rose">
                            <AlertTriangle className="h-3 w-3" /> Ambiguë
                          </Badge>
                        )}
                        {t.nb_blocages_ouverts > 0 && (
                          <Badge variant="amber">{t.nb_blocages_ouverts} blocage(s)</Badge>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">{t.projet_nom}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {t.sans_responsable ? (
                        <Badge variant="rose">
                          <UserX className="h-3 w-3" /> Aucun responsable
                        </Badge>
                      ) : (
                        <span className="font-medium text-slate-800">{t.responsable_nom}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{t.valideur_nom || '—'}</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className={t.est_en_retard ? 'font-semibold text-rose-700' : 'text-slate-700'}>
                          {formatDate(t.echeance)}
                        </span>
                        {t.est_en_retard && <Badge variant="rose">Retard</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Select
                        className="h-8 w-32 text-xs"
                        value={t.statut}
                        onChange={(e) => handleQuickStatus(t, e.target.value as TaskStatus)}
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {isCoordinator && t.est_ambigue && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setArbitreTask(t)
                              setArbitreRespId(t.responsable_id ? String(t.responsable_id) : '')
                            }}
                          >
                            <Gavel className="h-3.5 w-3.5" />
                            Arbitrer
                          </Button>
                        )}
                        {isCoordinator && (
                          <>
                            <button
                              onClick={() => openEdit(t)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                              title="Modifier / Affecter"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(t)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                              title="Supprimer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Create / Edit Task */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier la tâche' : 'Créer une tâche'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Titre *</label>
            <Input
              required
              value={form.titre}
              onChange={(e) => setForm({ ...form, titre: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Projet *</label>
            <Select
              required
              value={form.projet_id}
              onChange={(e) => setForm({ ...form, projet_id: e.target.value })}
            >
              <option value="">Sélectionner un projet</option>
              {projets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nom}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Responsable unique
              </label>
              <Select
                value={form.responsable_id}
                onChange={(e) => setForm({ ...form, responsable_id: e.target.value })}
              >
                <option value="">— Aucun responsable —</option>
                {acteurs.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nom} ({a.type})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Valideur</label>
              <Select
                value={form.valideur_id}
                onChange={(e) => setForm({ ...form, valideur_id: e.target.value })}
              >
                <option value="">— Aucun valideur —</option>
                {acteurs.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nom} ({a.type})
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Échéance *</label>
              <Input
                type="date"
                required
                value={form.echeance}
                onChange={(e) => setForm({ ...form, echeance: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Statut</label>
              <Select
                value={form.statut}
                onChange={(e) => setForm({ ...form, statut: e.target.value as TaskStatus })}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={form.est_jalon}
                onChange={(e) => setForm({ ...form, est_jalon: e.target.checked })}
              />
              Tâche jalon (indicateur respect des jalons)
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={form.est_ambigue}
                onChange={(e) => setForm({ ...form, est_ambigue: e.target.checked })}
              />
              Marquer comme ambiguë (Scénario 1)
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit">{editing ? 'Enregistrer' : 'Créer la tâche'}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Arbitrage Scénario 1 */}
      <Modal
        open={!!arbitreTask}
        onClose={() => setArbitreTask(null)}
        title="Arbitrer une tâche ambiguë (Scénario 1)"
        subtitle={arbitreTask?.titre}
      >
        <form onSubmit={handleArbitrate} className="space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Conflit signalé : <strong>{arbitreTask?.acteurs_en_conflit || 'Attente mutuelle'}</strong>.
            Désignez un responsable unique pour lever l’ambiguïté et clôturer le blocage associé.
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Responsable unique désigné *
            </label>
            <Select
              required
              value={arbitreRespId}
              onChange={(e) => setArbitreRespId(e.target.value)}
            >
              <option value="">Choisir l’acteur responsable</option>
              {acteurs.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nom} — {a.organisation}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Note d’arbitrage</label>
            <Textarea
              rows={2}
              value={arbitreNote}
              onChange={(e) => setArbitreNote(e.target.value)}
              placeholder="Ex : L'entreprise transmet le dossier complémentaire sous 48h."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setArbitreTask(null)}>
              Annuler
            </Button>
            <Button type="submit">Confirmer le responsable unique</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
