import { useEffect, useState } from 'react'

export type Tier = {
  id: number
  min_guests: number
  max_guests: number | null
  price_per_head_cents: number
  mains_allowed: number
  sides_allowed: number
}

export type Dish = {
  id: number
  kind: 'main' | 'side'
  name: string
  description: string | null
  photo_url: string | null
}

export type Menu = {
  tiers: Tier[]
  dishes: Dish[]
  deposit_percent: number | null
  lead_time_days: number | null
}

export type DropItem = {
  id: number
  name: string
  description: string | null
  price_cents: number
  photo_url: string | null
  left: number
  sold_out: boolean
}

export type Drop = {
  cutoff_at: string
  pickup_days: string[]
  sold_out: boolean
  items: DropItem[]
}

export type Loadable<T> = { data?: T; failed: boolean }

export function useApi<T>(path: string): Loadable<T> {
  const [state, setState] = useState<Loadable<T>>({ failed: false })

  useEffect(() => {
    const controller = new AbortController()
    fetch(import.meta.env.VITE_API_URL + path, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed with ${res.status}`)
        return res.json()
      })
      .then((data: T) => setState({ data, failed: false }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ failed: true })
      })
    return () => controller.abort()
  }, [path])

  return state
}

// Throws an error with a message that is safe to show the customer.
export async function postApi<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(import.meta.env.VITE_API_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null)
  const data = await res?.json().catch(() => null)
  if (!res?.ok || !data) throw new Error(data?.error ?? 'Something went wrong. Please try again.')
  return data
}
