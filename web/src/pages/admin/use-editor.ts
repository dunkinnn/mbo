import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useModal } from './modal.ts'

// Shared by the two menu pages, and keeps the open item and the field that needs fixing.
export const useEditor = (dirty: boolean, onFixed: () => void) => {
  const navigate = useNavigate()
  const { ask } = useModal()
  const [openKey, setOpenKey] = useState('')
  const [target, setTarget] = useState<{ id: string; wrong: boolean }>()

  useEffect(() => {
    const field = target && document.getElementById(target.id)
    field?.focus({ preventScroll: true })
    // The middle of the screen is never behind the save bar.
    field?.scrollIntoView({ block: 'center' })
  }, [target])

  // Asks before a link or a closed tab throws the changes away.
  useEffect(() => {
    if (!dirty) return
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault()
    const onClick = async (e: MouseEvent) => {
      const link = (e.target as Element).closest('a')
      const newTab = link?.target === '_blank' || e.ctrlKey || e.metaKey || e.shiftKey
      if (!link || newTab || link.origin !== window.location.origin) return
      e.preventDefault()
      const leave = await ask({
        title: 'Leave without saving?',
        text: 'You have changes that are not saved.',
        yes: 'Leave',
        danger: true,
        icon: 'logout',
      })
      if (leave) navigate(link.pathname + link.search)
    }
    window.addEventListener('beforeunload', onLeave)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', onLeave)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty, ask, navigate])

  return {
    openKey,
    open: setOpenKey,
    close: () => setOpenKey(''),
    // Opens the item the field is in, or closes the open one, then moves to the field.
    goTo: (id: string, { key = '', wrong = false }: { key?: string; wrong?: boolean } = {}) => {
      setOpenKey(key)
      setTarget({ id, wrong })
    },
    field: (id: string) => {
      const wrong = target?.wrong && target.id === id
      return {
        id,
        'aria-invalid': wrong || undefined,
        'aria-describedby': wrong ? 'save-message item-message' : undefined,
        onInput: wrong
          ? () => {
              setTarget(undefined)
              onFixed()
            }
          : undefined,
      }
    },
  }
}

export type Editor = ReturnType<typeof useEditor>
