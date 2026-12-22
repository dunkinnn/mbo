import { useEffect, useRef, useState, type FormEvent } from 'react'

// Starts each step at the top, and shows the first field to fix when a step is not ready.
export function useStepForm(invalid: boolean, busy: boolean | undefined, onNext: () => void) {
  const formRef = useRef<HTMLFormElement>(null)
  const [tries, setTries] = useState(0)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    if (tries) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tries])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (invalid) setTries(tries + 1)
    else if (!busy) onNext()
  }

  return { formRef, showErrors: tries > 0, onSubmit }
}
