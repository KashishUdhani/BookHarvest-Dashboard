import { useState } from 'react'

// One-click PDF and Word downloads. `audience` is the authorization check:
// partners can export only the single record passed in, and never staff notes.
export default function ExportButtons({
  partners,
  audience,
  includeNotes = false,
  pdfLabel = 'Export PDF',
  wordLabel = 'Export Word',
}) {
  const [state, setState] = useState('idle')
  const [message, setMessage] = useState('')
  const disabled = state === 'working' || !partners || partners.length === 0

  async function run(format) {
    setState('working')
    setMessage('')
    try {
      const { downloadExport } = await import('../lib/partnerDocument.js')
      const filename = await downloadExport(partners, { format, audience, includeNotes })
      setState('done')
      setMessage(`Downloaded ${filename}`)
    } catch (err) {
      console.error('Export failed:', err)
      setState('error')
      setMessage(err.message || 'Could not create that document.')
    }
  }

  return (
    <div className="export-buttons">
      <div className="btn-row">
        <button type="button" className="btn btn--tiny" onClick={() => run('pdf')} disabled={disabled}>
          {state === 'working' ? 'Preparing…' : pdfLabel}
        </button>
        <button type="button" className="btn btn--tiny btn--ghost" onClick={() => run('docx')} disabled={disabled}>
          {wordLabel}
        </button>
      </div>
      {message && (
        <p className={state === 'error' ? 'note note--warn' : 'note note--ok'} role="status">
          {message}
        </p>
      )}
    </div>
  )
}
