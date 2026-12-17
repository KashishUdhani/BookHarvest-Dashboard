// Partner-record export. One structured record feeds both PDF and Word so the
// two formats stay aligned. Generation runs in the browser from data the user
// is already allowed to see. Staff notes are omitted unless the caller is staff.

import { jsPDF } from 'jspdf'
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'
import { calculateMaterials } from './calc.js'
import { stageById } from './pipeline.js'

const GREEN = '1A4A2E'
const INK = '212B25'
const MUTED = '5F6D64'
const LINE = 'E3E7E2'
const PDF_GREEN = [26, 74, 46]
const PDF_INK = [33, 43, 37]
const PDF_MUTED = [95, 109, 100]

function provided(value) {
  const text = value == null ? '' : String(value).trim()
  return text || 'Not provided'
}

export function slugifyOrgName(name) {
  const slug = String(name || 'partner')
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return slug || 'partner'
}

export function formatExportDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Not provided'
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]
  return `${months[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`
}

function linesFromPairs(pairs) {
  return pairs.map(([label, value]) => ({ label, value: provided(value) }))
}

export function buildPartnerRecord(partner, { includeNotes = false, includeAssumptions = false } = {}) {
  const source = partner || {}
  const materials = calculateMaterials(source)
  const stage = stageById(source.stage)

  const notes = (source.notes || [])
    .filter((note) => note && String(note.body || '').trim())
    .map((note) => ({
      body: String(note.body).trim(),
      author: provided(note.author),
      createdAt: formatExportDate(note.createdAt),
    }))

  return {
    orgName: provided(source.orgName),
    filenameSlug: slugifyOrgName(source.orgName),
    stageLabel: stage?.label || provided(source.stage),
    stageBlurb: stage?.blurb || '',
    organization: linesFromPairs([
      ['Organization', source.orgName],
      ['Primary contact', source.contactName],
      ['Email', source.email],
      ['Phone', source.phone],
      ['Pipeline stage', stage?.label || source.stage],
      ['Payment status',source.paymentStatus],
      ['Program year',source.programYear],
      ['Shipping address',source.shippingAddress],
    ]),
    agreement: linesFromPairs([
      ['Signer title', source.signerTitle],
      ['Estimated sites', source.estimatedSites],
      ['Estimated students', source.estimatedStudents],
      ['Preferred delivery date', source.preferredDeliveryDate],
      ['Agreement info submitted', source.agreementSubmittedAt ? formatExportDate(source.agreementSubmittedAt) : ''],
    ]),
    sites: materials.perSite.map((site) => ({
      name: provided(site.name),
      address: provided(site.address),
      pk1: site.enrollment.pk1,
      g23: site.enrollment.g23,
      g45: site.enrollment.g45,
      students: site.students,
    })),
    materials: linesFromPairs([
      ['Total students', materials.totalStudents],
      ['Books per student', materials.booksPerStudent],
      ['Total books', materials.totalBooks],
      ['Sites', materials.numSites],
      ['String backpacks', materials.backpacks],
      ['Backpack inserts', materials.backpackInserts],
      ['Event boxes', materials.eventBoxes],
      ['Extras per site', materials.extrasPerSite],
    ]),
    gradeSpans: materials.gradeSpans.map((span) => ({
      label: span.label,
      students: span.students,
      box: span.box || 'None',
    })),
    warnings: materials.warnings,
    assumptions: includeAssumptions ? materials.assumptions : null,
    survey: linesFromPairs([
      ['Survey comment', source.surveyComment],
      ['Survey submitted', source.surveySubmittedAt ? formatExportDate(source.surveySubmittedAt) : ''],
    ]),
    notes: includeNotes ? notes : null,
  }
}

export function buildExportBundle(partners, { audience, includeNotes = false, generatedAt } = {}) {
  const list = Array.isArray(partners) ? partners.filter(Boolean) : []
  if (audience !== 'staff' && audience !== 'partner') {
    throw new Error('Export requires a staff or partner audience.')
  }
  if (list.length === 0) throw new Error('There is no partner record to export.')
  if (audience === 'partner') {
    if (list.length !== 1) throw new Error('A partner can export only their own record.')
    if (includeNotes) throw new Error('Staff notes are not included in a partner export.')
  }
  const stamp = generatedAt || new Date().toISOString()
  const staffPacket = audience === 'staff'
  return {
    generatedAt: stamp,
    generatedLabel: formatExportDate(stamp),
    audience,
    records: list.map((partner) => buildPartnerRecord(partner, {
      includeNotes: staffPacket && includeNotes,
      includeAssumptions: staffPacket,
    })),
  }
}

export function exportFilename(bundle, format, generatedAt) {
  const date = String(generatedAt || bundle.generatedAt || '').slice(0, 10) || 'export'
  const ext = format === 'pdf' ? 'pdf' : 'docx'
  const base = bundle.records.length === 1
    ? `BookHarvest-${bundle.records[0].filenameSlug}-${date}`
    : `BookHarvest-all-partners-${date}`
  return `${base}.${ext}`
}

function drawPdf(bundle) {
  const doc = new jsPDF({ unit: 'pt', format: 'letter', compress: false })
  const margin = 54
  const footer = 46

  bundle.records.forEach((record, index) => {
    if (index > 0) doc.addPage()
    const pageWidth = () => doc.internal.pageSize.getWidth()
    const pageHeight = () => doc.internal.pageSize.getHeight()
    const maxWidth = pageWidth() - margin * 2
    let y = margin

    const newPage = () => {
      doc.addPage()
      y = margin
    }
    const ensure = (height) => {
      if (y + height > pageHeight() - footer) newPage()
    }
    const write = (value, { size = 11, style = 'normal', color = PDF_INK, gap = 3, indent = 0 } = {}) => {
      doc.setFont('helvetica', style)
      doc.setFontSize(size)
      doc.setTextColor(...color)
      const lines = doc.splitTextToSize(String(value), maxWidth - indent)
      const lineHeight = size + 3
      ensure(lines.length * lineHeight)
      doc.text(lines, margin + indent, y + size)
      y += lines.length * lineHeight + gap
    }
    const section = (title) => {
      y += 8
      write(title, { size: 12, style: 'bold', color: PDF_GREEN, gap: 6 })
    }
    const pairs = (items) => {
      items.forEach((item) => write(`${item.label}: ${item.value}`, { size: 10.5, gap: 2 }))
    }
    const table = (headers, rows, widths) => {
      const size = 9
      const pad = 4
      const measure = (cells) => {
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(size)
        return cells.reduce((height, cell, i) => {
          const lines = doc.splitTextToSize(String(cell), widths[i] - pad * 2)
          return Math.max(height, lines.length * (size + 2) + pad * 2)
        }, 0)
      }
      const paint = (cells, header) => {
        const height = measure(cells)
        ensure(height)
        let x = margin
        cells.forEach((cell, i) => {
          if (header) doc.setFillColor(...PDF_GREEN)
          else doc.setFillColor(255, 255, 255)
          doc.setDrawColor(227, 231, 226)
          doc.rect(x, y, widths[i], height, header ? 'F' : 'S')
          doc.setFont('helvetica', header ? 'bold' : 'normal')
          doc.setFontSize(size)
          doc.setTextColor(...(header ? [255, 255, 255] : PDF_INK))
          const lines = doc.splitTextToSize(String(cell), widths[i] - pad * 2)
          doc.text(lines, x + pad, y + pad + size)
          x += widths[i]
        })
        y += height
      }
      paint(headers, true)
      rows.forEach((row) => paint(row, false))
      y += 8
    }

    doc.setFillColor(...PDF_GREEN)
    doc.rect(0, 0, pageWidth(), 36, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(255, 255, 255)
    doc.text('Book Harvest', margin, 23)
    doc.setFont('helvetica', 'normal')
    doc.text('Books on Break', pageWidth() - margin, 23, { align: 'right' })
    y = 58

    write(record.orgName, { size: 18, style: 'bold', color: PDF_GREEN, gap: 4 })
    write(`Partner record  ·  Generated ${bundle.generatedLabel}`, { size: 10, color: PDF_MUTED, gap: 2 })
    write('Prepared from the information stored in the partner pipeline.', { size: 10, color: PDF_MUTED, gap: 4 })

    section('Organization')
    pairs(record.organization)
    if (record.stageBlurb) write(record.stageBlurb, { size: 10, color: PDF_MUTED, gap: 2 })

    section('Service agreement information')
    pairs(record.agreement)

    section('Sites and enrollment')
    if (record.sites.length === 0) {
      write('No sites submitted yet.', { size: 10.5, color: PDF_MUTED })
    } else {
      table(
        ['Site', 'Address', 'PK–1', '2–3', '4–5'],
        record.sites.map((site) => [site.name, site.address, site.pk1, site.g23, site.g45]),
        [130, 210, 54, 54, 56],
      )
    }

    section('Materials')
    write(
      'Estimates based on reported enrollment.',
      { size: 9.5, color: PDF_MUTED, gap: 6 },
    )
    table(
      ['Item', 'Count'],
      record.materials.map((item) => [item.label, item.value]),
      [360, 144],
    )
    table(
      ['Grade span', 'Students', 'Box'],
      record.gradeSpans.map((span) => [span.label, span.students, span.box]),
      [200, 152, 152],
    )

    if (record.warnings.length > 0) {
      section('Enrollment warnings')
      record.warnings.forEach((warning) => write(`• ${warning}`, { size: 10, gap: 2 }))
    }

    section('Satisfaction survey')
    pairs(record.survey)

    if (record.notes) {
      section('Staff notes')
      write('Internal. Do not send this section to the partner.', { size: 9.5, color: PDF_MUTED, gap: 4 })
      if (record.notes.length === 0) write('No staff notes.', { size: 10.5, color: PDF_MUTED })
      record.notes.forEach((note) => {
        write(note.body, { size: 10.5, gap: 1 })
        write(`${note.author}  ·  ${note.createdAt}`, { size: 9, color: PDF_MUTED, gap: 4 })
      })
    }

    if (record.assumptions) {
      section('Box size estimates')
      record.assumptions.forEach((item) => write(`• ${item}`, { size: 9, color: PDF_MUTED, gap: 2 }))
    }
  })

  const total = doc.getNumberOfPages()
  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...PDF_MUTED)
    const height = doc.internal.pageSize.getHeight()
    doc.text('Book Harvest  ·  Books on Break partner record', margin, height - 28)
    doc.text(`Page ${page} of ${total}`, doc.internal.pageSize.getWidth() - margin, height - 28, { align: 'right' })
  }

  return doc.output('arraybuffer')
}

const noBorder = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: LINE,
}
const cellBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder }

function run(text, options = {}) {
  return new TextRun({
    text: String(text),
    font: 'Calibri',
    size: options.size || 22,
    bold: Boolean(options.bold),
    color: options.color || INK,
    italics: Boolean(options.italics),
  })
}

function para(text, options = {}) {
  return new Paragraph({
    spacing: { after: options.after ?? 80 },
    children: [run(text, options)],
  })
}

function heading(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 80 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'DCEFE4', space: 1 } },
    children: [run(text, { bold: true, size: 24, color: GREEN })],
  })
}

function pairParagraphs(items) {
  return items.map((item) => new Paragraph({
    spacing: { after: 40 },
    children: [
      run(`${item.label}: `, { bold: true, size: 21 }),
      run(item.value, { size: 21 }),
    ],
  }))
}

function wordTable(headers, rows, widths) {
  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: headers.map((header, index) => new TableCell({
      width: { size: widths[index], type: WidthType.PERCENTAGE },
      borders: cellBorders,
      shading: { fill: GREEN },
      margins: { top: 60, bottom: 60, left: 80, right: 80 },
      children: [new Paragraph({ children: [run(header, { bold: true, size: 18, color: 'FFFFFF' })] })],
    })),
  })
  const body = rows.map((row) => new TableRow({
    cantSplit: true,
    children: row.map((cell, index) => new TableCell({
      width: { size: widths[index], type: WidthType.PERCENTAGE },
      borders: cellBorders,
      margins: { top: 50, bottom: 50, left: 80, right: 80 },
      children: [new Paragraph({ children: [run(cell, { size: 18 })] })],
    })),
  }))
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...body],
  })
}

function recordBlocks(record, bundle) {
  const blocks = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 60 },
      children: [run(record.orgName, { bold: true, size: 36, color: GREEN })],
    }),
    para(`Book Harvest  ·  Books on Break partner record`, { size: 20, color: GREEN, after: 40 }),
    para(`Generated ${bundle.generatedLabel}`, { size: 18, color: MUTED, italics: true, after: 80 }),
    heading('Organization'),
    ...pairParagraphs(record.organization),
  ]
  if (record.stageBlurb) blocks.push(para(record.stageBlurb, { size: 20, color: MUTED, after: 80 }))

  blocks.push(heading('Service agreement information'), ...pairParagraphs(record.agreement))
  blocks.push(heading('Sites and enrollment'))
  if (record.sites.length === 0) {
    blocks.push(para('No sites submitted yet.', { size: 21, color: MUTED }))
  } else {
    blocks.push(wordTable(
      ['Site', 'Address', 'PK–1', '2–3', '4–5'],
      record.sites.map((site) => [site.name, site.address, site.pk1, site.g23, site.g45]),
      [24, 40, 12, 12, 12],
    ))
  }

  blocks.push(
    heading('Materials'),
    para('Estimates based on reported enrollment.', {
      size: 18, color: MUTED, after: 80,
    }),
    wordTable(
      ['Item', 'Count'],
      record.materials.map((item) => [item.label, item.value]),
      [70, 30],
    ),
    new Paragraph({ spacing: { after: 120 }, children: [] }),
    wordTable(
      ['Grade span', 'Students', 'Box'],
      record.gradeSpans.map((span) => [span.label, span.students, span.box]),
      [40, 30, 30],
    ),
  )

  if (record.warnings.length > 0) {
    blocks.push(heading('Enrollment warnings'))
    record.warnings.forEach((warning) => blocks.push(para(`• ${warning}`, { size: 20 })))
  }

  blocks.push(heading('Satisfaction survey'), ...pairParagraphs(record.survey))

  if (record.notes) {
    blocks.push(
      heading('Staff notes'),
      para('Internal. Do not send this section to the partner.', { size: 18, color: MUTED }),
    )
    if (record.notes.length === 0) blocks.push(para('No staff notes.', { size: 21, color: MUTED }))
    record.notes.forEach((note) => {
      blocks.push(para(note.body, { size: 21, after: 20 }))
      blocks.push(para(`${note.author}  ·  ${note.createdAt}`, { size: 18, color: MUTED }))
    })
  }

  if (record.assumptions) {
    blocks.push(heading('Box size estimates'))
    record.assumptions.forEach((item) => blocks.push(para(`• ${item}`, { size: 18, color: MUTED })))
  }
  return blocks
}

function drawDocx(bundle) {
  const children = []
  bundle.records.forEach((record, index) => {
    if (index > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }))
    }
    children.push(...recordBlocks(record, bundle))
  })

  return new Document({
    title: bundle.records.length === 1 ? bundle.records[0].orgName : 'Book Harvest partners',
    creator: 'Book Harvest — Books on Break',
    description: 'Partner record exported from the Books on Break pipeline.',
    styles: {
      default: {
        document: {
          styles: [
            {
              id: 'Normal',
              run: { font: 'Calibri', size: 22, color: INK },
            },
          ],
        },
      },
    },
    sections: [{
      properties: {
        page: {
          margin: { top: 720, bottom: 720, left: 720, right: 720 },
        },
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.LEFT,
              children: [
                run('Book Harvest  ·  Books on Break partner record  ·  Page ', { size: 16, color: MUTED }),
                new TextRun({ children: [PageNumber.CURRENT], font: 'Calibri', size: 16, color: MUTED }),
                run(' of ', { size: 16, color: MUTED }),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Calibri', size: 16, color: MUTED }),
              ],
            }),
          ],
        }),
      },
      children,
    }],
  })
}

export function renderPdf(bundle) {
  return drawPdf(bundle)
}

export async function renderDocx(bundle) {
  const document = drawDocx(bundle)
  const blob = await Packer.toBlob(document)
  return new Uint8Array(await blob.arrayBuffer())
}

function triggerDownload(bytes, filename, type) {
  const blob = new Blob([bytes], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function downloadExport(partners, options) {
  const bundle = buildExportBundle(partners, options)
  const format = options.format === 'docx' ? 'docx' : options.format === 'pdf' ? 'pdf' : null
  if (!format) throw new Error('Choose a PDF or Word export.')
  const filename = exportFilename(bundle, format, bundle.generatedAt)
  if (typeof document === 'undefined') throw new Error('Downloads run in the browser.')
  if (format === 'pdf') {
    triggerDownload(renderPdf(bundle), filename, 'application/pdf')
  } else {
    triggerDownload(
      await renderDocx(bundle),
      filename,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    )
  }
  return filename
}
