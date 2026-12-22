type Props = { error: string; saved: string; dirty: boolean; className?: string }

function SaveMessage({ error, saved, dirty, className = '' }: Props) {
  const tone = error ? 'admin-error' : dirty ? 'text-muted' : 'admin-saved'

  return (
    <p id="save-message" className={`empty:hidden ${tone} ${className}`}>
      {error || (dirty ? 'Changes not saved yet' : saved)}
    </p>
  )
}

export default SaveMessage
