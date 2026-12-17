import {useState} from 'react'
import {GRADE_SPANS,calculateMaterials,parseStudentCount} from '../lib/calc.js'
import MaterialsSummary from './MaterialsSummary'

export function SurveyForm({ partner, onUpdatePartner }) {
  const [comment, setComment] = useState(partner.surveyComment || '')
  const [error, setError] = useState('')

  function submit(e) {
    e.preventDefault()
    setError('')
    try {
      if (!comment.trim()) return setError("Enter a comment first.")
      if (!onUpdatePartner(partner.id, {
        surveyComment: comment.trim(),
        surveySubmittedAt: new Date().toISOString(),
      }, { advance: true })) setError("Unable to save your feedback.")
    } catch (err) {
      console.error(err)
      setError('Could not save the survey. Nothing was submitted.')
    }
  }

  return (
    <form onSubmit={submit}>
      <h3>Satisfaction survey</h3>

      <label className="field">
        <span>How did the program go?</span>
        <textarea required rows={4} value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      {error && <p className="field__error" role="alert">{error}</p>}
      <button className="btn" type="submit">Submit survey</button>
    </form>
  )
}

export function EnrollmentForm({ partner, onUpdatePartner, onBrowseSpan }) {
  const [sites, setSites] = useState(
    partner.sites.length > 0
      ? partner.sites
      : [{ name: '', address: '', enrollment: { pk1: 0, g23: 0, g45: 0 } }],
  )
  const [draftMessage, setDraftMessage] = useState('')
  const [countError, setCountError] = useState('')

  function updateSite(i, patch) {
    setDraftMessage("")
    setSites((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)))
  }
  function updateEnrollment(i, key, value) {
    setDraftMessage("")
    const parsed = parseStudentCount(value === '' ? 0 : value)
    setCountError(parsed.invalid ? 'Student counts must be whole numbers, 0 or higher. An invalid entry is kept as 0.' : '')
    setSites((prev) =>
      prev.map((s, idx) =>
        idx === i ? { ...s, enrollment: { ...s.enrollment, [key]: parsed.count } } : s,
      ),
    )
  }
  function addSite() {
    setDraftMessage("")
    setSites((prev) => [...prev, { name: '', address: '', enrollment: { pk1: 0, g23: 0, g45: 0 } }])
  }
  function removeSite(i) {
    setDraftMessage("")
    setSites((prev) => prev.filter((_, idx) => idx !== i))
  }

  function save(advance) {
    if (advance && (sites.some(s=>!s.name.trim() || !s.address.trim() || !calculateMaterials({sites:[s]}).totalStudents) || calculateMaterials({sites}).warnings.length)) {
      setCountError('Enter a site name, mailing address and at least one valid grade count for each site.')
      return
    }
    if (!onUpdatePartner(partner.id, { sites }, { advance })) return
    if (advance) {
      setDraftMessage('')
      return
    }
    setDraftMessage('Enrollment draft saved.')
  }

  // Live preview so the partner (and staff) see materials update as they type.
  const previewPartner = { ...partner, sites }

  return (
    <div>
      <h3>Enrollment</h3>
      <p className="muted">
        Enter student counts by grade span for each site.
      </p>

      {sites.map((site, i) => (
        <div key={i} className="site-editor">
          <div className="site-editor__head">
            <strong>Site {i + 1}</strong>
            {sites.length > 1 && (
              <button className="btn btn--tiny btn--ghost" onClick={() => removeSite(i)}>remove</button>
            )}
          </div>
          <label className="field">
            <span>Site name</span>
            <input value={site.name} onChange={(e) => updateSite(i, { name: e.target.value })} />
          </label>
          <label className="field">
            <span>Mailing address</span>
            <input value={site.address} onChange={(e) => updateSite(i, { address: e.target.value })} />
          </label>
          <div className="grade-inputs">
            {GRADE_SPANS.map((gs) => (
              <label key={gs.key} className="field field--num">
                <span>{gs.label}</span>
                <input
                  type="number"
                  min="0"
                  value={site.enrollment[gs.key]}
                  onChange={(e) => updateEnrollment(i, gs.key, e.target.value)}
                />
              </label>
            ))}
          </div>
        </div>
      ))}

      <button className="btn btn--ghost btn--tiny" onClick={addSite}>+ Add another site</button>

      {countError && <p className="note note--warn" role="alert">{countError}</p>}

      <h4>Estimated materials</h4>
      <MaterialsSummary partner={previewPartner} onBrowseSpan={grade=>{if(onUpdatePartner(partner.id,{sites},{advance:false}))onBrowseSpan(grade)}} />

      {draftMessage && <p className="note note--ok" role="status">{draftMessage}</p>}

      <div className="btn-row" style={{ marginTop: '1rem' }}>
        <button type="button" className="btn btn--ghost" onClick={() => save(false)}>Save draft</button>
        <button type="button" className="btn" onClick={() => save(true)}>Submit enrollment</button>
      </div>
    </div>
  )
}
