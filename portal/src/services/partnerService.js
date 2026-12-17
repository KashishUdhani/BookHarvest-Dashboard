
const STORAGE_KEY = "bookharvest_partners";

export function getPartners() {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function createPartner(formData) {
  const now = new Date();

  const partner = {
    id: crypto.randomUUID(),
    agreementSubmittedAt: now.toISOString(),
    organization: formData.organizationName,
    sites: Number(formData.numberOfSites),
    studentCount: Number(formData.totalStudents),
    preferredDeliveryDate: formData.preferredDeliveryDate,

    primaryContact: `${formData.signerFirstName} ${formData.signerLastName}`,
    signerTitle: formData.signerTitle,
    email: formData.signerEmail,
    phone: formData.signerPhone,

    currentStage: "Agreement Preparation",
    paymentStatus: "Not Invoiced",
    programYear: formData.preferredDeliveryDate.slice(0, 4),
    internalOwner: "Unassigned",
    shippingAddress: "Not provided",
    lastUpdated: now.toLocaleDateString(),

    needsAttention: true,
    attentionMessage: "New partner submission",

    documents: [],
    notes: [],
    timeline: [
      {
        id: 1,
        title: "Partner Information Submitted",
        date: now.toLocaleDateString(),
        status: "completed"
      }
    ],
    activities: [
      {
        id: 1,
        title: "Partner submitted their information",
        date: now.toLocaleString()
      }
    ]
  };

  return partner;
}

export function persistPartners(records) {
  localStorage.setItem("bh-dashboard-v2", JSON.stringify(records));
}
