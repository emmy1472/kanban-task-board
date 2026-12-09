import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AuthScreen } from './AuthScreen'
import { Board } from './Board'
import { localStore, supabase, supabaseStore } from './store'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabase)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!ready) return <div className="grid min-h-screen place-items-center font-mono text-[12px] text-mute">loading…</div>

  // Local demo mode: no Supabase keys configured.
  if (!supabase) return <Board store={localStore()} userLabel="Local demo" onSignOut={null} />

  if (!session) return <AuthScreen client={supabase} />

  const label = session.user.is_anonymous ? 'Guest' : (session.user.email ?? 'Signed in')
  return (
    <Board
      key={session.user.id}
      store={supabaseStore(supabase)}
      userLabel={label}
      onSignOut={() => supabase!.auth.signOut()}
    />
  )
}
