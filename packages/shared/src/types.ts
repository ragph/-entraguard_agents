// Entity & DTO types (MASTER-SPEC §5, §6).
// Money is represented as a number of pesos in the DTO layer (formatted via formatPHP on the FE).
// The eventual backend stores decimals; serialization keeps 2-dp precision.

import type {
  AgentStatus,
  CommissionStatus,
  DocumentType,
  KycStatus,
  PaymentStatus,
  PayoutMethod,
  PayoutStatus,
  UserRole,
} from "./enums";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean; // v2: true after admin onboarding
  createdAt: string; // ISO
}

export interface Agent {
  id: string;
  userId: string;
  name: string;
  email: string;
  referralCode: string;
  status: AgentStatus;
  // v2 profile
  phone: string | null;
  address: string | null;
  kycStatus: KycStatus;
  payoutMethod: PayoutMethod | null;
  payoutDetails: string | null;
  createdAt: string;
}

export interface KYCDocument {
  id: string;
  agentId: string;
  type: DocumentType;
  fileName: string;
  status: KycStatus;
  reviewNote: string | null;
  uploadedAt: string;
}

/** Agent + their KYC docs + performance snapshot (admin detail view & agent self-profile). */
export interface AgentDetail extends Agent {
  documents: KYCDocument[];
  schoolsCount: number;
  subscriptionsCount: number; // non-refunded subs at this agent's schools
  commissionsTotal: number; // ₱ across all statuses (excluding REVERSED)
  schools: { id: string; name: string; subscriptionCount: number }[];
}

export interface School {
  id: string;
  agentId: string;
  name: string;
  createdAt: string;
}

/** School joined with assigned agent name (admin schools list). */
export interface SchoolView extends School {
  agentName: string;
}

/** School + rolled-up totals (the parents list is fetched separately + paginated). */
export interface SchoolDetail extends SchoolView {
  subscriptionCount: number;
  totalCollected: number; // count × SUBSCRIPTION_PRICE
  commissionsTotal: number; // count × AGENT_SHARE
}

/** Result of onboarding — includes the temp password to share with the agent. */
export interface OnboardResult {
  agent: Agent;
  tempPassword: string;
}

/** A single audit-log entry (accountability trail). */
export interface AuditEntry {
  id: string;
  actor: string; // email of who performed the action
  action: string; // human-readable, e.g. "Approved commission"
  target: string; // what it affected, e.g. "Grace Villamor · ₱39"
  createdAt: string;
}

/** Global business settings (admin-configurable). */
export interface AppSettings {
  subscriptionPrice: number; // ₱ per parent per year
  agentShare: number; // ₱ flat commission per paid subscription
  companyName: string;
}

// --- Reports / analytics (admin) ---
export interface AgentLeaderboardRow {
  agentId: string;
  name: string;
  subscriptions: number;
  commissions: number; // ₱ earned (all statuses)
}

export interface SchoolPerfRow {
  schoolId: string;
  name: string;
  agentName: string;
  subscriptions: number;
  collected: number; // ₱
}

export interface ReportsSummary {
  subscriptions: number;
  revenue: number; // subscriptions × price
  companyShare: number; // revenue − total commissions
  totalCommissions: number; // ₱ across all statuses
  paidCommissions: number;
  outstandingLiability: number; // approved but not yet paid (owed to agents)
  agents: AgentLeaderboardRow[];
  schools: SchoolPerfRow[];
}

export interface Payment {
  id: string;
  schoolId: string;
  payerName: string; // the parent who paid the subscription
  amount: number; // = SUBSCRIPTION_PRICE (₱99)
  datePaid: string;
  referenceNo: string;
  status: PaymentStatus;
  createdAt: string;
}

export interface Commission {
  id: string;
  agentId: string;
  paymentId: string;
  amount: number; // flat AGENT_SHARE (₱39)
  status: CommissionStatus;
  approvedAt: string | null;
  createdAt: string;
}

export interface Payout {
  id: string;
  agentId: string;
  totalAmount: number;
  method: PayoutMethod;
  status: PayoutStatus;
  requestedAt: string;
  processedAt: string | null;
  rejectionNote: string | null;
}

// --- Read models / view DTOs ---

/** Payment joined with school/agent + its commission status (admin payments list). */
export interface PaymentView extends Payment {
  schoolName: string;
  agentName: string;
  commissionStatus: CommissionStatus | null;
}

/** Commission joined with payment + school for the details view (§6 GET /commissions/:id). */
export interface CommissionDetail extends Commission {
  payment: Payment;
  schoolName: string;
  payerName: string; // parent
  agentName: string;
}

export interface DashboardSummary {
  totalEarnings: number; // all-time approved + paid
  pendingCommissions: number;
  paidCommissions: number;
  availableForWithdrawal: number; // approved & unlocked
  chart: ChartPoint[];
  recentTransactions: CommissionDetail[];
}

export interface ChartPoint {
  label: string; // e.g. "Mon", "W1", "Jan"
  amount: number;
}

export type ChartRange = "daily" | "weekly" | "monthly";

// --- Auth ---

export interface AuthSession {
  accessToken: string;
  user: User;
  agentId: string | null; // present when role === AGENT
}

// --- Pagination envelope (§6) ---

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
