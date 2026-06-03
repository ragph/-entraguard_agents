// The ONE seam between UI and backend (MASTER-SPEC §2).
// Every feature depends on this interface — never on fetch/axios directly.
// Today the only implementation is MockApiClient; later a HttpApiClient
// implements the same surface and the UI is unchanged.

import type {
  Agent,
  AgentDetail,
  AppSettings,
  AssignSchoolInput,
  AuditEntry,
  AuditFilters,
  AuthSession,
  ChangePasswordInput,
  Commission,
  CommissionDetail,
  CommissionFilters,
  CreateSchoolInput,
  CreatePayoutInput,
  DashboardSummary,
  ChartRange,
  KYCDocument,
  LoginInput,
  OnboardAgentInput,
  OnboardResult,
  Page,
  Payment,
  PaymentFilters,
  PaymentView,
  Payout,
  RecordSubscriptionInput,
  RejectPayoutInput,
  ReportsSummary,
  ReviewDocumentInput,
  SchoolDetail,
  SchoolView,
  SubscriptionFilters,
  UpdateAgentInput,
  UpdateProfileInput,
  UpdateSchoolInput,
  UpdateSettingsInput,
  UploadDocumentInput,
} from "@acp/shared";

export interface ApiClient {
  /**
   * Restore auth from a persisted access token (e.g. after a page reload).
   * Real HttpApiClient will send this as the Bearer header; MockApiClient
   * rebuilds its in-memory session from it. Pass null to clear.
   */
  setAuthToken(token: string | null): void;

  // Auth
  login(input: LoginInput): Promise<AuthSession>;
  logout(): Promise<void>;
  changePassword(input: ChangePasswordInput): Promise<void>;

  // Dashboard
  getDashboardSummary(range: ChartRange): Promise<DashboardSummary>;

  // Commissions
  listCommissions(filters: CommissionFilters): Promise<Page<CommissionDetail>>;
  getCommission(id: string): Promise<CommissionDetail>;
  approveCommission(id: string): Promise<Commission>; // [ADMIN]

  // Payouts
  getAvailableBalance(): Promise<number>; // [AGENT]
  listPayouts(): Promise<Payout[]>;
  requestPayout(input: CreatePayoutInput): Promise<Payout>; // [AGENT]
  processPayout(id: string): Promise<Payout>; // [ADMIN]
  completePayout(id: string): Promise<Payout>; // [ADMIN]
  rejectPayout(id: string, input: RejectPayoutInput): Promise<Payout>; // [ADMIN]

  // Agent Management [ADMIN]
  listAgents(): Promise<Agent[]>;
  getAgent(id: string): Promise<AgentDetail>;
  onboardAgent(input: OnboardAgentInput): Promise<OnboardResult>;
  updateAgent(id: string, input: UpdateAgentInput): Promise<Agent>;
  setAgentStatus(id: string, active: boolean): Promise<Agent>; // suspend/reactivate
  deleteAgent(id: string): Promise<void>; // guarded: no commissions/payouts/customers
  reviewDocument(docId: string, input: ReviewDocumentInput): Promise<KYCDocument>;

  // Subscriptions [ADMIN] — records a parent's ₱99 payment, auto-creates a ₱39 PENDING commission
  recordSubscription(input: RecordSubscriptionInput): Promise<CommissionDetail>;
  listPayments(filters: PaymentFilters): Promise<Page<PaymentView>>;
  refundPayment(id: string): Promise<PaymentView>; // refunds payment + reverses its commission

  // Agent self-service profile [AGENT]
  getMyProfile(): Promise<AgentDetail>;
  updateMyProfile(input: UpdateProfileInput): Promise<Agent>;
  uploadDocument(input: UploadDocumentInput): Promise<KYCDocument>;

  // Settings & reports [ADMIN]
  getSettings(): Promise<AppSettings>;
  updateSettings(input: UpdateSettingsInput): Promise<AppSettings>;
  getReports(): Promise<ReportsSummary>;
  getOutstandingLiability(): Promise<number>; // approved-but-unpaid commissions (owed to agents)
  listAudit(filters: AuditFilters): Promise<Page<AuditEntry>>;
  /** Recent audit entries targeting a specific agent (newest first, capped). */
  listAgentAudit(agentId: string, limit?: number): Promise<AuditEntry[]>;

  // Schools [ADMIN]
  listSchools(): Promise<SchoolView[]>;
  getSchool(id: string): Promise<SchoolDetail>;
  listSchoolSubscriptions(schoolId: string, filters: SubscriptionFilters): Promise<Page<Payment>>;
  createSchool(input: CreateSchoolInput): Promise<SchoolView>;
  assignSchool(id: string, input: AssignSchoolInput): Promise<SchoolView>;
  updateSchool(id: string, input: UpdateSchoolInput): Promise<SchoolView>; // rename
  deleteSchool(id: string): Promise<void>; // guarded: no payments
}

/** Thrown by any ApiClient impl. Mirrors the §6 error envelope. */
export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
