import { useState } from 'react'
import { postApi } from '../../lib/api.ts'
import { useModal, type Success } from './modal.ts'

// Sends one owner action and keeps its busy and error state.
export const useAction = (onDone?: () => void) => {
  const { tell } = useModal()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Returns the answer, or undefined when it did not work, and the success shows in a modal.
  const send = async <T>(path: string, body: unknown = {}, success?: Success) => {
    setBusy(true)
    setError('')
    try {
      const data = await postApi<T>(`/api/admin${path}`, body)
      onDone?.()
      if (success) tell(success)
      return data
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, send, setError }
}
