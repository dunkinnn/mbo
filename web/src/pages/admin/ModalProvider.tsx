import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import Icon from '../../components/Icon.tsx'
import { ModalContext, type Question, type Success } from './modal.ts'

type Shown = { question: Question; answer: (yes: boolean) => void } | { success: Success }

// Shows one question or success message above every dashboard page.
function ModalProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<Shown>()
  const [modal] = useState(() => ({
    ask: (question: Question) => new Promise<boolean>((answer) => setShown({ question, answer })),
    tell: (success: Success) => setShown({ success }),
  }))

  const close = (yes: boolean) => {
    setShown(undefined)
    if (shown && 'answer' in shown) shown.answer(yes)
  }

  return (
    <ModalContext value={modal}>
      {children}
      {shown && <Message shown={shown} onClose={close} />}
    </ModalContext>
  )
}

function Message({ shown, onClose }: { shown: Shown; onClose: (yes: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const question = 'question' in shown ? shown.question : undefined
  const success = 'success' in shown ? shown.success : undefined
  const { title, text } = question ?? success ?? { title: '' }
  const focus = success?.focus

  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => {
      dialog?.close()
      if (focus) document.getElementById(focus)?.focus()
      // The button that opened this can be gone, so the page title takes the keyboard.
      const active = document.activeElement
      if (active === document.body || dialog?.contains(active)) document.querySelector<HTMLElement>('.admin-main h1')?.focus()
    }
  }, [focus])

  const tone = question?.danger
    ? 'bg-(--error-soft) text-error'
    : question
      ? 'bg-blue-soft text-blue'
      : 'bg-good-soft text-good'

  return (
    <dialog
      ref={ref}
      role={question ? 'alertdialog' : undefined}
      aria-labelledby={`${id}-title`}
      aria-describedby={text ? `${id}-text` : undefined}
      className="m-auto w-[min(420px,calc(100%-32px))] justify-items-center gap-5 rounded-2xl border-0 bg-surface p-6 text-center text-ink backdrop:bg-black/50 open:grid"
      onCancel={(e) => {
        e.preventDefault()
        onClose(false)
      }}
      onClose={(e) => !e.currentTarget.open && onClose(false)}
    >
      {success && (
        <button
          type="button"
          aria-label="Close"
          className="absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-soft hover:text-ink"
          onClick={() => onClose(true)}
        >
          <Icon name="close" size={20} />
        </button>
      )}
      <span className={`grid size-14 place-items-center rounded-full ${tone}`}>
        <Icon name={question ? (question.icon ?? (question.danger ? 'trash' : 'bell')) : 'check'} size={26} />
      </span>
      <div className="grid gap-1.5">
        <h2 id={`${id}-title`} className="wrap-anywhere">
          {title}
        </h2>
        {text && (
          <p id={`${id}-text`} className="text-muted">
            {text}
          </p>
        )}
      </div>
      {question && (
        <div className="grid w-full grid-cols-2 gap-2.5">
          <button type="button" className="btn btn-plain" onClick={() => onClose(false)}>
            Go back
          </button>
          <button
            type="button"
            className={`btn ${question.danger ? 'btn-danger-main' : 'btn-main'}`}
            onClick={() => onClose(true)}
          >
            {question.yes}
          </button>
        </div>
      )}
    </dialog>
  )
}

export default ModalProvider
