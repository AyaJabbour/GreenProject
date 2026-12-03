import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Edit2,
  Eye,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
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
import { Acteur, Projet, ProjectStatus } from '@/types'

const STATUS_OPTIONS: ProjectStatus[] = [
  'Planifié',
  'En cours',
  'En attente',
  'Terminé',
  'Bloqué',
]

export default function ProjectsPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const isCoordinator = user?.role === 'coordinateur'

  const [items, setItems] = useState<Projet[]>([])
  const [acteurs, setActeurs] = useState<Acteur[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(6)
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards')
  const [q, setQ] = useState(searchParams.get('q') || '')
  const [statut, setStatut] = useState('')
  const [sortBy, setSortBy] = useState('date_debut')
  const [sortDir, setSortDir] = useState('desc')
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Projet | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    nom: '',
    ecole: '',
    commune_nom: '',
    description: '',
    date_debut: '',
    date_fin: '',
    statut: 'Planifié' as ProjectStatus,
    budget_estime: '',
    acteur_ids: [] as number[],
  })

  const fetchProjects = async () => {
    setLoading(true)
    try {
      const { data } = await api.get<{
        items: Projet[]
        total: number
        page: number
        page_size: number
      }>('/api/projets', {
        params: {
          q: q || undefined,
          statut: statut || undefined,
          sort_by: sortBy,
          sort_dir: sortDir,
          page,
          page_size: pageSize,
        },
      })
      setItems(data.items)
      setTotal(data.total)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api.get<Acteur[]>('/api/acteurs').then((r) => setActeurs(r.data))
  }, [])

  useEffect(() => {
    fetchProjects()
  }, [q, statut, sortBy, sortDir, page])

  const openCreate = () => {
    setEditing(null)
    setError(null)
    const today = new Date().toISOString().slice(0, 10)
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
    setForm({
      nom: '',
      ecole: '',
      commune_nom: '',
      description: '',
      date_debut: today,
      date_fin: nextMonth,
      statut: 'Planifié',
      budget_estime: '',
      acteur_ids: acteurs.map((a) => a.id),
    })
    setModalOpen(true)
  }

  const openEdit = (p: Projet) => {
    setEditing(p)
    setError(null)
    setForm({
      nom: p.nom,
      ecole: p.ecole || '',
      commune_nom: p.commune_nom || '',
      description: p.description || '',
      date_debut: p.date_debut,
      date_fin: p.date_fin,
      statut: p.statut,
      budget_estime: p.budget_estime ? String(p.budget_estime) : '',
      acteur_ids: p.acteurs.map((a) => a.id),
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const payload = {
      nom: form.nom,
      ecole: form.ecole || null,
      commune_nom: form.commune_nom || null,
      description: form.description || null,
      date_debut: form.date_debut,
      date_fin: form.date_fin,
      statut: form.statut,
      budget_estime: form.budget_estime ? Number(form.budget_estime) : null,
      acteur_ids: form.acteur_ids,
    }
    try {
      if (editing) {
        await api.put(`/api/projets/${editing.id}`, payload)
      } else {
        await api.post('/api/projets', payload)
      }
      setModalOpen(false)
      fetchProjects()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  const handleDelete = async (p: Projet) => {
    if (!window.confirm(`Supprimer le projet « ${p.nom} » et ses tâches associées ?`)) return
    await api.delete(`/api/projets/${p.id}`)
    fetchProjects()
  }

  const toggleActor = (id: number) => {
    setForm((prev) => ({
      ...prev,
      acteur_ids: prev.acteur_ids.includes(id)
        ? prev.acteur_ids.filter((x) => x !== id)
        : [...prev.acteur_ids, id],
    }))
  }

  const statusBadge = (s: ProjectStatus) => {
    if (s === 'Terminé') return <Badge variant="emerald">{s}</Badge>
    if (s === 'Bloqué') return <Badge variant="rose">{s}</Badge>
    if (s === 'En attente') return <Badge variant="amber">{s}</Badge>
    if (s === 'En cours') return <Badge variant="blue">{s}</Badge>
    return <Badge variant="slate">{s}</Badge>
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestion des projets"
        description="Portefeuille des établissements du programme solaire Tanger–Tétouan–Al Hoceïma."
        actions={
          isCoordinator && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Nouveau projet
            </Button>
          )
        }
      />

      {/* Filtres & Vue */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={q}
                onChange={(e) => {
                  setPage(1)
                  setQ(e.target.value)
                }}
                placeholder="Rechercher par nom, école, commune..."
                className="pl-9"
              />
            </div>
            <Select
              value={statut}
              onChange={(e) => {
                setPage(1)
                setStatut(e.target.value)
              }}
            >
              <option value="">Tous les statuts</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Select
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [sb, sd] = e.target.value.split(':')
                setSortBy(sb)
                setSortDir(sd)
              }}
            >
              <option value="date_debut:desc">Plus récents</option>
              <option value="date_fin:asc">Échéance la plus proche</option>
              <option value="avancement:desc">Avancement décroissant</option>
              <option value="nom:asc">Nom (A → Z)</option>
            </Select>
          </div>

          <div className="flex items-center gap-1 self-end rounded-lg border border-slate-200 bg-slate-50 p-1 lg:self-auto">
            <button
              onClick={() => setViewMode('cards')}
              className={`rounded-md p-1.5 ${
                viewMode === 'cards' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'
              }`}
              title="Vue cartes"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`rounded-md p-1.5 ${
                viewMode === 'table' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'
              }`}
              title="Vue tableau"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-52 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          Aucun projet ne correspond à ces critères.
        </Card>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between p-5 hover:shadow-card-hover">
              <div>
                <div className="flex items-start justify-between gap-2">
                  {statusBadge(p.statut)}
                  {p.nb_blocages_ouverts > 0 && (
                    <Badge variant="rose">{p.nb_blocages_ouverts} blocage(s)</Badge>
                  )}
                </div>
                <h3 className="mt-3 text-base font-semibold text-slate-900">{p.nom}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{p.description}</p>

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Avancement ({p.nb_taches_terminees}/{p.nb_taches} tâches)
                    </span>
                    <span className="font-semibold text-emerald-700">{p.avancement_pct} %</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${p.avancement_pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1">
                  {p.acteurs.slice(0, 4).map((a) => (
                    <span
                      key={a.id}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                    >
                      {a.type}
                    </span>
                  ))}
                  {p.acteurs.length > 4 && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      +{p.acteurs.length - 4}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[11px] text-slate-500">
                  {formatDate(p.date_debut)} → {formatDate(p.date_fin)}
                </span>
                <div className="flex items-center gap-1">
                  <Link to={`/projects/${p.id}`}>
                    <Button variant="ghost" size="sm" title="Consulter">
                      <Eye className="h-3.5 w-3.5" />
                      Détails
                    </Button>
                  </Link>
                  {isCoordinator && (
                    <>
                      <button
                        onClick={() => openEdit(p)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                        title="Modifier"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Projet / École</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Période</th>
                  <th className="px-4 py-3">Avancement</th>
                  <th className="px-4 py-3">Blocages</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{p.nom}</div>
                      <div className="text-xs text-slate-500">{p.commune_nom || p.ecole}</div>
                    </td>
                    <td className="px-4 py-3">{statusBadge(p.statut)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDate(p.date_debut)} → {formatDate(p.date_fin)}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-emerald-700">
                      {p.avancement_pct} % ({p.nb_taches_terminees}/{p.nb_taches})
                    </td>
                    <td className="px-4 py-3">
                      {p.nb_blocages_ouverts > 0 ? (
                        <Badge variant="rose">{p.nb_blocages_ouverts} ouvert(s)</Badge>
                      ) : (
                        <Badge variant="emerald">Aucun</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link to={`/projects/${p.id}`}>
                          <Button variant="ghost" size="sm">
                            Détails
                          </Button>
                        </Link>
                        {isCoordinator && (
                          <>
                            <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(p)}>
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Page {page} sur {totalPages} ({total} projet(s))
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant
            </Button>
          </div>
        </div>
      )}

      {/* Modal Create / Edit */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier le projet' : 'Créer un nouveau projet'}
        subtitle="Rattaché au programme Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Nom du projet *</label>
            <Input
              required
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              placeholder="Ex : Solaire École Al Amal – Larache"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Établissement</label>
              <Input
                value={form.ecole}
                onChange={(e) => setForm({ ...form, ecole: e.target.value })}
                placeholder="École / Lycée..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Commune</label>
              <Input
                value={form.commune_nom}
                onChange={(e) => setForm({ ...form, commune_nom: e.target.value })}
                placeholder="Tanger, Tétouan..."
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <Textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date début *</label>
              <Input
                type="date"
                required
                value={form.date_debut}
                onChange={(e) => setForm({ ...form, date_debut: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date fin *</label>
              <Input
                type="date"
                required
                value={form.date_fin}
                onChange={(e) => setForm({ ...form, date_fin: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Statut</label>
              <Select
                value={form.statut}
                onChange={(e) => setForm({ ...form, statut: e.target.value as ProjectStatus })}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Acteurs impliqués
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {acteurs.map((a) => (
                <label
                  key={a.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={form.acteur_ids.includes(a.id)}
                    onChange={() => toggleActor(a.id)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                  />
                  <span className="truncate font-medium text-slate-800">{a.nom}</span>
                  <span className="ml-auto text-[10px] text-slate-400">{a.type}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit">{editing ? 'Enregistrer' : 'Créer le projet'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
