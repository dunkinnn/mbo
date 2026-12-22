import { createContext, useContext } from 'react'
import type { IconName } from '../../components/icon-paths.ts'

export type Question = {
  title: string
  text?: string
  yes: string
  // Colours the modal red, for things that cannot come back.
  danger?: boolean
  icon?: IconName
}

// The focus is the id that takes the keyboard after the modal closes.
export type Success = { title: string; text?: string; focus?: string }

type Modal = { ask: (question: Question) => Promise<boolean>; tell: (success: Success) => void }

export const ModalContext = createContext<Modal | null>(null)

export const useModal = () => {
  const modal = useContext(ModalContext)
  if (!modal) throw new Error('useModal needs a ModalProvider above it.')
  return modal
}
