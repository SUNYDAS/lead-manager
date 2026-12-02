import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, Building2, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { PasswordInput } from '../components/ui/PasswordInput'
import { Logo } from '../components/ui/Logo'

const PORTALS = {
  AGENCY_ADMIN: { heading: 'Admin Login', label: 'Agency Admin', icon: ShieldCheck },
  CLIENT_USER: { heading: 'Client Login', label: 'Client', icon: Building2 },
}

function BrandPanel() {
  return (
    <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-linear-to-br from-indigo-600 to-indigo-950 p-10 text-white md:flex">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.15), transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.12), transparent 45%)',
        }}
      />
      <Logo light mark="h-9 w-9" text="text-xl" className="relative" />

      <div className="relative">
        <p className="max-w-sm text-2xl font-medium leading-snug">
          Know the instant a lead comes in — from every form, every client.
        </p>
        <p className="mt-4 max-w-sm text-sm text-indigo-200">
          One dashboard for your agency and every client you manage.
        </p>
      </div>

      <p className="relative text-xs text-indigo-300">© {new Date().getFullYear()} LeadMagnet</p>
    </div>
  )
}

function PageFooter() {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
      <a href="mailto:support@leadmagnet.app" className="hover:text-slate-600">
        support@leadmagnet.app
      </a>
      <span aria-hidden="true">·</span>
      <a href="#" className="hover:text-slate-600">
        Terms
      </a>
      <span aria-hidden="true">·</span>
      <a href="#" className="hover:text-slate-600">
        Privacy
      </a>
      <span aria-hidden="true">·</span>
      <span>v1.0.0</span>
    </div>
  )
}

function PortalSelect({ onSelect }) {
  return (
    <div className="w-full max-w-sm">
      <div className="mb-6 md:hidden">
        <Logo />
      </div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">Sign in</h1>
      <p className="mb-6 text-sm text-slate-600">Select your account type</p>

      <div className="space-y-3">
        {Object.entries(PORTALS).map(([role, { label, icon: Icon }]) => (
          <button
            key={role}
            onClick={() => onSelect(role)}
            className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <Icon className="h-5 w-5 text-indigo-600" />
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function LoginPage() {
  const { login, status } = useAuth()
  const navigate = useNavigate()
  const [portal, setPortal] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated') {
    return <Navigate to="/" replace />
  }

  function backToSelection() {
    setPortal(null)
    setEmail('')
    setPassword('')
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password, portal)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.body?.error || 'Invalid email or password')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <BrandPanel />

      <div className="flex w-full flex-col items-center justify-center px-4 py-10 sm:px-6 md:w-1/2">
        {!portal ? (
          <PortalSelect onSelect={setPortal} />
        ) : (
          <form onSubmit={handleSubmit} className="w-full max-w-sm">
            <div className="mb-6 md:hidden">
              <Logo />
            </div>

            <button
              type="button"
              onClick={backToSelection}
              className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            <h1 className="mb-6 text-xl font-semibold text-slate-900">{PORTALS[portal].heading}</h1>

            <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
            <Input
              type="email"
              autoComplete="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mb-4"
            />

            <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
            <PasswordInput
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mb-4"
            />

            {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        )}

        <PageFooter />
      </div>
    </div>
  )
}
