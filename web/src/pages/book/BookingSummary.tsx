type Props = {
  rows: [label: string, value: string][]
  totalLabel: string
  total: string
  deposit: [label: string, value: string]
}

function BookingSummary({ rows, totalLabel, total, deposit }: Props) {
  return (
    <aside className="book-aside" aria-label="Booking summary">
      <div className="book-summary">
        <strong>Your booking</strong>
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="book-summary-total" aria-live="polite">
          <span>{totalLabel}</span>
          <span className="display">{total}</span>
        </div>
        <div className="book-summary-deposit">
          <span>{deposit[0]}</span>
          <strong>{deposit[1]}</strong>
        </div>
      </div>
      <div className="book-how">
        <strong>How it works</strong>
        <ol>
          <li>Send your request, no payment yet.</li>
          <li>MBO checks your mains and sides and confirms by email.</li>
          <li>Pay the deposit by PayID. No fees.</li>
        </ol>
      </div>
    </aside>
  )
}

export default BookingSummary
