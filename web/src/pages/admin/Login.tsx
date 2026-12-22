import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useSite } from '../../lib/site.ts'
import { useAction } from './use-action.ts'

function Login() {
  const { logo } = useSite()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, send } = useAction(() => navigate('/admin', { replace: true }))

  return (
    <main className="admin-login">
      <title>Sign in | MBO Kitchen</title>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault()
          send('/login', { email, password })
        }}
      >
        <img src={logo} alt="" width="56" height="56" />
        <h1>MBO Kitchen</h1>
        <p className="muted">Sign in to see your bookings.</p>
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
