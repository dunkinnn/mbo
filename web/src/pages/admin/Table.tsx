import type { ReactNode } from 'react'
import Icon from '../../components/Icon.tsx'
import type { IconName } from '../../components/icon-paths.ts'
import { card } from './styles.ts'

export function TableCard({ label, bar, children }: { label: string; bar: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={label} className={`${card} overflow-hidden`}>
      <div className="flex flex-wrap-reverse items-center justify-between gap-3 border-b border-line p-4">{bar}</div>
      {children}
    </section>
  )
}

export function Table({ headings, children }: { headings: string[]; children: ReactNode }) {
  return (
    <table className="block w-full border-collapse desk:table">
      <thead className="hidden desk:table-header-group">
        <tr>
          {headings.map((name) => (
            <th key={name} className="px-5 py-3 text-left text-[13px] font-semibold text-muted last:text-right">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="block desk:table-row-group">{children}</tbody>
    </table>
  )
}

export function TableRow({ children }: { children: ReactNode }) {
  return (
    <tr className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 border-t border-line p-4 first:border-t-0 hover:bg-cream desk:table-row desk:p-0 desk:first:border-t">
      {children}
    </tr>
  )
}

type EmptyProps = { icon: IconName; title: string; text?: string; children?: ReactNode }

export function Empty({ icon, title, text, children }: EmptyProps) {
  return (
    <div className="grid justify-items-center gap-2 px-5 py-14 text-center" role="status">
      <span className="mb-2 grid size-14 place-items-center rounded-full bg-blue-soft text-blue">
        <Icon name={icon} size={24} />
      </span>
      <p className="text-lg font-semibold">{title}</p>
      {text && <p className="max-w-sm text-muted">{text}</p>}
      {children}
    </div>
  )
}
