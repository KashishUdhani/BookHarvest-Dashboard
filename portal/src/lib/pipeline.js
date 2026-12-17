// ---------------------------------------------------------------------------
// The Summer Books on Break pipeline.
//
// Every partner organization moves through these stages, in order. The whole
// point of the app is to always know which stage a partner is in and what
// needs to happen next, instead of tracking it across separate Google Forms
// and spreadsheets.
//
// `actor` = who is responsible for moving this stage forward.
// `partnerVisible` = whether the partner sees/acts on this stage in their portal.
// ---------------------------------------------------------------------------

export const STAGES = [
  {
    id: 'interest',
    label: 'Interest',
    actor: 'Book Harvest',
    partnerVisible: false,
    blurb: "Confirm the organization’s interest by email.",
  },
  {
    id: 'proposal',
    label: 'Proposal',
    actor: 'Book Harvest',
    partnerVisible: false,
    optional: true,
    blurb: "Send a proposal if requested.",
  },
  {
    id: 'agreement_info',
    label: 'Service Agreement Info',
    actor: 'Partner',
    partnerVisible: true,
    blurb: "Collect contact details and enrollment estimates.",
  },
  {
    id: 'agreement_sign',
    label: 'Service Agreement',
    actor: 'Both',
    partnerVisible: true,
    // In a later phase this is automated with Adobe Sign. For the prototype it
    // is a manual step the app simply *tracks*.
    blurb: "Both parties review and sign the agreement.",
  },
  {
    id: 'invoicing',
    label: 'Invoicing (50%)',
    actor: 'Book Harvest',
    partnerVisible: true,
    // Later phase: QuickBooks integration. For now the app tracks it.
    blurb: "Invoice half upfront and the balance after delivery.",
  },
  {
    id: 'enrollment',
    label: 'Enrollment',
    actor: 'Partner',
    partnerVisible: true,
    blurb: "Collect site addresses and student counts by grade span.",
  },
  {
    id: 'toolkits',
    label: 'Toolkits Sent',
    actor: 'Book Harvest',
    partnerVisible: true,
    blurb: "Send the implementation and engagement toolkits.",
  },
  {
    id: 'logistics',
    label: 'Logistics / Shipping',
    actor: 'Book Harvest',
    partnerVisible: true,
    blurb: "Coordinate materials and shipping for each site.",
  },
  {
    id: 'survey',
    label: 'Satisfaction Survey',
    actor: 'Partner',
    partnerVisible: true,
    blurb: "Request feedback one week after the event.",
  },
  {
    id: 'complete',
    label: 'Complete',
    actor: '—',
    partnerVisible: true,
    blurb: "All steps are complete.",
  },
]

export const STAGE_IDS = STAGES.map((s) => s.id)

export function stageIndex(stageId) {
  return STAGE_IDS.indexOf(stageId)
}

export function stageById(stageId) {
  return STAGES.find((s) => s.id === stageId)
}

// Status of a stage relative to where the partner currently is.
export function stageStatus(stageId, currentStageId) {
  const a = stageIndex(stageId)
  const b = stageIndex(currentStageId)
  if (a < b) return 'done'
  if (a === b) return 'current'
  return 'upcoming'
}

export function nextStage(currentStageId) {
  const i = stageIndex(currentStageId)
  return STAGES[Math.min(i + 1, STAGES.length - 1)].id
}

export function prevStage(currentStageId) {
  const i = stageIndex(currentStageId)
  return STAGES[Math.max(i - 1, 0)].id
}
