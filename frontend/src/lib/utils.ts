import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { RoleType } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const ROLE_LABELS: Record<RoleType, string> = {
  coordinateur: 'Coordinateur du programme',
  financeur: 'Direction régionale (Financeur)',
  commune: 'Commune',
  entreprise: 'Entreprise installatrice',
  distributeur: "Distributeur d'électricité",
}

export const ROLE_SHORT_LABELS: Record<RoleType, string> = {
  coordinateur: 'Coordinateur',
  financeur: 'Financeur',
  commune: 'Commune',
  entreprise: 'Entreprise',
  distributeur: 'Distributeur',
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function extractErrorMessage(err: unknown, fallback = 'Une erreur est survenue.'): string {
  const anyErr = err as { response?: { data?: { detail?: string } }; message?: string }
  return anyErr?.response?.data?.detail || anyErr?.message || fallback
}
