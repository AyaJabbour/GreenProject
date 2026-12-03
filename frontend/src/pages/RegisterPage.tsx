import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Sun, UserPlus } from 'lucide-react'
import { Button, Card, Input, Select } from '@/components/ui/primitives'
import { useAuth } from '@/context/AuthContext'
import { ROLE_LABELS, extractErrorMessage } from '@/lib/utils'
import { RoleType } from '@/types'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<RoleType>('commune')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await register({ full_name: fullName, email, password, role })
      navigate('/')
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossible de créer le compte.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <Sun className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-slate-900">GreenProject</div>
              <div className="text-xs text-slate-500">Création de compte acteur</div>
            </div>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Connexion
          </Link>
        </div>

        <Card className="p-6">
          <h1 className="text-xl font-bold text-slate-900">Créer un compte</h1>
          <p className="mt-1 text-xs text-slate-500">
            Sélectionnez votre catégorie d’acteur dans le programme bas-carbone.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Nom complet</label>
              <Input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex : Amina Benali"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Adresse e-mail
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="amina.benali@organisation.sim"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Rôle dans le programme
              </label>
              <Select value={role} onChange={(e) => setRole(e.target.value as RoleType)}>
                {(Object.keys(ROLE_LABELS) as RoleType[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Mot de passe (min. 6 caractères)
              </label>
              <Input
                type="password"
                minLength={6}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              <UserPlus className="h-4 w-4" />
              {loading ? 'Création...' : 'Créer mon compte'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
