import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, FileCheck2, Plus, Send } from 'lucide-react'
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
import { Acteur, Decision, Projet, Tache } from '@/types'

export default function DecisionsPage() {
  const [searchParams] = useSearchParams()
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [projets, setProjets] = useState<Projet[]>([])
  const [taches, setTaches] = useState<Tache[]>([])
  const [acteurs, setActeurs] = useState<Acteur[]>([])
  const [statut, setStatut] = useState(searchParams.get('statut') || '')
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    objet: '',
    contenu: '',
    projet_id: '',
    tache_id: '',
    emetteur_id: '',
    destinataire_id: '',
  })

  const fetchDecisions = async () => {
    setLoading(true)
    try {
      const { data } = await api.get<Decision[]>('/api/decisions', {
        params: { statut_reception: statut || undefined },
      })
      setDecisions(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.all([
      api.get<{ items: Projet[] }>('/api/projets', { params: { page_size: 100 } }),
      api.get<Tache[]>('/api/taches'),
      api.get<Acteur[]>('/api/acteurs'),
    ]).then(([pRes, tRes, aRes]) => {
      setProjets(pRes.data.items)
      setTaches(tRes.data)
      setActeurs(aRes.data)
    })
  }, [])

  useEffect(() => {
    fetchDecisions()
  }, [statut])

  const openCreate = () => {
    setError(null)
    setForm({
      objet: '',
      contenu: '',
      projet_id: projets[0]?.id ? String(projets[0].id) : '',
      tache_id: '',
      emetteur_id: acteurs[0]?.id ? String(acteurs[0].id) : '',
      destinataire_id: acteurs[1]?.id ? String(acteurs[1].id) : '',
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await api.post('/api/decisions', {
        objet: form.objet,
        contenu: form.contenu || null,
        projet_id: Number(form.projet_id),
        tache_id: form.tache_id ? Number(form.tache_id) : null,
        emetteur_id: Number(form.emetteur_id),
        destinataire_id: Number(form.destinataire_id),
      })
      setModalOpen(false)
      fetchDecisions()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  const handleAck = async (d: Decision) => {
    try {
      await api.post(`/api/decisions/${d.id}/accuser-reception`)
      fetchDecisions()
    } catch (err) {
      alert(extractErrorMessage(err))
    }
  }

  const nbEnAttente = decisions.filter((d) => d.statut_reception === 'En attente').length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suivi des décisions entre acteurs"
        description="Enregistrez chaque décision émise et assurez son accusé de réception par le destinataire."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Enregistrer une décision
          </Button>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <Select className="w-56" value={statut} onChange={(e) => setStatut(e.target.value)}>
            <option value="">Toutes les décisions</option>
            <option value="En attente">En attente de réception</option>
            <option value="Reçue">Reçues (accusées)</option>
          </Select>
          {nbEnAttente > 0 && (
            <Badge variant="amber">{nbEnAttente} décision(s) non réceptionnée(s)</Badge>
          )}
        </div>
      </Card>

      <div className="space-y-3">
        {loading ? (
          <div className="h-40 animate-pulse rounded-xl bg-slate-200" />
        ) : decisions.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-500">Aucune décision trouvée.</Card>
        ) : (
          decisions.map((d) => (
            <Card key={d.id} className="p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={d.statut_reception === 'Reçue' ? 'emerald' : 'amber'}>
                      {d.statut_reception}
                    </Badge>
                    <span className="text-xs font-medium text-slate-500">{d.projet_nom}</span>
                    {d.statut_reception === 'En attente' && (
                      <Badge variant="rose">En attente depuis {d.delai_attente_jours} j</Badge>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{d.objet}</h3>
                  {d.contenu && <p className="text-xs text-slate-600">{d.contenu}</p>}
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Send className="h-3 w-3 text-emerald-700" />
                      Émetteur : <strong className="text-slate-800">{d.emetteur_nom}</strong>
                    </span>
                    <span>→</span>
                    <span>
                      Destinataire : <strong className="text-slate-800">{d.destinataire_nom}</strong>
                    </span>
                    <span>· Émise le {formatDateTime(d.date_emission)}</span>
                    {d.date_reception && (
                      <span>· Reçue le {formatDateTime(d.date_reception)}</span>
                    )}
                  </div>
                </div>

                {d.statut_reception === 'En attente' && (
                  <Button size="sm" className="shrink-0 whitespace-nowrap" onClick={() => handleAck(d)}>
                    <Check className="h-3.5 w-3.5" />
                    Accuser réception
                  </Button>
                )}
                {d.statut_reception === 'Reçue' && (
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <FileCheck2 className="h-4 w-4" />
                    Réception confirmée
                  </div>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Enregistrer une nouvelle décision"
        subtitle="Une décision non réceptionnée génère automatiquement une alerte."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Objet de la décision *
            </label>
            <Input
              required
              value={form.objet}
              onChange={(e) => setForm({ ...form, objet: e.target.value })}
              placeholder="Ex : Autorisation de travaux validée..."
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Projet *</label>
              <Select
                required
                value={form.projet_id}
                onChange={(e) => setForm({ ...form, projet_id: e.target.value })}
              >
                {projets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nom}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tâche liée (optionnel)
              </label>
              <Select
                value={form.tache_id}
                onChange={(e) => setForm({ ...form, tache_id: e.target.value })}
              >
                <option value="">Aucune</option>
                {taches.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.titre}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Émetteur *</label>
              <Select
                required
                value={form.emetteur_id}
                onChange={(e) => setForm({ ...form, emetteur_id: e.target.value })}
              >
                {acteurs.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nom} ({a.type})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Destinataire *
              </label>
              <Select
                required
                value={form.destinataire_id}
                onChange={(e) => setForm({ ...form, destinataire_id: e.target.value })}
              >
                {acteurs.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nom} ({a.type})
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Détails</label>
            <Textarea
              rows={3}
              value={form.contenu}
              onChange={(e) => setForm({ ...form, contenu: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit">Émettre la décision</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
