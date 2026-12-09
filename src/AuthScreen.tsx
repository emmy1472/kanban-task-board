import { useState, type FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { starterTasks } from './store'

export function AuthScreen({ client }: { client: SupabaseClient }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    const { data, error } =
      mode === 'signin'
        ? await client.auth.signInWithPassword({ email, password })
        : await client.auth.signUp({ email, password })
    setBusy(false)
    if (error) return setMessage({ kind: 'error', text: error.message })
    if (mode === 'signup' && !data.session) {
      setMessage({ kind: 'info', text: 'Check your inbox to confirm your email, then sign in.' })
    }
  }

  async function guest() {
    setBusy(true)
    setMessage(null)
    const { error } = await client.auth.signInAnonymously()
    if (!error) {
      // Give guests a few example cards so the board isn't empty.
      const seed = starterTasks().map(({ title, description, status, priority, position }) => ({
        title,
        description,
        status,
        priority,
        position,
      }))
      await client.from('tasks').insert(seed)
    }
    setBusy(false)
    if (error) setMessage({ kind: 'error', text: error.message })
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <div className="logo">📋</div>
        <h1>Kanban Task Board</h1>
        <p className="muted">Plan your work, drag it across, get it done.</p>

        <button className="primary wide" onClick={guest} disabled={busy}>
          Try it as a guest
        </button>
        <div className="divider">
          <span>or {mode === 'signin' ? 'sign in' : 'create an account'}</span>
        </div>

        <form onSubmit={submit} className="stack">
          <input type="email" required placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min. 6 characters)"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="secondary wide" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up'}
          </button>
        </form>

        {message && <p className={message.kind === 'error' ? 'error' : 'info'}>{message.text}</p>}

        <p className="small muted">
          {mode === 'signin' ? 'No account yet? ' : 'Already have an account? '}
          <button className="link" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
            {mode === 'signin' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  )
}
