import { useEffect, useState } from 'react'

const LEAVE = 'You have changes that are not saved. Leave without saving?'

// Shared by the two menu pages, and keeps the open item and the field that needs fixing.
export const useEditor = (dirty: boolean, onFixed: () => void, firstFocus = '') => {
  const [openKey, setOpenKey] = useState('')
  const [target, setTarget] = useState<{ id: string; wrong: boolean } | undefined>(
    firstFocus ? { id: firstFocus, wrong: false } : undefined,
  )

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
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest('a')
      if (link && link.target !== '_blank' && !window.confirm(LEAVE)) e.preventDefault()
    }
    window.addEventListener('beforeunload', onLeave)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', onLeave)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty])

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
