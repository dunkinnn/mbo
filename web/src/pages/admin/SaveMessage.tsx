type Props = { error: string; dirty: boolean; className?: string }

function SaveMessage({ error, dirty, className = '' }: Props) {
  return (
    <p id="save-message" className={`empty:hidden ${error ? 'admin-error' : 'text-muted'} ${className}`}>
      {error || (dirty && 'Changes not saved yet')}
    </p>
  )
}

export default SaveMessage
