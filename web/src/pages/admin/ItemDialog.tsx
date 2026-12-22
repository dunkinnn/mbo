import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import Icon from '../../components/Icon.tsx'

export type SaveAction = { label: string; busy: boolean; error: string; run: () => void }

type Props = { title: string; save: SaveAction; onCancel: () => void; children: ReactNode }

function ItemDialog({ title, save, onCancel, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // Closing before it leaves the page puts the keyboard back on the edit button.
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="m-auto max-h-[calc(100dvh-32px)] w-[min(680px,calc(100%-32px))] flex-col overflow-hidden rounded-2xl border-0 bg-surface p-0 text-ink backdrop:bg-black/50 open:flex"
      // The Escape key closes it too, and that counts as Cancel.
      onCancel={(e) => {
        // Closing the photo picker sends the same event from its field.
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        onCancel()
      }}
      onClose={(e) => !e.currentTarget.open && onCancel()}
    >
      <div className="flex items-center justify-between gap-4 border-b border-line py-3 pr-3 pl-5">
        <h2 id={titleId} className="wrap-anywhere">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close"
          className="grid size-11 flex-none place-items-center rounded-xl border-0 bg-transparent text-body hover:bg-soft"
          onClick={onCancel}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="grid gap-5 overflow-y-auto overscroll-contain p-5 sm:grid-cols-[200px_minmax(0,1fr)]">
        {children}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line px-5 py-4">
        {save.error && (
          <p id="item-message" className="admin-error flex-[1_1_200px]" role="alert">
            {save.error}
          </p>
        )}
        <button type="button" className="btn btn-plain" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-main" aria-disabled={save.busy} onClick={() => !save.busy && save.run()}>
          {save.busy ? 'Saving...' : save.label}
        </button>
      </div>
    </dialog>
  )
}

export default ItemDialog
