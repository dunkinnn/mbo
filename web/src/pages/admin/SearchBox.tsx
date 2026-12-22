import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

type Props = { label: string; placeholder: string; className?: string }

// Keeps the search in the address, so going back shows the same list.
function SearchBox({ label, placeholder, className }: Props) {
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const [typed, setTyped] = useState(search)

  // Waits until the owner stops typing before searching.
  useEffect(() => {
    if (typed === search) return
    const timer = setTimeout(
      () =>
        setParams(
          (old) => {
            if (typed) old.set('q', typed)
            else old.delete('q')
            return old
          },
          { replace: true },
        ),
      300,
    )
    return () => clearTimeout(timer)
  }, [typed, search, setParams])

  return (
    <input
      type="search"
      className={className}
      aria-label={label}
      placeholder={placeholder}
      value={typed}
      onChange={(e) => setTyped(e.target.value)}
    />
  )
}

export default SearchBox
