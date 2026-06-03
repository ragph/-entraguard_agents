// In-memory seed fixtures for the mock backend (mirrors MASTER-SPEC §0.6 / §11).
// 1 admin, 2 agents, schools, parent subscription payments (₱99) → flat ₱39 commissions.

import {
  AGENT_SHARE,
  CommissionStatus,
  PaymentStatus,
  PayoutMethod,
  SUBSCRIPTION_PRICE,
  type Agent,
  type Commission,
  type KYCDocument,
  type AuditEntry,
  type Payment,
  type Payout,
  type School,
  type User,
} from "@acp/shared";

const iso = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 86_400_000).toISOString();

export const users: User[] = [
  { id: "u-admin", email: "admin@acp.dev", role: "ADMIN", mustChangePassword: false, createdAt: iso(60) },
  { id: "u-ana", email: "ana@acp.dev", role: "AGENT", mustChangePassword: false, createdAt: iso(45) },
  { id: "u-ben", email: "ben@acp.dev", role: "AGENT", mustChangePassword: false, createdAt: iso(40) },
  { id: "u-carlos", email: "carlos@acp.dev", role: "AGENT", mustChangePassword: false, createdAt: iso(1) },
];

// Mock auth: any password works for these emails in mock mode.
export const MOCK_PASSWORD = "password123";

/** Demo accounts surfaced on the login screen (mock mode only). */
export interface DemoAccount {
  label: string;
  role: "ADMIN" | "AGENT";
  email: string;
  password: string;
  hint: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: "Admin", role: "ADMIN", email: "admin@acp.dev", password: MOCK_PASSWORD, hint: "Manage agents, record subscriptions, approve commissions, process payouts" },
  { label: "Agent · Ana", role: "AGENT", email: "ana@acp.dev", password: MOCK_PASSWORD, hint: "Verified KYC, holds schools with paid subscriptions" },
  { label: "Agent · Ben", role: "AGENT", email: "ben@acp.dev", password: MOCK_PASSWORD, hint: "Pending KYC — try the verification flow" },
  { label: "Agent · Carlos", role: "AGENT", email: "carlos@acp.dev", password: MOCK_PASSWORD, hint: "Brand-new agent — see the empty/welcome state" },
];

export const agents: Agent[] = [
  {
    id: "ag-ana", userId: "u-ana", name: "Ana Reyes", email: "ana@acp.dev",
    referralCode: "ANA-001", status: "ACTIVE",
    phone: "0917-000-0001", address: "12 Mabini St, Quezon City", kycStatus: "VERIFIED",
    payoutMethod: PayoutMethod.GCASH, payoutDetails: "0917-000-0001", createdAt: iso(45),
  },
  {
    id: "ag-ben", userId: "u-ben", name: "Ben Cruz", email: "ben@acp.dev",
    referralCode: "BEN-002", status: "ACTIVE",
    phone: null, address: null, kycStatus: "PENDING",
    payoutMethod: PayoutMethod.BANK, payoutDetails: "BPI 1234-5678", createdAt: iso(40),
  },
  {
    id: "ag-carlos", userId: "u-carlos", name: "Carlos Tan", email: "carlos@acp.dev",
    referralCode: "CAR-003", status: "ACTIVE",
    phone: null, address: null, kycStatus: "PENDING",
    payoutMethod: null, payoutDetails: null, createdAt: iso(1),
  },
];

export const documents: KYCDocument[] = [
  { id: "doc-ana-id", agentId: "ag-ana", type: "ID", fileName: "ana-drivers-license.pdf", status: "VERIFIED", reviewNote: null, uploadedAt: iso(44) },
  { id: "doc-ben-id", agentId: "ag-ben", type: "ID", fileName: "ben-passport.jpg", status: "PENDING", reviewNote: null, uploadedAt: iso(2) },
];

// Schools an agent has deployed Entraguard to (an agent can hold many).
export const schools: School[] = [
  { id: "sc-1", agentId: "ag-ana", name: "St. Mary's Academy", createdAt: iso(30) },
  { id: "sc-2", agentId: "ag-ana", name: "Quezon City High School", createdAt: iso(25) },
  { id: "sc-3", agentId: "ag-ben", name: "San Roque Elementary", createdAt: iso(20) },
];

// Each payment = one parent paying the ₱99/yr Entraguard subscription at a school.
export const payments: Payment[] = [
  { id: "p-1", schoolId: "sc-1", payerName: "Maria Lopez", amount: SUBSCRIPTION_PRICE, datePaid: iso(12), referenceNo: "EG-1001", status: PaymentStatus.RECORDED, createdAt: iso(12) },
  { id: "p-2", schoolId: "sc-2", payerName: "Jose Santos", amount: SUBSCRIPTION_PRICE, datePaid: iso(8), referenceNo: "EG-1002", status: PaymentStatus.RECORDED, createdAt: iso(8) },
  { id: "p-3", schoolId: "sc-1", payerName: "Liza Tan", amount: SUBSCRIPTION_PRICE, datePaid: iso(5), referenceNo: "EG-1003", status: PaymentStatus.RECORDED, createdAt: iso(5) },
  { id: "p-4", schoolId: "sc-3", payerName: "Pedro Dela Cruz", amount: SUBSCRIPTION_PRICE, datePaid: iso(3), referenceNo: "EG-1004", status: PaymentStatus.RECORDED, createdAt: iso(3) },
  { id: "p-5", schoolId: "sc-3", payerName: "Grace Villamor", amount: SUBSCRIPTION_PRICE, datePaid: iso(1), referenceNo: "EG-1005", status: PaymentStatus.RECORDED, createdAt: iso(1) },
];

const agentForSchool = (schoolId: string) =>
  schools.find((s) => s.id === schoolId)!.agentId;

function deriveCommission(p: Payment, status: CommissionStatus, approvedDaysAgo?: number): Commission {
  return {
    id: `cm-${p.id}`,
    agentId: agentForSchool(p.schoolId),
    paymentId: p.id,
    amount: AGENT_SHARE, // flat ₱39
    status,
    approvedAt: approvedDaysAgo != null ? iso(approvedDaysAgo) : null,
    createdAt: p.createdAt,
  };
}

export const commissions: Commission[] = [
  deriveCommission(payments[0], "PAID", 10),
  deriveCommission(payments[1], "APPROVED", 6),
  deriveCommission(payments[2], "PENDING"),
  deriveCommission(payments[3], "APPROVED", 2),
  deriveCommission(payments[4], "PENDING"),
];

// A larger school (San Roque) to demonstrate pagination/search of subscribed parents.
const BULK_PARENTS = [
  "Andrea Bautista", "Marco Aquino", "Bea Mendoza", "Carlo Ramos", "Divina Castro",
  "Elias Navarro", "Faith Domingo", "Gabriel Ocampo", "Hannah Salazar", "Ian Fernandez",
  "Joy Pascual", "Kevin Mercado", "Lara Gutierrez", "Mark Velasco", "Nina Rosales",
  "Oscar Padilla", "Patricia Gomez", "Quinn Rivera", "Rafael Cruz", "Sofia Esguerra",
  "Tomas Lim", "Ursula Yap", "Victor Soriano", "Wendy Cabrera", "Xander Reyes",
  "Yuri Tolentino", "Zara Maglaya", "Noel Aguilar",
];
BULK_PARENTS.forEach((payerName, i) => {
  const p: Payment = {
    id: `p-bulk-${i}`,
    schoolId: "sc-3",
    payerName,
    amount: SUBSCRIPTION_PRICE,
    datePaid: iso(18 - (i % 18)),
    referenceNo: `EG-2${String(i).padStart(3, "0")}`,
    status: PaymentStatus.RECORDED,
    createdAt: iso(18 - (i % 18)),
  };
  payments.push(p);
  commissions.push(deriveCommission(p, i % 3 === 0 ? "APPROVED" : "PENDING", i % 3 === 0 ? 1 : undefined));
});

export const payouts: Payout[] = [
  {
    id: "po-1", agentId: "ag-ana", totalAmount: AGENT_SHARE, method: PayoutMethod.GCASH,
    status: "COMPLETED", requestedAt: iso(11), processedAt: iso(10), rejectionNote: null,
  },
];

// Seed audit trail (newest first is computed in listAudit).
export const auditLog: AuditEntry[] = [
  { id: "au-1", actor: "admin@acp.dev", action: "Approved commission", target: "Maria Lopez · ₱39", createdAt: iso(10) },
  { id: "au-2", actor: "admin@acp.dev", action: "Completed payout", target: "Ana Reyes · ₱39", createdAt: iso(10) },
  { id: "au-3", actor: "admin@acp.dev", action: "Approved commission", target: "Jose Santos · ₱39", createdAt: iso(6) },
  { id: "au-4", actor: "admin@acp.dev", action: "Verified KYC document", target: "Ana Reyes", createdAt: iso(44) },
  { id: "au-5", actor: "admin@acp.dev", action: "Onboarded agent", target: "Ben Cruz", createdAt: iso(40) },
  { id: "au-6", actor: "admin@acp.dev", action: "Recorded subscription", target: "Grace Villamor · San Roque Elementary", createdAt: iso(1) },
];

/** Deep clone so each MockApiClient instance gets an isolated mutable store. */
export function freshStore() {
  return {
    users: structuredClone(users),
    agents: structuredClone(agents),
    documents: structuredClone(documents),
    schools: structuredClone(schools),
    payments: structuredClone(payments),
    commissions: structuredClone(commissions),
    payouts: structuredClone(payouts),
    audit: structuredClone(auditLog),
    settings: {
      subscriptionPrice: SUBSCRIPTION_PRICE,
      agentShare: AGENT_SHARE,
      companyName: "Entraguard",
    },
  };
}
