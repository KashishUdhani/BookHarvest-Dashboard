import { useState } from 'react'
import { GRADE_SPANS, calculateMaterials } from '../lib/calc.js'
import { SAMPLE_BOOKS, catalogCategories, filterBooks } from '../data/catalog.js'

const gradeLabel = Object.fromEntries(GRADE_SPANS.map((span) => [span.key, span.label]))

// Read-only title browser. The hackathon catalog searched and filtered books
// and opened a detail view; this keeps that flow and points it at grade spans
// used by Books on Break. Nothing here is an order.
export default function BookCatalog({ initialGrade = '', partner = null, onBack }) {
  const [query, setQuery] = useState('')
  const [gradeSpan, setGradeSpan] = useState(initialGrade || '')
  const [category, setCategory] = useState('')
  const [selectedId, setSelectedId] = useState(null)



  const categories = catalogCategories(SAMPLE_BOOKS)
  const books = filterBooks(SAMPLE_BOOKS, { query, gradeSpan, category })
  const selected = books.find((book) => book.id === selectedId) || books[0] || null
  const materials = partner ? calculateMaterials(partner) : null
  const span = materials?.gradeSpans.find((item) => item.key === gradeSpan)

  return (
    <div className="catalog">
      <div className="card catalog__intro">
        <div className="card__head">
          <h3>Book catalog</h3>
          {onBack && (
            <button type="button" className="btn btn--tiny btn--ghost" onClick={onBack}>
              Back
            </button>
          )}
        </div>
        <p className="muted small">Sample titles for preview</p>
        {partner && span && (
          <p className="muted">
            <strong>{partner.orgName}</strong>
            {' '}has {span.students} students in {span.label}.
          </p>
        )}
        <div className="catalog__filters">
          <label className="field">
            <span>Search</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Title, author, or description"
            />
          </label>
          <label className="field">
            <span>Grade span</span>
            <select value={gradeSpan} onChange={(e) => setGradeSpan(e.target.value)}>
              <option value="">All grade spans</option>
              {GRADE_SPANS.map((item) => (
                <option key={item.key} value={item.key}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="catalog__layout">
        <div className="card">
          <h3>Titles ({books.length})</h3>
          {books.length === 0 ? (
            <div className="muted empty">No matches. Try another title or filter.</div>
          ) : (
            <div className="book-list">
              {books.map((book) => (
                <button
                  type="button"
                  key={book.id}
                  className={selected?.id === book.id ? 'book-card is-selected' : 'book-card'}
                  onClick={() => setSelectedId(book.id)}
                >
                  <strong>{book.title}</strong>
                  <span className="muted">{book.author}</span>
                  <span className="book-card__meta">
                    {gradeLabel[book.gradeSpan] || book.gradeSpan} · {book.category}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          {!selected ? (
            <div className="muted empty">Select a title to read the sample description.</div>
          ) : (
            <div>

              <h3>{selected.title}</h3>
              <p className="muted">{selected.author}</p>
              <p>
                {gradeLabel[selected.gradeSpan] || selected.gradeSpan} · {selected.category}
              </p>
              <p>{selected.description}</p>

            </div>
          )}
        </div>
      </div>
    </div>
  )
}
