import { calculateMaterials } from '../lib/calc.js'

// Shows the OUTPUT of the calculation engine for a partner: total books,
// per-grade-span boxes, backpacks, inserts, event boxes — plus any validation
// warnings and the assumptions that still need Book Harvest's confirmation.
export default function MaterialsSummary({ partner, onBrowseSpan }) {
  const m = calculateMaterials(partner)

  if (m.totalStudents === 0) {
    return (
      <div className="muted">
        Enter enrollment to see estimated quantities.
      </div>
    )
  }

  return (
    <div className="materials">
      <div className="stat-grid">
        <Stat label="Total students" value={m.totalStudents} />
        <Stat label="Books / student" value={m.booksPerStudent} />
        <Stat label="Total books" value={m.totalBooks.toLocaleString()} highlight />
        <Stat label="Sites" value={m.numSites} />
        <Stat label="String backpacks" value={m.backpacks} />
        <Stat label="Backpack inserts" value={m.backpackInserts} />
        <Stat label="Event boxes" value={m.eventBoxes} />
        <Stat label="Extras / site" value={m.extrasPerSite} />
      </div>

      <h4>Estimated boxes by grade span</h4>
      <table className="mini-table">
        <thead>
          <tr><th>Grade span</th><th>Students</th><th>Box</th></tr>
        </thead>
        <tbody>
          {m.gradeSpans.map((gs) => (
            <tr key={gs.key}>
              <td>{gs.label}</td>
              <td>{gs.students}</td>
              <td>
                <span className="cell-with-action">
                  {gs.box ? gs.box : <span className="muted">none</span>}
                  {onBrowseSpan && (
                    <button type="button" className="btn btn--tiny btn--ghost" onClick={() => onBrowseSpan(gs.key)}>
                      View titles
                    </button>
                  )}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {m.warnings.length > 0 && (
        <div className="note note--warn">
          <strong>Needs attention</strong>
          <ul>{m.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
        </div>
      )}

      <details className="assumptions">
        <summary>How box sizes are estimated</summary>
        <ul>{m.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
      </details>
    </div>
  )
}

function Stat({ label, value, highlight }) {
  return (
    <div className={`stat ${highlight ? 'stat--highlight' : ''}`}>
      <div className="stat__value">{value}</div>
      <div className="stat__label">{label}</div>
    </div>
  )
}
