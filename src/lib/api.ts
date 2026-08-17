const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

export interface Profile {
  id: string
  email: string
  discord_id: string
  discord_username: string
  discord_avatar_url: string
  is_guild_member: boolean
  guild_roles: string[]
  has_password: boolean
  created_at: string
  updated_at: string
}

export async function fetchMe(accessToken: string): Promise<Profile> {
  const response = await fetch(`${API_BASE_URL}/accounts/me/`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch profile (${response.status})`)
  }

  return response.json()
}

export async function confirmPasswordSet(accessToken: string): Promise<Profile> {
  const response = await fetch(`${API_BASE_URL}/accounts/confirm-password-set/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to confirm password (${response.status})`)
  }

  return response.json()
}

export async function syncDiscord(accessToken: string): Promise<Profile> {
  const response = await fetch(`${API_BASE_URL}/accounts/sync-discord/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to sync Discord membership (${response.status})`)
  }

  return response.json()
}
