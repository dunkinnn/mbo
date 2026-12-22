import { useState } from 'react'
import { postApi } from '../../lib/api.ts'

// Sends one owner action and keeps its busy and error state.
export const useAction = (onDone?: () => void) => {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Returns the answer, or undefined when it did not work.
  const send = async <T>(path: string, body: unknown = {}) => {
    setBusy(true)
    setError('')
    try {
      const data = await postApi<T>(`/api/admin${path}`, body)
      onDone?.()
      return data
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, send, setError }
}
