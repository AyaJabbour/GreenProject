import React, { useEffect, useState } from 'react'
import { History } from 'lucide-react'
import api from '@/api/client'
import { Badge, Card, PageHeader, Select } from '@/components/ui/primitives'
import { formatDateTime } from '@/lib/utils'
import { AuditLog } from '@/types'

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [entityType, setEntityType] = useState('')
  const [action, setAction] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api
      .get<AuditLog[]>('/api/audit', {
        params: {
          entity_type: entityType || undefined,
          action: action || undefined,
        },
      })
      .then((res) => setLogs(res.data))
      .finally(() => setLoading(false))
  }, [entityType, action])

  const actionColor = (act: string) => {
    if (act === 'DELETE') return 'rose'
    if (act === 'RESOLVE' || act === 'ACKNOWLEDGE' || act === 'ASSIGN') return 'emerald'
    if (act === 'CREATE' || act === 'SIGNUP') return 'blue'
    return 'slate'
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Historique & traçabilité"
        description="Journal d’audit complet : qui a modifié quoi et quand dans l’ensemble de la plateforme."
      />

      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <Select
            className="w-52"
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
          >
            <option value="">Toutes les entités</option>
            <option value="Projet">Projet</option>
            <option value="Tâche">Tâche</option>
            <option value="Blocage">Blocage</option>
            <option value="Décision">Décision</option>
            <option value="Acteur">Acteur</option>
            <option value="Utilisateur">Utilisateur</option>
          </Select>

          <Select className="w-52" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">Toutes les actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="ASSIGN">ASSIGN</option>
            <option value="RESOLVE">RESOLVE</option>
            <option value="ACKNOWLEDGE">ACKNOWLEDGE</option>
            <option value="DELETE">DELETE</option>
            <option value="LOGIN">LOGIN</option>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Date & heure</th>
                <th className="px-4 py-3">Utilisateur</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entité</th>
                <th className="px-4 py-3">Détails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-400">
                    Chargement du journal d’audit...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                    Aucune entrée d’audit.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-semibold text-slate-900">{log.user_name}</div>
                      <div className="text-[11px] text-slate-400">{log.user_role}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={actionColor(log.action)}>{log.action}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-medium text-slate-800">{log.entity_type}</span>
                      {log.entity_label && (
                        <div className="text-[11px] text-slate-500">{log.entity_label}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{log.details || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
