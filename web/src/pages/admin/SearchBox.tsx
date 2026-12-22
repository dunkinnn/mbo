import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import Icon from '../../components/Icon.tsx'

// Keeps the search in the address, so going back shows the same list.
function SearchBox({ label, placeholder }: { label: string; placeholder: string }) {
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
    <div className="relative w-full desk:w-60">
      <Icon name="search" size={18} className="pointer-events-none absolute top-3.5 left-3 text-muted" />
      <input
        type="search"
        className="min-h-11 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-10 font-sans text-base text-ink desk:text-[15px]"
        aria-label={label}
        placeholder={placeholder}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
      />
    </div>
  )
}

export default SearchBox
