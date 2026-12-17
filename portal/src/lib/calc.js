// ===========================================================================
// BOOK / MATERIALS CALCULATION ENGINE
// ===========================================================================
//
// This is the single biggest automation win: replacing manual spreadsheet math
// with one function. It turns "how many students per grade span, per site" into
// "how many books, boxes, backpacks, inserts, and event boxes to ship."
//
// The rules below are taken DIRECTLY from the Summer Books on Break process
// document. A few of them are ambiguous in the source doc — those are marked
// with `CONFIRM:` and collected into the `assumptions` array so Book Harvest
// can verify them. DO NOT treat the ambiguous numbers as final.
//
// Grade spans (from the doc): PK-1, 2-3, 4-5.
// ---------------------------------------------------------------------------

export const GRADE_SPANS = [
  { key: 'pk1', label: 'PK–1' },
  { key: 'g23', label: '2–3' },
  { key: 'g45', label: '4–5' },
]

// CONFIRM: The doc says a grade span ships as a "box of 40 books (one copy of
// each of 40 titles)" OR a "box of 20 books (one copy of each of 20 titles),"
// but it does NOT state the student-count threshold that decides 40 vs 20.
// This is a placeholder threshold so the engine produces something; Book
// Harvest must confirm the real rule.
const BOX_40_THRESHOLD = 20 // students in a grade span at/above this -> 40-title box

// The "minimum 4 students per grade band" rule: a grade band may have 0
// students, or 4+, but not 1–3.
const MIN_BAND = 4

// Whole-number student counts only. Blank means "not entered" (0, valid).
// Negative numbers, fractions, and other non-integers are invalid and count as 0
// so a bad cell cannot reduce a shipment.
export function parseStudentCount(raw) {
  if (raw === '' || raw === null || raw === undefined) return { count: 0, invalid: false }
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim())
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) return { count: 0, invalid: true }
  return { count: n, invalid: false }
}

function siteCounts(site) {
  const counts = {}
  const invalidLabels = []
  for (const gs of GRADE_SPANS) {
    const parsed = parseStudentCount(site?.enrollment?.[gs.key])
    counts[gs.key] = parsed.count
    if (parsed.invalid) invalidLabels.push(gs.label)
  }
  const total = GRADE_SPANS.reduce((sum, gs) => sum + counts[gs.key], 0)
  return { counts, invalidLabels, total }
}

// Decide the box type for a grade span given how many students are in it.
// Returns null (no box), '20-title', or '40-title'.
function boxTypeForSpan(students) {
  if (students <= 0) return null
  return students >= BOX_40_THRESHOLD ? '40-title' : '20-title'
}

export function calculateMaterials(partner) {
  const sites = partner?.sites || []
  const warnings = []
  const assumptions = [
    `Estimated box size is 20 titles for 1–${BOX_40_THRESHOLD - 1} students and 40 titles for ${BOX_40_THRESHOLD} or more.`,
  ]

  const parsedSites = sites.map((site) => ({ site, ...siteCounts(site) }))

  // --- Per-band validation (minimum 4 students per band) ---
  parsedSites.forEach(({ site, counts, invalidLabels }) => {
    if (invalidLabels.length > 0) {
      warnings.push(
        `${site.name || 'Unnamed site'} — enrollment for ${invalidLabels.join(', ')} ` +
          'must be a whole number, 0 or higher. Invalid values were treated as 0.',
      )
    }
    GRADE_SPANS.forEach((gs) => {
      const n = counts[gs.key]
      if (n > 0 && n < MIN_BAND) {
        warnings.push(
          `${site.name || 'Unnamed site'} — grade band ${gs.label} has ${n} student(s). ` +
            `Each band must have 0 or at least ${MIN_BAND}.`,
        )
      }
    })
  })

  // --- Totals ---
  const totalStudents = parsedSites.reduce((sum, s) => sum + s.total, 0)
  const numSites = sites.length

  // Books per student: 10 normally; 10.5 for partners serving 1000+ students.
  // (The doc: "We aren't calculating x 11 for summer." and "For partners serving
  // 1000 students or more we will calculate a minimum of 10.5 books per student.")
  const isLargePartner = totalStudents >= 1000
  const booksPerStudent = isLargePartner ? 10.5 : 10
  const totalBooks = Math.ceil(totalStudents * booksPerStudent)

  // Extras per site: 3 normally, 5 for large partners (1000+).
  const extrasPerSite = isLargePartner ? 5 : 3

  // String backpacks: one per student, plus the per-site extras.
  const backpacks = totalStudents + extrasPerSite * numSites
  // Backpack inserts: same count (one per backpack), plus the per-site extras.
  const backpackInserts = totalStudents + extrasPerSite * numSites

  // Event boxes: 1 per site. Each contains 1 "Welcome" poster, 1 "Countdown"
  // poster, and 5 plastic tablecloths.
  const eventBoxes = numSites

  // --- Grade-span box breakdown (aggregated across all sites) ---
  // CONFIRM: whether boxes are counted per-site or per-partner. This prototype
  // aggregates per grade span across the whole partner.
  assumptions.push(
    'Each grade span combines enrollment across all sites.',
  )
  const gradeSpans = GRADE_SPANS.map((gs) => {
    const students = parsedSites.reduce((sum, s) => sum + s.counts[gs.key], 0)
    return {
      key: gs.key,
      label: gs.label,
      students,
      box: boxTypeForSpan(students),
    }
  })

  const perSite = parsedSites.map(({ site, counts, total }) => ({
    name: site.name,
    address: site.address,
    students: total,
    enrollment: counts,
  }))

  return {
    totalStudents,
    numSites,
    isLargePartner,
    booksPerStudent,
    totalBooks,
    extrasPerSite,
    backpacks,
    backpackInserts,
    eventBoxes,
    gradeSpans,
    perSite,
    warnings,
    assumptions,
  }
}
