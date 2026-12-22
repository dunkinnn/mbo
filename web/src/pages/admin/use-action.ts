import { useState } from 'react'
import { postApi } from '../../lib/api.ts'

// Sends one owner action and keeps its busy and error state.
export const useAction = (onDone: () => void) => {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const send = async (path: string, body: unknown = {}) => {
    setBusy(true)
    setError('')
    try {
      await postApi(`/api/admin${path}`, body)
      onDone()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }

  return { busy, error, send, setError }
}
