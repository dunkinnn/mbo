// Opens in a new tab so nobody loses their place in the form.
function AgreeNote({ action }: { action: string }) {
  return (
    <p className="book-hint">
      By {action} you agree to our{' '}
      <a href="/terms" target="_blank">
        terms<span className="visually-hidden"> (opens in a new tab)</span>
      </a>{' '}
      and{' '}
      <a href="/privacy" target="_blank">
        privacy policy<span className="visually-hidden"> (opens in a new tab)</span>
      </a>
      .
    </p>
  )
}

export default AgreeNote
