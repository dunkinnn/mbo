// Tailwind classes that more than one dashboard page uses.
export const card = 'min-w-0 rounded-2xl border border-line bg-surface shadow-card'

// Holds a group of cards, which lose their own shadow inside it.
export const cardGroup = `${card} grid content-start gap-4 p-3 sm:p-5 [&_section]:shadow-none`

export const columns = 'grid items-start gap-5 desk:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'

export const stack = 'grid min-w-0 content-start gap-5'

export const buttonRow = 'flex flex-wrap justify-end gap-2.5'

export const choice =
  'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3.5 py-2 font-medium hover:bg-cream has-checked:border-blue has-checked:bg-blue-soft'

export const checkbox = 'm-0 size-5 flex-none accent-blue'

// Table cells sit in a two column card on phones.
export const cell = 'block p-0 desk:table-cell desk:px-5 desk:py-4 desk:align-middle'

export const iconButton =
  'btn-icon relative inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#d7d7d2] bg-surface px-0 font-semibold text-ink no-underline hover:border-blue hover:bg-blue-soft hover:text-blue disabled:opacity-50 desk:w-11 desk:flex-none'
