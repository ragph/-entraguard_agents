// Zod schemas for API inputs (MASTER-SPEC §6). Shared by FE forms and the future BE.

import { z } from "zod";
import { DocumentType, KycStatus, PaymentStatus, PayoutMethod } from "./enums";

export const loginInput = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
export type LoginInput = z.infer<typeof loginInput>;

export const changePasswordInput = z
  .object({
    currentPassword: z.string().min(8),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordInput>;

export const commissionFilters = z.object({
  status: z.enum(["PENDING", "APPROVED", "PAID", "REVERSED"]).optional(),
  from: z.string().optional(), // ISO date
  to: z.string().optional(),
  q: z.string().optional(), // search by customer name
  cursor: z.string().nullish(),
  limit: z.number().int().min(1).max(100).default(20),
});
export type CommissionFilters = z.infer<typeof commissionFilters>;

export const createPayoutInput = z.object({
  amount: z.number().positive(),
  method: z.nativeEnum(PayoutMethod),
});
export type CreatePayoutInput = z.infer<typeof createPayoutInput>;

export const rejectPayoutInput = z.object({
  note: z.string().min(1),
});
export type RejectPayoutInput = z.infer<typeof rejectPayoutInput>;

export const updateAgentInput = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  payoutMethod: z.nativeEnum(PayoutMethod).nullable().optional(),
  payoutDetails: z.string().nullable().optional(),
});
export type UpdateAgentInput = z.infer<typeof updateAgentInput>;

// v2: admin onboards a new agent
export const onboardAgentInput = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});
export type OnboardAgentInput = z.infer<typeof onboardAgentInput>;

// v2: agent self-service profile update
export const updateProfileInput = z.object({
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  payoutMethod: z.nativeEnum(PayoutMethod).nullable().optional(),
  payoutDetails: z.string().nullable().optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileInput>;

// v2: KYC
export const uploadDocumentInput = z.object({
  type: z.nativeEnum(DocumentType),
  fileName: z.string().min(1),
});
export type UploadDocumentInput = z.infer<typeof uploadDocumentInput>;

export const reviewDocumentInput = z.object({
  status: z.enum([KycStatus.VERIFIED, KycStatus.REJECTED]),
  note: z.string().nullable().optional(),
});
export type ReviewDocumentInput = z.infer<typeof reviewDocumentInput>;

// v3: schools (agent's assigned schools)
export const createSchoolInput = z.object({
  name: z.string().min(1),
  agentId: z.string().min(1),
});
export type CreateSchoolInput = z.infer<typeof createSchoolInput>;

export const assignSchoolInput = z.object({
  agentId: z.string().min(1),
});
export type AssignSchoolInput = z.infer<typeof assignSchoolInput>;

export const updateSchoolInput = z.object({
  name: z.string().min(1),
});
export type UpdateSchoolInput = z.infer<typeof updateSchoolInput>;

// v3: global business settings (admin)
export const updateSettingsInput = z
  .object({
    subscriptionPrice: z.number().int().positive(),
    agentShare: z.number().int().min(0),
    companyName: z.string().min(1),
  })
  .refine((d) => d.agentShare <= d.subscriptionPrice, {
    message: "Agent share can't exceed the subscription price",
    path: ["agentShare"],
  });
export type UpdateSettingsInput = z.infer<typeof updateSettingsInput>;

// v3 Admin: record a parent's subscription (amount + ₱39 commission derived server-side).
export const recordSubscriptionInput = z.object({
  schoolId: z.string().min(1),
  payerName: z.string().min(1), // parent
  referenceNo: z.string().min(1),
  datePaid: z.string(), // ISO
});
export type RecordSubscriptionInput = z.infer<typeof recordSubscriptionInput>;

// v3: paginated/searchable payments (subscriptions) master list
export const paymentFilters = z.object({
  status: z.nativeEnum(PaymentStatus).optional(),
  q: z.string().optional(),
  cursor: z.string().nullish(),
  limit: z.number().int().min(1).max(100).default(20),
});
export type PaymentFilters = z.infer<typeof paymentFilters>;

// v3: paginated/searchable audit log
export const auditFilters = z.object({
  q: z.string().optional(),
  cursor: z.string().nullish(),
  limit: z.number().int().min(1).max(100).default(20),
});
export type AuditFilters = z.infer<typeof auditFilters>;

// v3: paginated/searchable list of a school's subscription payments (parents)
export const subscriptionFilters = z.object({
  q: z.string().optional(), // search by parent name or reference
  cursor: z.string().nullish(),
  limit: z.number().int().min(1).max(100).default(10),
});
export type SubscriptionFilters = z.infer<typeof subscriptionFilters>;
