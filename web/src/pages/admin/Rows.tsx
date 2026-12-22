// Shows label and value pairs, and skips the empty ones.
function Rows({ rows }: { rows: [string, string | null][] }) {
  return (
    <dl className="rows">
      {rows.map(
        ([label, value]) =>
          value && (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ),
      )}
    </dl>
  )
}

export default Rows
