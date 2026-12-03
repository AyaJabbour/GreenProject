import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { extractErrorMessage } from '@/lib/utils'
import bgSolarLandscape from '../../../assests/image background.png'
import greenProjectLogo from '../../../assests/logo.png'

const DEMO_ROLES = [
  { label: 'Coordinateur', email: 'coordinateur@greenproject.sim' },
  { label: 'Financeur', email: 'financeur@greenproject.sim' },
  { label: 'Commune', email: 'commune@greenproject.sim' },
  { label: 'Entreprise', email: 'entreprise@greenproject.sim' },
  { label: 'Distributeur', email: 'distributeur@greenproject.sim' },
]

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(extractErrorMessage(err, 'Connexion impossible.'))
    } finally {
      setLoading(false)
    }
  }

  const quickLogin = async (demoEmail: string) => {
    setEmail(demoEmail)
    setPassword('Demo2026!')
    setError(null)
    setLoading(true)
    try {
      await login(demoEmail, 'Demo2026!')
      navigate('/')
    } catch (err) {
      setError(extractErrorMessage(err, 'Connexion impossible.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-[#f4f8f6] lg:flex-row">
      {/* ================= LEFT HERO SECTION ================= */}
      <section className="relative flex min-h-[380px] w-full flex-col justify-between overflow-hidden lg:min-h-screen lg:w-[54%]">
        {/* Background solar + greenery photo from assets */}
        <img
          src={bgSolarLandscape}
          alt="Panneaux solaires et énergie renouvelable dans un paysage verdoyant"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Forest-teal atmospheric gradient overlay for contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(145deg, rgba(6, 56, 49, 0.88) 0%, rgba(10, 74, 62, 0.66) 44%, rgba(6, 56, 49, 0.20) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(4, 43, 37, 0.55) 0%, rgba(4, 43, 37, 0.14) 60%, transparent 100%)',
          }}
        />

        {/* Organic S-curve divider on the right edge (desktop) */}
        <svg
          viewBox="0 0 180 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute -right-1 top-0 z-10 hidden h-full w-36 lg:block xl:w-44"
        >
          {/* Translucent emerald-sage ribbon */}
          <path
            d="M126,0 C55,215 24,475 68,725 C96,875 48,952 -4,1000 L180,1000 L180,0 Z"
            fill="#4ca885"
            fillOpacity="0.34"
          />
          {/* Crisp light panel edge matching right side */}
          <path
            d="M148,0 C82,225 52,485 96,735 C124,882 78,956 24,1000 L180,1000 L180,0 Z"
            fill="#f4f8f6"
          />
        </svg>

        {/* Hero Foreground Content */}
        <div className="relative z-20 flex h-full flex-col justify-between px-7 py-7 sm:px-12 sm:py-10 lg:pr-28">
          {/* Top-Left Brand Mark (clean transparent leaves + GreenProject wordmark) */}
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 36 36" className="h-8 w-8 shrink-0" aria-hidden="true">
              <path
                d="M16 31C16 20 22 12 33 10C31 21 25 29 16 31Z"
                fill="#7ee8ad"
              />
              <path
                d="M14 31C8 28 4 21 3 13C10 15 15 22 14 31Z"
                fill="#249f66"
              />
            </svg>
            <span className="text-xl font-semibold tracking-tight text-white">GreenProject</span>
          </div>

          {/* Center-Left Headline & Subtitle */}
          <div className="my-auto py-8 lg:py-0">
            <h1 className="max-w-lg text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl xl:text-[46px]">
              Construisons ensemble
              <br />
              un avenir <span className="text-[#72e6a4]">durable.</span>
            </h1>

            <p className="mt-4 max-w-md text-sm font-normal leading-relaxed text-emerald-50/90 sm:text-base">
              Une plateforme intelligente pour
              <br />
              coordonner et piloter vos projets bas-carbone.
            </p>

            {/* Mint accent underline bar */}
            <div className="mt-6 h-[3px] w-14 rounded-full bg-[#4ade80]" />
          </div>

          {/* Subtle Program Attribution Footer */}
          <div className="hidden text-xs font-medium text-emerald-100/70 lg:block">
            Programme pilote « Solaire sur les écoles — Tanger–Tétouan–Al Hoceïma »
          </div>
        </div>
      </section>

      {/* ================= RIGHT AUTH PANEL ================= */}
      <section className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#f4f8f6] via-[#f8fbf9] to-[#edf6f1] px-5 py-10 sm:px-8 lg:pb-16">
        {/* Decorative translucent botanical leaf motifs (top-right & bottom-left) */}
        <svg
          viewBox="0 0 240 240"
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 text-emerald-600/[0.13]"
        >
          <path
            fill="currentColor"
            d="M210,10 C130,15 70,70 60,150 C140,145 195,90 210,10 Z"
          />
          <path
            fill="currentColor"
            fillOpacity="0.65"
            d="M235,60 C170,70 125,115 120,180 C180,175 225,130 235,60 Z"
          />
        </svg>

        <svg
          viewBox="0 0 240 240"
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -left-10 h-56 w-56 text-emerald-600/[0.11]"
        >
          <path
            fill="currentColor"
            d="M20,220 C40,130 95,85 180,85 C160,170 105,215 20,220 Z"
          />
          <path
            fill="currentColor"
            fillOpacity="0.6"
            d="M0,160 C25,95 70,60 135,60 C115,120 70,155 0,160 Z"
          />
        </svg>

        {/* Centered Floating White Login Card */}
        <div className="relative z-10 w-full max-w-[440px]">
          <div className="rounded-[24px] border border-slate-100 bg-white px-7 py-8 shadow-[0_20px_50px_-15px_rgba(6,78,59,0.12)] sm:px-10 sm:py-10">
            {/* Centered GreenProject Logo from assets */}
            <div className="mb-4 flex justify-center">
              <img
                src={greenProjectLogo}
                alt="GreenProject"
                className="h-[68px] w-auto object-contain mix-blend-multiply"
              />
            </div>

            <h2 className="text-center text-[22px] font-bold tracking-tight text-[#0d2d28]">
              Bienvenue sur GreenProject
            </h2>
            <p className="mt-1.5 text-center text-sm text-slate-500">
              Connectez-vous à votre espace de travail.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              {/* Email input */}
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-emerald-700/80" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Entrez votre adresse e-mail"
                  aria-label="Adresse e-mail"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/40 pl-11 pr-4 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                />
              </div>

              {/* Password input */}
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-emerald-700/80" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Entrez votre mot de passe"
                  aria-label="Mot de passe"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/40 pl-11 pr-11 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                  }
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-emerald-700"
                >
                  {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>

              {/* Gradient Submit CTA */}
              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0a6c4b] via-[#128a5e] to-[#2eb872] text-sm font-semibold text-white shadow-md shadow-emerald-900/15 transition-all hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-emerald-600/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{loading ? 'Connexion en cours...' : 'Se connecter'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Divider with leaf emblem */}
            <div className="relative my-6 flex items-center justify-center">
              <div className="w-full border-t border-slate-200/80" />
              <span className="absolute bg-white px-2.5">
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-emerald-600" fill="currentColor">
                  <path d="M12 21c0-6 4-10 9-11-1 6-4 10-9 11zm-1 0C6 20 3 16 2 10c5 1 9 5 9 11z" />
                </svg>
              </span>
            </div>

            <p className="text-center text-xs text-slate-600">
              Vous n&apos;avez pas de compte ?{' '}
              <Link to="/register" className="font-semibold text-[#0a6c4b] hover:underline">
                Créer un compte
              </Link>
            </p>
          </div>
        </div>

        {/* Discreet 1-click Demo Role Switcher pinned cleanly at bottom */}
        <div className="relative z-10 mt-6 text-center lg:absolute lg:bottom-4 lg:mt-0">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-slate-400">Démo rapide :</span>
            {DEMO_ROLES.map((item) => (
              <button
                key={item.email}
                type="button"
                disabled={loading}
                onClick={() => quickLogin(item.email)}
                className="rounded-full border border-emerald-200/80 bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 shadow-sm transition-colors hover:border-emerald-500 hover:bg-emerald-50 disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
