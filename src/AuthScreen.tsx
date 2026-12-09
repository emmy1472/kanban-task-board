import { useState, type FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ArrowRight } from 'lucide-react'
import { starterTasks } from './store'
import { Button, PriorityMark } from './ui'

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
    if (mode === 'signup' && !data.session) setMessage({ kind: 'info', text: 'Check your inbox to confirm your email, then sign in.' })
  }

  async function guest() {
    setBusy(true)
    setMessage(null)
    const { error } = await client.auth.signInAnonymously()
    if (!error) {
      const seed = starterTasks().map(({ title, description, status, priority, position }) => ({ title, description, status, priority, position }))
      await client.from('tasks').insert(seed)
    }
    setBusy(false)
    if (error) setMessage({ kind: 'error', text: error.message })
  }

  const field =
    'h-11 w-full rounded-md border border-rule bg-sheet px-3 text-[14px] outline-none placeholder:text-mute focus:border-ink-2'

  return (
    <div className="grain grid min-h-screen lg:grid-cols-[1.15fr_1fr]">
      {/* Left: statement + specimen */}
      <section className="relative hidden flex-col justify-between border-r border-ink p-12 lg:flex">
        <p className="font-mono text-[11px] tracking-[0.14em] text-mute">KANBAN · A SMALL TASK BOARD</p>
        <div>
          <h1 className="font-display text-[84px] leading-[0.92] tracking-tight">
            Plan the work.
            <br />
            <em className="text-signal">Move it along.</em>
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-ink-2">
            Three columns, cards you can drag, and nothing in the way. Your tasks are private to your account and
            synced wherever you sign in.
          </p>
        </div>
        <div className="flex gap-3" aria-hidden>
          {[
            { t: 'Write the API spec', p: 'high' as const, r: '-2deg' },
            { t: 'Review pull request', p: 'medium' as const, r: '1.5deg' },
            { t: 'Ship v1', p: 'low' as const, r: '-0.5deg' },
          ].map((c) => (
            <div key={c.t} style={{ rotate: c.r }} className="w-48 rounded-md border border-rule bg-sheet px-3 py-2.5 shadow-sm">
              <div className="text-[13.5px] font-medium">{c.t}</div>
              <div className="mt-2">
                <PriorityMark value={c.p} withLabel />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Right: form */}
      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-[360px]">
          <h1 className="mb-1 font-display text-[44px] leading-none lg:hidden">
            The Board<span className="text-signal">.</span>
          </h1>
          <h2 className="font-display text-[30px] leading-tight">{mode === 'signin' ? 'Welcome back' : 'Create an account'}</h2>
          <p className="mb-7 mt-1 text-[14px] text-ink-2">Or skip it and look around first.</p>

          <Button variant="ink" className="h-11 w-full justify-between px-4 text-[14px]" onClick={guest} disabled={busy}>
            Continue as a guest <ArrowRight size={16} />
          </Button>

          <div className="my-6 flex items-center gap-3 font-mono text-[10.5px] tracking-[0.14em] text-mute">
            <span className="h-px flex-1 bg-rule" /> OR WITH EMAIL <span className="h-px flex-1 bg-rule" />
          </div>

          <form onSubmit={submit} className="space-y-3">
            <input className={field} type="email" required placeholder="you@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
            <input
              className={field}
              type="password"
              required
              minLength={6}
              placeholder="Password (6+ characters)"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label="Password"
            />
            <Button type="submit" className="h-11 w-full text-[14px]" disabled={busy}>
              {busy ? 'One moment…' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>
          </form>

          {message && (
            <p role="alert" className={`mt-4 border-l-2 pl-3 text-[13px] ${message.kind === 'error' ? 'border-signal text-signal' : 'border-ok text-ok'}`}>
              {message.text}
            </p>
          )}

          <p className="mt-6 text-[13px] text-ink-2">
            {mode === 'signin' ? 'New here? ' : 'Already registered? '}
            <button className="font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
              {mode === 'signin' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </div>
      </section>
    </div>
  )
}
