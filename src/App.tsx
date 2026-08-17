import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { fetchMe, syncDiscord, type Profile } from './lib/api'
import './App.css'

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
      },
    )

    return () => subscription.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) {
      setProfile(null)
      return
    }

    setError(null)
    fetchMe(session.access_token)
      .then(setProfile)
      .catch((err: Error) => setError(err.message))
  }, [session])

  async function handleSignIn() {
    setError(null)
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: {
        redirectTo: window.location.origin,
      },
    })
    if (signInError) setError(signInError.message)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
  }

  async function handleSync() {
    if (!session) return
    setSyncing(true)
    setError(null)
    try {
      const updated = await syncDiscord(session.access_token)
      setProfile(updated)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSyncing(false)
    }
  }

  if (sessionLoading) {
    return (
      <main className="auth-shell">
        <p>Loading…</p>
      </main>
    )
  }

  if (!session) {
    return (
      <main className="auth-shell">
        <div className="auth-card">
          <h1>MQS Quant Society</h1>
          <p>Sign up or log in with your Discord account to continue.</p>
          <button type="button" className="discord-button" onClick={handleSignIn}>
            Sign in with Discord
          </button>
          {error && <p className="auth-error">{error}</p>}
        </div>
      </main>
    )
  }

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <h1>Welcome</h1>

        {error && <p className="auth-error">{error}</p>}

        {profile ? (
          <div className="profile">
            {profile.discord_avatar_url && (
              <img
                className="avatar"
                src={profile.discord_avatar_url}
                alt={profile.discord_username}
              />
            )}
            <p className="username">{profile.discord_username || profile.email}</p>
            <p className="detail">
              Guild member: {profile.is_guild_member ? 'yes' : 'no'}
            </p>
            {profile.guild_roles.length > 0 && (
              <p className="detail">Roles: {profile.guild_roles.join(', ')}</p>
            )}
            <button type="button" onClick={handleSync} disabled={syncing}>
              {syncing ? 'Syncing…' : 'Sync Discord roles'}
            </button>
          </div>
        ) : (
          <p>Loading profile…</p>
        )}

        <button type="button" className="signout-button" onClick={handleSignOut}>
          Sign out
        </button>
      </div>
    </main>
  )
}

export default App
