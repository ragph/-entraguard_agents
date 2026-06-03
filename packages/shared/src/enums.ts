// Domain enums — single source of truth (MASTER-SPEC §4, §5).

export const UserRole = {
  AGENT: "AGENT",
  ADMIN: "ADMIN",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const AgentStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const;
export type AgentStatus = (typeof AgentStatus)[keyof typeof AgentStatus];

export const PaymentStatus = {
  RECORDED: "RECORDED",
  REFUNDED: "REFUNDED", // deferred (§11) — placeholder
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const CommissionStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  PAID: "PAID",
  REVERSED: "REVERSED", // deferred (§11) — placeholder
} as const;
export type CommissionStatus =
  (typeof CommissionStatus)[keyof typeof CommissionStatus];

export const PayoutStatus = {
  REQUESTED: "REQUESTED",
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
  REJECTED: "REJECTED",
} as const;
export type PayoutStatus = (typeof PayoutStatus)[keyof typeof PayoutStatus];

export const PayoutMethod = {
  GCASH: "GCASH",
  BANK: "BANK",
} as const;
export type PayoutMethod = (typeof PayoutMethod)[keyof typeof PayoutMethod];

// --- v2: KYC ---

export const KycStatus = {
  PENDING: "PENDING",
  VERIFIED: "VERIFIED",
  REJECTED: "REJECTED",
} as const;
export type KycStatus = (typeof KycStatus)[keyof typeof KycStatus];

export const DocumentType = {
  ID: "ID",
  SELFIE: "SELFIE",
  PAYOUT_PROOF: "PAYOUT_PROOF",
} as const;
export type DocumentType = (typeof DocumentType)[keyof typeof DocumentType];

// --- State machines (MASTER-SPEC §4): allowed transitions ---

export const COMMISSION_TRANSITIONS: Record<CommissionStatus, CommissionStatus[]> = {
  PENDING: ["APPROVED", "REVERSED"],
  APPROVED: ["PAID", "REVERSED"],
  PAID: [],
  REVERSED: [],
};

export const PAYOUT_TRANSITIONS: Record<PayoutStatus, PayoutStatus[]> = {
  REQUESTED: ["PROCESSING"],
  PROCESSING: ["COMPLETED", "REJECTED"],
  COMPLETED: [],
  REJECTED: [],
};

export const KYC_TRANSITIONS: Record<KycStatus, KycStatus[]> = {
  PENDING: ["VERIFIED", "REJECTED"],
  VERIFIED: [],
  REJECTED: ["PENDING"], // agent re-uploads
};

export function canTransition<T extends string>(
  map: Record<T, T[]>,
  from: T,
  to: T,
): boolean {
  return map[from]?.includes(to) ?? false;
}
