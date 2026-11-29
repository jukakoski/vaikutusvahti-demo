'use client'
import { useState, type FormEvent } from 'react'
import { signIn } from 'next-auth/react'
import { ShieldCheck } from 'lucide-react'
export default function Login() {
  const [password, setPassword] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = await signIn('credentials', { password, redirect: false, redirectTo: '/' })
      if (result?.ok && !result.error) {
        window.location.replace('/')
        return
      }
      setError('Salasana ei kelvannut. Tarkista salasana ja yritä uudelleen.')
    } catch {
      setError('Kirjautuminen ei onnistunut. Yritä hetken kuluttua.')
    }
    setBusy(false)
  }
  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="brand">
          <span className="brand-icon">
            <ShieldCheck size={23} />
          </span>
          Vaikutusvahti
        </div>
        <h1>Kirjaudu demoon</h1>
        <form onSubmit={submit}>
          <label htmlFor="demo-password">Salasana</label>
          <input
            id="demo-password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={256}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? 'Kirjaudutaan…' : 'Kirjaudu'}
          </button>
        </form>
      </section>
    </main>
  )
}
