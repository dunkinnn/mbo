// Shows label and value pairs, and skips the empty ones.
function Rows({ rows }: { rows: [string, string | null][] }) {
  return (
    <dl className="grid">
      {rows.map(
        ([label, value]) =>
          value && (
            <div key={label} className="flex justify-between gap-4 border-t border-line py-2.5 last:pb-0">
              <dt className="max-w-1/2 flex-none text-muted">{label}</dt>
              <dd className="text-right font-medium wrap-anywhere whitespace-pre-line">{value}</dd>
            </div>
          ),
      )}
    </dl>
  )
}

export default Rows
