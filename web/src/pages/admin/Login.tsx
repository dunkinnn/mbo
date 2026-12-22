import { useState } from 'react'
import { useNavigate } from 'react-router'
import platter from '../../assets/hero-platter.jpg'
import { useSite } from '../../lib/site.ts'
import { useAction } from './use-action.ts'

function Login() {
  const { logo } = useSite()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, send } = useAction(() => navigate('/admin', { replace: true }))

  return (
    <main className="grid min-h-dvh grid-rows-[220px_1fr] sm:grid-rows-[380px_1fr] bg-surface desk:grid-cols-2 desk:grid-rows-1">
      <title>Sign in | MBO Kitchen</title>
      <div className="relative overflow-hidden">
        <img src={platter} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/60 desk:via-black/30 to-transparent" />
        <p className="absolute inset-x-0 bottom-0 grid gap-1 p-5 text-white desk:gap-3 desk:p-12">
          <span className="font-display text-3xl leading-tight text-balance uppercase desk:text-6xl">
            Catering that feeds the whole party
          </span>
          <span className="desk:text-lg">Halal catering and weekly food drops in Cranbourne.</span>
        </p>
      </div>
      <form
        className="mx-auto grid w-full max-w-[440px] content-start gap-4 px-5 py-8 desk:content-center"
        onSubmit={(e) => {
          e.preventDefault()
          send('/login', { email, password })
        }}
      >
        <div className="mb-2 grid justify-items-center gap-1 text-center">
          <img src={logo} alt="" width="64" height="64" className="mb-2 rounded-full" />
          <h1>MBO Kitchen</h1>
          <p className="text-muted">Sign in to see your bookings.</p>
        </div>
        <label className="fld">
          Email
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="fld">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-main" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}

export default Login
