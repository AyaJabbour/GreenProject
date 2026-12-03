import React, { useEffect, useState } from 'react'
import { Edit2, Eye, Mail, Plus, Building2, ShieldAlert, ClipboardList } from 'lucide-react'
import api from '@/api/client'
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Select,
} from '@/components/ui/primitives'
import { useAuth } from '@/context/AuthContext'
import { ROLE_LABELS, extractErrorMessage, formatDate } from '@/lib/utils'
import { Acteur, Blocage, RoleType, Tache } from '@/types'

const RACI_ROWS = [
  {
    step: 'Valider le budget du programme',
    financeur: 'A',
    commune: 'I',
    entreprise: 'I',
    distributeur: 'I',
    coordinateur: 'R',
  },
  {
    step: "Délivrer l'autorisation de travaux",
    financeur: 'I',
    commune: 'A/R',
    entreprise: 'C',
    distributeur: 'I',
    coordinateur: 'I',
  },
  {
    step: 'Fournir le dossier technique',
    financeur: 'I',
    commune: 'C',
    entreprise: 'A/R',
    distributeur: 'C',
    coordinateur: 'I',
  },
  {
    step: "Réaliser l'installation",
    financeur: 'I',
    commune: 'I',
    entreprise: 'A/R',
    distributeur: 'C',
    coordinateur: 'I',
  },
  {
    step: 'Raccorder au réseau',
    financeur: 'I',
    commune: 'I',
    entreprise: 'C',
    distributeur: 'A/R',
    coordinateur: 'I',
  },
  {
    step: 'Suivre les échéances et les blocages',
    financeur: 'I',
    commune: 'I',
    entreprise: 'I',
    distributeur: 'I',
    coordinateur: 'A/R',
  },
  {
    step: 'Réceptionner et payer',
    financeur: 'A/R',
    commune: 'I',
    entreprise: 'C',
    distributeur: 'I',
    coordinateur: 'C',
  },
]

export default function ActorsPage() {
  const { user } = useAuth()
  const canManage = user?.role === 'coordinateur' || user?.role === 'financeur'

  const [acteurs, setActeurs] = useState<Acteur[]>([])
  const [typeFilter, setTypeFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'list' | 'raci'>('list')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Acteur | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    nom: '',
    type: 'commune' as RoleType,
    organisation: '',
    contact: '',
    role_programme: '',
    attente_principale: '',
    pouvoir_decision: 'Moyen',
  })

  const [detailModal, setDetailModal] = useState<{
    acteur: Acteur
    taches: Tache[]
    blocages: Blocage[]
  } | null>(null)

  const fetchActeurs = async () => {
    setLoading(true)
    try {
      const { data } = await api.get<Acteur[]>('/api/acteurs', {
        params: { type_acteur: typeFilter || undefined },
      })
      setActeurs(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchActeurs()
  }, [typeFilter])

  const openCreate = () => {
    setEditing(null)
    setError(null)
    setForm({
      nom: '',
      type: 'commune',
      organisation: '',
      contact: '',
      role_programme: '',
      attente_principale: '',
      pouvoir_decision: 'Moyen',
    })
    setModalOpen(true)
  }

  const openEdit = (a: Acteur) => {
    setEditing(a)
    setError(null)
    setForm({
      nom: a.nom,
      type: a.type,
      organisation: a.organisation,
      contact: a.contact,
      role_programme: a.role_programme || '',
      attente_principale: a.attente_principale || '',
      pouvoir_decision: a.pouvoir_decision || 'Moyen',
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      if (editing) {
        await api.put(`/api/acteurs/${editing.id}`, form)
      } else {
        await api.post('/api/acteurs', form)
      }
      setModalOpen(false)
      fetchActeurs()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  const openDetail = async (id: number) => {
    const { data } = await api.get(`/api/acteurs/${id}`)
    setDetailModal(data)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Parties prenantes & Matrice RACI"
        description="Les 5 catégories d'acteurs du programme bas-carbone, leurs tâches attribuées et blocages attendus."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex shrink-0 rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                onClick={() => setTab('list')}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${
                  tab === 'list' ? 'bg-emerald-700 text-white' : 'text-slate-600'
                }`}
              >
                Acteurs ({acteurs.length})
              </button>
              <button
                onClick={() => setTab('raci')}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${
                  tab === 'raci' ? 'bg-emerald-700 text-white' : 'text-slate-600'
                }`}
              >
                Matrice RACI
              </button>
            </div>
            {canManage && (
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Ajouter un acteur
              </Button>
            )}
          </div>
        }
      />

      {tab === 'raci' ? (
        <Card className="overflow-hidden p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Matrice RACI du programme (Section 7 du cahier des charges)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              <strong>R</strong> = Réalise · <strong>A</strong> = Approuve (un seul par ligne) ·{' '}
              <strong>C</strong> = Consulté · <strong>I</strong> = Informé
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tâche / Décision</th>
                  <th className="px-4 py-3 text-center">Direction régionale</th>
                  <th className="px-4 py-3 text-center">Commune</th>
                  <th className="px-4 py-3 text-center">Entreprise</th>
                  <th className="px-4 py-3 text-center">Distributeur</th>
                  <th className="px-4 py-3 text-center">Coordinateur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RACI_ROWS.map((row) => (
                  <tr key={row.step} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{row.step}</td>
                    {[row.financeur, row.commune, row.entreprise, row.distributeur, row.coordinateur].map(
                      (val, idx) => (
                        <td key={idx} className="px-4 py-3 text-center">
                          <Badge
                            variant={
                              val.includes('A')
                                ? 'emerald'
                                : val === 'R'
                                ? 'blue'
                                : val === 'C'
                                ? 'amber'
                                : 'slate'
                            }
                          >
                            {val}
                          </Badge>
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <>
          <Card className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-slate-500">Filtrer par type :</span>
              <Select
                className="w-64"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="">Tous les types d’acteurs</option>
                {(Object.keys(ROLE_LABELS) as RoleType[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </div>
          </Card>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-48 animate-pulse rounded-xl bg-slate-200" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {acteurs.map((a) => (
                <Card key={a.id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="emerald">{ROLE_LABELS[a.type]}</Badge>
                      <span className="text-[11px] font-medium text-slate-400">#{a.id}</span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-slate-900">{a.nom}</h3>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      <span>{a.organisation}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      <span>{a.contact}</span>
                    </div>
                    {a.role_programme && (
                      <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                        {a.role_programme}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2 text-xs">
                      <Badge variant="blue">{a.nb_taches} tâche(s)</Badge>
                      {a.nb_blocages_attendus > 0 && (
                        <Badge variant="rose">{a.nb_blocages_attendus} blocage(s)</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openDetail(a.id)}>
                        <Eye className="h-3.5 w-3.5" />
                        Détails
                      </Button>
                      {canManage && (
                        <button
                          onClick={() => openEdit(a)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                          title="Modifier"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Modal Create / Edit Acteur */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier un acteur' : 'Ajouter une partie prenante'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Nom *</label>
              <Input
                required
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Type *</label>
              <Select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as RoleType })}
              >
                {(Object.keys(ROLE_LABELS) as RoleType[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Organisation *</label>
            <Input
              required
              value={form.organisation}
              onChange={(e) => setForm({ ...form, organisation: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Contact *</label>
            <Input
              required
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              placeholder="email ou téléphone"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Rôle dans le programme
            </label>
            <Input
              value={form.role_programme}
              onChange={(e) => setForm({ ...form, role_programme: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit">{editing ? 'Enregistrer' : 'Ajouter'}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Détails Acteur */}
      <Modal
        open={!!detailModal}
        onClose={() => setDetailModal(null)}
        title={detailModal ? `${detailModal.acteur.nom} — ${detailModal.acteur.organisation}` : ''}
        subtitle={detailModal ? ROLE_LABELS[detailModal.acteur.type] : ''}
        maxWidth="max-w-2xl"
      >
        {detailModal && (
          <div className="space-y-5">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                <ClipboardList className="h-4 w-4 text-emerald-700" />
                Tâches attribuées ({detailModal.taches.length})
              </div>
              {detailModal.taches.length === 0 ? (
                <p className="text-xs text-slate-500">Aucune tâche attribuée.</p>
              ) : (
                <div className="space-y-2">
                  {detailModal.taches.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{t.titre}</div>
                        <div className="text-slate-500">
                          {t.projet_nom} · Échéance {formatDate(t.echeance)}
                        </div>
                      </div>
                      <Badge variant={t.statut === 'Terminée' ? 'emerald' : t.est_en_retard ? 'rose' : 'blue'}>
                        {t.statut}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                Blocages le concernant ({detailModal.blocages.length})
              </div>
              {detailModal.blocages.length === 0 ? (
                <p className="text-xs text-slate-500">Aucun blocage en attente de cet acteur.</p>
              ) : (
                <div className="space-y-2">
                  {detailModal.blocages.map((b) => (
                    <div key={b.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{b.tache_titre}</span>
                        <Badge variant={b.statut === 'Ouvert' ? 'rose' : 'emerald'}>{b.statut}</Badge>
                      </div>
                      <p className="mt-1 text-slate-600">{b.description}</p>
                      <div className="mt-1 text-slate-500">Action attendue : {b.action_attendue}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
