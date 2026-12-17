import {Buffer} from 'node:buffer'
import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateMaterials, parseStudentCount } from './calc.js'
import { filterBooks, SAMPLE_BOOKS } from '../data/catalog.js'
import { parseEmail, parseOptionalWholeNumber, splitContactName } from './forms.js'
import { buildExportBundle, buildPartnerRecord, renderDocx, renderPdf } from './partnerDocument.js'

const generatedAt = '2026-12-13T15:00:00.000Z'

function partner(overrides = {}) {
  return {
    id: 'p-test',
    orgName: 'Hopewell Faith Partners',
    contactName: '',
    email: '',
    stage: 'interest',
    sites: [],
    ...overrides,
  }
}

test('student counts reject blanks as zero and reject invalid numbers', () => {
  assert.deepEqual(parseStudentCount(''), { count: 0, invalid: false })
  assert.deepEqual(parseStudentCount(null), { count: 0, invalid: false })
  assert.deepEqual(parseStudentCount(0), { count: 0, invalid: false })
  assert.deepEqual(parseStudentCount('12'), { count: 12, invalid: false })
  assert.deepEqual(parseStudentCount(-3), { count: 0, invalid: true })
  assert.deepEqual(parseStudentCount(2.5), { count: 0, invalid: true })
  assert.deepEqual(parseStudentCount('nope'), { count: 0, invalid: true })
})

test('a partner with no enrollment produces an empty shipment', () => {
  const materials = calculateMaterials(partner())
  assert.equal(materials.totalStudents, 0)
  assert.equal(materials.totalBooks, 0)
  assert.equal(materials.backpacks, 0)
  assert.equal(materials.eventBoxes, 0)
  assert.deepEqual(materials.gradeSpans.map((span) => span.box), [null, null, null])
  assert.equal(materials.warnings.length, 0)
})

test('standard partners use 10 books per student and a 20-student box threshold', () => {
  const materials = calculateMaterials(partner({
    sites: [
      { name: 'Main', address: '1 Main', enrollment: { pk1: 42, g23: 38, g45: 30 } },
      { name: 'Annex', address: '2 Annex', enrollment: { pk1: 18, g23: 22, g45: 16 } },
    ],
  }))
  assert.equal(materials.totalStudents, 166)
  assert.equal(materials.booksPerStudent, 10)
  assert.equal(materials.totalBooks, 1660)
  assert.equal(materials.extrasPerSite, 3)
  assert.equal(materials.backpacks, 172)
  assert.equal(materials.eventBoxes, 2)
  assert.deepEqual(materials.gradeSpans.map((span) => span.box), ['40-title', '40-title', '40-title'])
})

test('19 students in a span stay on the 20-title box and 1–3 students warn', () => {
  const materials = calculateMaterials(partner({
    sites: [{ name: 'Small', enrollment: { pk1: 19, g23: 2, g45: 0 } }],
  }))
  assert.equal(materials.gradeSpans[0].box, '20-title')
  assert.equal(materials.gradeSpans[1].box, '20-title')
  assert.equal(materials.gradeSpans[2].box, null)
  assert.equal(materials.warnings.length, 1)
  assert.match(materials.warnings[0], /at least 4/)
})

test('1,000 or more students use 10.5 books and 5 extras per site', () => {
  const materials = calculateMaterials(partner({
    sites: [
      { name: 'North', enrollment: { pk1: 110, g23: 130, g45: 120 } },
      { name: 'South', enrollment: { pk1: 140, g23: 150, g45: 135 } },
      { name: 'East', enrollment: { pk1: 95, g23: 100, g45: 90 } },
      { name: 'West', enrollment: { pk1: 80, g23: 85, g45: 70 } },
    ],
  }))
  assert.equal(materials.totalStudents, 1305)
  assert.equal(materials.isLargePartner, true)
  assert.equal(materials.booksPerStudent, 10.5)
  assert.equal(materials.totalBooks, 13703)
  assert.equal(materials.extrasPerSite, 5)
  assert.equal(materials.backpacks, 1325)
  assert.equal(materials.eventBoxes, 4)
})

test('negative and fractional enrollment cannot reduce the shipment', () => {
  const materials = calculateMaterials(partner({
    sites: [{ name: 'Odd', enrollment: { pk1: -8, g23: 4.5, g45: 8 } }],
  }))
  assert.equal(materials.totalStudents, 8)
  assert.equal(materials.totalBooks, 80)
  assert.equal(materials.warnings.length, 1)
  assert.match(materials.warnings[0], /PK–1, 2–3/)
})

test('agreement field helpers', () => {
  assert.equal(parseEmail('').error.length > 0, true)
  assert.equal(parseEmail('not-an-email').error.length > 0, true)
  assert.equal(parseEmail('  dana@school.example  ').value, 'dana@school.example')
  assert.deepEqual(parseOptionalWholeNumber(''), { value: null, error: '' })
  assert.equal(parseOptionalWholeNumber(-1).error.length > 0, true)
  assert.equal(parseOptionalWholeNumber('3').value, 3)
  assert.deepEqual(splitContactName('Dana Whitfield'), { first: 'Dana', last: 'Whitfield' })
  assert.deepEqual(splitContactName(''), { first: '', last: '' })
})

test('catalog search and filters use the sample list only', () => {
  assert.equal(SAMPLE_BOOKS.every((book) => book.sample === true), true)
  assert.equal(filterBooks(SAMPLE_BOOKS, { gradeSpan: 'pk1' }).length, 3)
  assert.equal(filterBooks(SAMPLE_BOOKS, { category: 'Chapter book', query: 'radio' }).length, 1)
  assert.equal(filterBooks(SAMPLE_BOOKS, { query: 'does-not-exist' }).length, 0)
  assert.equal(SAMPLE_BOOKS.some((book) => book.price != null || book.inventory != null), false)
})

test('a short record with missing fields does not print blanks as undefined', () => {
  const record = buildPartnerRecord(partner(), { includeNotes: true, includeAssumptions: true })
  const values = [...record.organization, ...record.agreement, ...record.survey].map((item) => item.value)
  assert.equal(values.some((value) => value == null || value === '' || String(value).includes('undefined')), false)
  assert.equal(record.sites.length, 0)
  assert.equal(record.notes.length, 0)
  assert.ok(record.assumptions.length > 0)
})

test('staff notes stay out of a partner export and a partner cannot export the whole list', () => {
  const withNote = partner({
    notes: [{ id: 'n1', body: 'Internal only', author: 'Staff', createdAt: generatedAt }],
  })
  const partnerCopy = buildPartnerRecord(withNote, { includeNotes: false })
  assert.equal(partnerCopy.notes, null)
  assert.throws(() => buildExportBundle([withNote, partner()], { audience: 'partner', generatedAt }))
  assert.throws(() => buildExportBundle([withNote], { audience: 'partner', includeNotes: true, generatedAt }))
  const staffCopy = buildExportBundle([withNote], { audience: 'staff', includeNotes: true, generatedAt })
  assert.equal(staffCopy.records[0].notes[0].body, 'Internal only')
  assert.equal(staffCopy.records[0].notes[0].createdAt, 'December 13, 2026')
})

test('pdf and word files are created for short, long, missing, and multi-partner records', async () => {
  const shortRecord = partner()
  const missingRecord = partner({
    id: 'p-missing',
    orgName: 'Sunrise Community Center',
    contactName: 'Tomeka Banks',
    email: 'tbanks@sunrisecc.example.org',
    phone: '',
    stage: 'agreement_info',
  })
  const longRecord = partner({
    id: 'p-long',
    orgName: 'Unity Charter Network',
    contactName: 'Priya Natarajan',
    email: 'pnatarajan@unitycharter.example.org',
    phone: '(919) 555-0199',
    signerTitle: 'Network Director',
    estimatedSites: 4,
    estimatedStudents: 1300,
    preferredDeliveryDate: '2026-06-01',
    agreementSubmittedAt: generatedAt,
    stage: 'logistics',
    notes: [{ id: 'n2', body: 'Four sites, confirm the west campus dock.', author: 'Staff', createdAt: generatedAt }],
    sites: [
      { name: 'Unity North', address: '1 North Ave, Cary, NC 27513', enrollment: { pk1: 110, g23: 130, g45: 120 } },
      { name: 'Unity South', address: '2 South Ave, Cary, NC 27518', enrollment: { pk1: 140, g23: 150, g45: 135 } },
      { name: 'Unity East', address: '3 East Ave, Cary, NC 27511', enrollment: { pk1: 95, g23: 100, g45: 90 } },
      { name: 'Unity West', address: '4 West Ave, Cary, NC 27513', enrollment: { pk1: 80, g23: 85, g45: 70 } },
    ],
  })

  const cases = [
    buildExportBundle([shortRecord], { audience: 'partner', generatedAt }),
    buildExportBundle([missingRecord], { audience: 'partner', generatedAt }),
    buildExportBundle([longRecord], { audience: 'staff', includeNotes: true, generatedAt }),
    buildExportBundle([shortRecord, missingRecord, longRecord], { audience: 'staff', includeNotes: true, generatedAt }),
  ]

  const shortPdf = Buffer.from(renderPdf(cases[0]))
  const longPdf = Buffer.from(renderPdf(cases[2]))
  assert.equal(shortPdf.subarray(0, 4).toString(), '%PDF')
  assert.equal(longPdf.subarray(0, 4).toString(), '%PDF')
  assert.ok(longPdf.length > shortPdf.length)
  assert.match(longPdf.toString('latin1'), /Unity Charter Network/)
  assert.match(longPdf.toString('latin1'), /4 West Ave/)
  assert.match(shortPdf.toString('latin1'), /Hopewell Faith Partners/)
  assert.match(shortPdf.toString('latin1'), /Not provided/)
  assert.equal(shortPdf.toString('latin1').includes('Internal only'), false)

  const docx = Buffer.from(await renderDocx(cases[3]))
  assert.equal(docx.subarray(0, 2).toString(), 'PK')
  assert.ok(docx.length > 1000)
  const single = Buffer.from(await renderDocx(cases[0]))
  assert.ok(docx.length > single.length)
})
