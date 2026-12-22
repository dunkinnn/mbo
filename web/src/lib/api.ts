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
  delivery_info: string | null
  reply_hours: number | null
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
  id: number
  cutoff_at: string
  pickup_days: string[]
  pickup_window: string
  sold_out: boolean
  items: DropItem[]
}

// Matches the "Only N left" badge in the design.
export const LOW_STOCK = 5

export const isLow = (item: DropItem) => item.left <= LOW_STOCK

export const stockText = (item: DropItem) => {
  if (item.sold_out) return 'Sold out'
  return isLow(item) ? `Only ${item.left} left` : `${item.left} left`
}

// The live site and API share one address.
export const apiUrl: string = import.meta.env.DEV ? import.meta.env.VITE_API_URL : ''

// Uploaded photos are saved as a path on the API.
export const photoSrc = (url: string) => (url.startsWith('/') ? apiUrl + url : url)

export type Loadable<T> = { data?: T; failed: boolean; status?: number }

export function useApi<T>(path: string): Loadable<T> & { reload: () => void } {
  const [state, setState] = useState<Loadable<T>>({ failed: false })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let status: number | undefined
    fetch(apiUrl + path, { signal: controller.signal, credentials: 'include' })
      .then((res) => {
        status = res.status
        if (!res.ok) throw new Error(`Request failed with ${res.status}`)
        return res.json()
      })
      .then((data: T) => setState({ data, failed: false }))
      .catch(() => {
        if (!controller.signal.aborted) setState((old) => ({ ...old, failed: true, status }))
      })
    return () => controller.abort()
  }, [path, version])

  const reload = () => {
    setState((old) => ({ ...old, failed: false }))
    setVersion((old) => old + 1)
  }

  return { ...state, reload }
}

// Throws an error with a message that is safe to show on the page.
export async function postApi<T>(path: string, body: unknown): Promise<T> {
  const isForm = body instanceof FormData
  const res = await fetch(apiUrl + path, {
    method: 'POST',
    credentials: 'include',
    // The browser sets its own content type for a form with a file.
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    body: isForm ? body : JSON.stringify(body),
  }).catch(() => null)
  const data = await res?.json().catch(() => null)
  if (!res?.ok || !data) throw new Error(data?.error ?? 'Something went wrong. Please try again.')
  return data
}
