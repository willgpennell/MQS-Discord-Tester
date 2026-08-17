import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { confirmPasswordSet, fetchMe, syncDiscord, type Profile } from './lib/api'
import './App.css'

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [authMode, setAuthMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailAuthLoading, setEmailAuthLoading] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)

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

  async function handleDiscordSignIn() {
    setError(null)
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: {
        redirectTo: window.location.origin,
      },
    })
    if (signInError) setError(signInError.message)
  }

  async function handleEmailSignIn(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setInfo(null)
    setEmailAuthLoading(true)

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (signInError) throw signInError
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setEmailAuthLoading(false)
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
  }

  async function handleSetPassword(event: FormEvent) {
    event.preventDefault()
    if (!session) return

    setError(null)
    setInfo(null)
    setPasswordSaving(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })
      if (updateError) throw updateError

      const updated = await confirmPasswordSet(session.access_token)
      setProfile(updated)
      setNewPassword('')
      setInfo(`Password set. You can now sign in as ${session.user.email} without Discord.`)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setPasswordSaving(false)
    }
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

          {authMode === 'sign-up' ? (
            <>
              <p>New accounts are created by signing up with Discord.</p>
              <button type="button" className="discord-button" onClick={handleDiscordSignIn}>
                Sign up with Discord
              </button>
            </>
          ) : (
            <>
              <p>Log in with the email and password from your account.</p>
              <form className="email-form" onSubmit={handleEmailSignIn}>
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  minLength={6}
                  required
                />
                <button type="submit" disabled={emailAuthLoading}>
                  {emailAuthLoading ? 'Please wait…' : 'Sign in'}
                </button>
              </form>
            </>
          )}

          <button
            type="button"
            className="toggle-link"
            onClick={() => {
              setAuthMode(authMode === 'sign-up' ? 'sign-in' : 'sign-up')
              setError(null)
              setInfo(null)
            }}
          >
            {authMode === 'sign-up'
              ? 'Already have an account? Sign in'
              : "Don't have an account? Sign up with Discord"}
          </button>

          {error && <p className="auth-error">{error}</p>}
          {info && <p className="auth-info">{info}</p>}
        </div>
      </main>
    )
  }

  if (profile && !profile.has_password) {
    return (
      <main className="auth-shell">
        <div className="auth-card">
          <h1>Set a password</h1>
          <p>
            You signed up with Discord. Before continuing, set a password for{' '}
            {session.user.email} so you can always sign back in, even without Discord.
          </p>

          <form className="email-form" onSubmit={handleSetPassword}>
            <input
              type="password"
              placeholder="New password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
            />
            <button type="submit" disabled={passwordSaving}>
              {passwordSaving ? 'Saving…' : 'Set password'}
            </button>
          </form>

          {error && <p className="auth-error">{error}</p>}

          <button type="button" className="signout-button" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <h1>Welcome</h1>

        {error && <p className="auth-error">{error}</p>}
        {info && <p className="auth-info">{info}</p>}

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
          <p>Setting up your account for {session.user.email}…</p>
        )}

        <form className="email-form" onSubmit={handleSetPassword}>
          <p className="detail">Update your password</p>
          <input
            type="password"
            placeholder="New password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            autoComplete="new-password"
            minLength={6}
            required
          />
          <button type="submit" disabled={passwordSaving}>
            {passwordSaving ? 'Saving…' : 'Update password'}
          </button>
        </form>

        <button type="button" className="signout-button" onClick={handleSignOut}>
          Sign out
        </button>
      </div>
    </main>
  )
}

export default App
