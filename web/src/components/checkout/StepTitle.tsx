import { useEffect, useRef } from 'react'
import { useSite } from '../../lib/site.ts'

// The page heading, which also names the browser tab.
function StepTitle({ text }: { text: string }) {
  const { name } = useSite()
  const ref = useRef<HTMLHeadingElement>(null)

  // Moves focus here after a step change, so screen readers read the new page from its title.
  useEffect(() => {
    if (window.history.state?.idx) ref.current?.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <title>{`${text} | ${name}`}</title>
      <h1 ref={ref} id="step-title" tabIndex={-1} className="display">
        {text}
      </h1>
    </>
  )
}

export default StepTitle
