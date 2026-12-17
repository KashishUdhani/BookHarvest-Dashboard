// ---------------------------------------------------------------------------
// SAMPLE BOOK CATALOG
//
// Adapted from the Harvest Reach hackathon catalog (search, grade/age filter,
// category filter, detail view). That app is a donation-and-delivery prototype
// and is a different product from Books on Break. This file keeps the browsing
// model and drops donations, drivers, credits, and checkout.
//
// Books on Break ships predetermined title boxes (20 or 40 titles per grade
// span). Book Harvest has not supplied those lists. Every record below is
// fictional sample data for development and the December 17 demonstration.
// There are no prices and no inventory counts, because those were not provided.
// ---------------------------------------------------------------------------

export const SAMPLE_BOOKS = [
  {
    id: 'sample-pk1-01',
    title: 'The Green Wagon',
    author: 'A. Lane',
    gradeSpan: 'pk1',
    category: 'Picture book',
    description: 'A wagon of books stops at every porch on one street.',
    sample: true,
  },
  {
    id: 'sample-pk1-02',
    title: 'Moon Soup',
    author: 'R. Pell',
    gradeSpan: 'pk1',
    category: 'Picture book',
    description: 'Two cousins cook a glowing soup and invite the neighbors.',
    sample: true,
  },
  {
    id: 'sample-pk1-03',
    title: 'Hats for the Rain',
    author: 'N. Okonkwo',
    gradeSpan: 'pk1',
    category: 'Early reader',
    description: 'A short early reader about sharing hats on a wet walk to school.',
    sample: true,
  },
  {
    id: 'sample-g23-01',
    title: 'The Map in the Library',
    author: 'S. Cho',
    gradeSpan: 'g23',
    category: 'Early reader',
    description: 'A class follows a paper map through their own school.',
    sample: true,
  },
  {
    id: 'sample-g23-02',
    title: 'Bicycle Sunday',
    author: 'M. Alvarez',
    gradeSpan: 'g23',
    category: 'Chapter book',
    description: 'Three Saturdays of a neighborhood bike parade.',
    sample: true,
  },
  {
    id: 'sample-g23-03',
    title: 'Seeds in a Pocket',
    author: 'L. Hart',
    gradeSpan: 'g23',
    category: 'Chapter book',
    description: 'A student garden and the notes the class keeps.',
    sample: true,
  },
  {
    id: 'sample-g45-01',
    title: 'Radio Summer',
    author: 'J. Brooks',
    gradeSpan: 'g45',
    category: 'Chapter book',
    description: 'Friends run a one-week radio show from a front porch.',
    sample: true,
  },
  {
    id: 'sample-g45-02',
    title: 'The Night Bridge',
    author: 'K. Mensah',
    gradeSpan: 'g45',
    category: 'Chapter book',
    description: 'A mystery about a footbridge that only appears after dark.',
    sample: true,
  },
  {
    id: 'sample-g45-03',
    title: 'Field Notes from Room 12',
    author: 'P. Ibarra',
    gradeSpan: 'g45',
    category: 'Early reader',
    description: 'Short observational pieces written as a classroom journal.',
    sample: true,
  },
]

export function filterBooks(books, { query = '', gradeSpan = '', category = '' } = {}) {
  const q = String(query || '').trim().toLowerCase()
  return (books || []).filter((book) => {
    if (gradeSpan && book.gradeSpan !== gradeSpan) return false
    if (category && book.category !== category) return false
    if (!q) return true
    return [book.title, book.author, book.description, book.category]
      .some((value) => String(value || '').toLowerCase().includes(q))
  })
}

export function catalogCategories(books) {
  return [...new Set((books || []).map((book) => book.category).filter(Boolean))].sort()
}
