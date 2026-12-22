import { useId, type ComponentProps } from 'react'

type Props = ComponentProps<'input'> & {
  label: string
  // Shown in brackets after the label, such as required or optional.
  hint?: string
  help?: string
  error?: string | false
}

function Field({ label, hint, help, error, ...input }: Props) {
  const id = useId()

  return (
    <div className="field">
      <label htmlFor={id}>
        {label} {hint && <span>({hint})</span>}
      </label>
      <input
        id={id}
        type="text"
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-help ${id}-error`}
        {...input}
      />
      {help && (
        <span id={`${id}-help`} className="field-help">
          {help}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          Error: {error}
        </span>
      )}
    </div>
  )
}

export default Field
