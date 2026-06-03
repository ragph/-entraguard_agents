// In-memory implementation of ApiClient (MASTER-SPEC §2 — active during frontend-first phase).
// Mirrors the §6 contract and §4 state machines so the future HttpApiClient is a drop-in swap.

import {
  canTransition,
  COMMISSION_TRANSITIONS,
  KYC_TRANSITIONS,
  PAYOUT_TRANSITIONS,
  type Agent,
  type AgentDetail,
  type AppSettings,
  type AssignSchoolInput,
  type AuditEntry,
  type AuditFilters,
  type AuthSession,
  type ChangePasswordInput,
  type ChartPoint,
  type ChartRange,
  type Commission,
  type CommissionDetail,
  type CommissionFilters,
  type CreateSchoolInput,
  type CreatePayoutInput,
  type DashboardSummary,
  type KYCDocument,
  type LoginInput,
  type OnboardAgentInput,
  type OnboardResult,
  type Page,
  type Payment,
  type PaymentFilters,
  type PaymentView,
  type Payout,
  type RecordSubscriptionInput,
  type RejectPayoutInput,
  type ReportsSummary,
  type ReviewDocumentInput,
  type SchoolDetail,
  type SchoolView,
  type SubscriptionFilters,
  type UpdateAgentInput,
  type UpdateProfileInput,
  type UpdateSchoolInput,
  type UpdateSettingsInput,
  type UploadDocumentInput,
} from "@acp/shared";
import { ApiClient, ApiError } from "./ApiClient";
import { freshStore, MOCK_PASSWORD } from "./mockData";

const LATENCY_MS = 400;
const delay = <T>(value: T): Promise<T> =>
  new Promise((res) => setTimeout(() => res(value), LATENCY_MS));

export class MockApiClient implements ApiClient {
  private store = freshStore();
  private session: AuthSession | null = null;
  private tempPasswords = new Map<string, string>(); // userId -> temp password (onboarding)

  // --- helpers ---
  private currentAgentId(): string {
    if (!this.session) throw new ApiError("UNAUTHENTICATED", "Not logged in");
    if (!this.session.agentId)
      throw new ApiError("FORBIDDEN", "Agent-only action");
    return this.session.agentId;
  }

  private requireAdmin() {
    if (this.session?.user.role !== "ADMIN")
      throw new ApiError("FORBIDDEN", "Admin-only action");
  }

  private toDetail = (c: Commission): CommissionDetail => {
    const payment = this.store.payments.find((p) => p.id === c.paymentId)!;
    const school = this.store.schools.find((x) => x.id === payment.schoolId)!;
    const agent = this.store.agents.find((a) => a.id === c.agentId)!;
    return { ...c, payment, schoolName: school.name, payerName: payment.payerName, agentName: agent.name };
  };

  /** Commissions visible to the caller (agent: own; admin: all). */
  private scopedCommissions(): Commission[] {
    if (this.session?.user.role === "ADMIN") return this.store.commissions;
    const agentId = this.currentAgentId();
    return this.store.commissions.filter((c) => c.agentId === agentId);
  }

  // --- Auth ---
  /** Rebuild the in-memory session from a persisted mock token (survives reloads). */
  setAuthToken(token: string | null): void {
    const prefix = "mock-token-";
    if (!token || !token.startsWith(prefix)) {
      this.session = null;
      return;
    }
    const userId = token.slice(prefix.length);
    const user = this.store.users.find((u) => u.id === userId);
    if (!user) {
      this.session = null;
      return;
    }
    const agent = this.store.agents.find((a) => a.userId === user.id) ?? null;
    this.session = { accessToken: token, user, agentId: agent?.id ?? null };
  }

  async login(input: LoginInput): Promise<AuthSession> {
    const user = this.store.users.find((u) => u.email === input.email);
    // Onboarded agents accept their temp password OR the standard mock password.
    const tempPassword = this.tempPasswords.get(user?.id ?? "");
    const passwordOk =
      input.password === MOCK_PASSWORD || input.password === tempPassword;
    if (!user || !passwordOk)
      throw new ApiError("INVALID_CREDENTIALS", "Invalid email or password");

    const agent = this.store.agents.find((a) => a.userId === user.id) ?? null;
    if (agent && agent.status === "INACTIVE")
      throw new ApiError("ACCOUNT_SUSPENDED", "Your account has been suspended");

    this.session = {
      accessToken: `mock-token-${user.id}`,
      user,
      agentId: agent?.id ?? null,
    };
    return delay(this.session);
  }

  async logout(): Promise<void> {
    this.session = null;
    return delay(undefined);
  }

  async changePassword(input: ChangePasswordInput): Promise<void> {
    if (!this.session) throw new ApiError("UNAUTHENTICATED", "Not logged in");
    const user = this.store.users.find((u) => u.id === this.session!.user.id)!;
    const tempPassword = this.tempPasswords.get(user.id);
    const currentOk =
      input.currentPassword === MOCK_PASSWORD ||
      input.currentPassword === tempPassword;
    if (!currentOk)
      throw new ApiError("INVALID_CREDENTIALS", "Current password is incorrect");
    user.mustChangePassword = false;
    this.tempPasswords.delete(user.id);
    // keep session in sync
    this.session.user = { ...user };
    return delay(undefined);
  }

  // --- Dashboard ---
  async getDashboardSummary(range: ChartRange): Promise<DashboardSummary> {
    const all = this.scopedCommissions();
    const sum = (s: Commission["status"]) =>
      all.filter((c) => c.status === s).reduce((t, c) => t + c.amount, 0);

    const approved = sum("APPROVED");
    const paid = sum("PAID");
    const pending = sum("PENDING");

    return delay({
      totalEarnings: approved + paid,
      pendingCommissions: pending,
      paidCommissions: paid,
      availableForWithdrawal: approved, // approved & unlocked (MVP: all approved)
      chart: this.buildChart(all, range),
      recentTransactions: all
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5)
        .map(this.toDetail),
    });
  }

  private buildChart(commissions: Commission[], range: ChartRange): ChartPoint[] {
    // Placeholder bucketing — real grouping logic lands with the backend.
    const buckets =
      range === "daily"
        ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        : range === "weekly"
          ? ["W1", "W2", "W3", "W4"]
          : ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const total = commissions.reduce((t, c) => t + c.amount, 0);
    return buckets.map((label, i) => ({
      label,
      amount: Math.round((total / buckets.length) * (0.6 + ((i % 3) * 0.3))),
    }));
  }

  // --- Commissions ---
  async listCommissions(filters: CommissionFilters): Promise<Page<CommissionDetail>> {
    let rows = this.scopedCommissions();
    if (filters.status) rows = rows.filter((c) => c.status === filters.status);
    if (filters.from) rows = rows.filter((c) => c.createdAt >= filters.from!);
    if (filters.to) rows = rows.filter((c) => c.createdAt <= filters.to!);
    let details = rows
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(this.toDetail);
    if (filters.q) {
      const q = filters.q.toLowerCase();
      details = details.filter(
        (d) => d.schoolName.toLowerCase().includes(q) || d.payerName.toLowerCase().includes(q),
      );
    }
    const offset = filters.cursor ? Number(filters.cursor) : 0;
    const items = details.slice(offset, offset + filters.limit);
    const nextCursor = offset + filters.limit < details.length ? String(offset + filters.limit) : null;
    return delay({ items, nextCursor });
  }

  async getCommission(id: string): Promise<CommissionDetail> {
    const c = this.scopedCommissions().find((x) => x.id === id);
    if (!c) throw new ApiError("NOT_FOUND", "Commission not found");
    return delay(this.toDetail(c));
  }

  async approveCommission(id: string): Promise<Commission> {
    this.requireAdmin();
    const c = this.store.commissions.find((x) => x.id === id);
    if (!c) throw new ApiError("NOT_FOUND", "Commission not found");
    if (!canTransition(COMMISSION_TRANSITIONS, c.status, "APPROVED"))
      throw new ApiError("INVALID_STATE", `Cannot approve from ${c.status}`);
    c.status = "APPROVED";
    c.approvedAt = new Date().toISOString();
    const d = this.toDetail(c);
    this.audit("Approved commission", `${d.payerName} · ₱${c.amount}`);
    return delay({ ...c });
  }

  // --- Payouts ---
  async getAvailableBalance(): Promise<number> {
    const agentId = this.currentAgentId();
    const balance = this.store.commissions
      .filter((c) => c.agentId === agentId && c.status === "APPROVED")
      .reduce((t, c) => t + c.amount, 0);
    return delay(balance);
  }

  async listPayouts(): Promise<Payout[]> {
    const rows =
      this.session?.user.role === "ADMIN"
        ? this.store.payouts
        : this.store.payouts.filter((p) => p.agentId === this.currentAgentId());
    return delay(
      rows.slice().sort((a, b) => b.requestedAt.localeCompare(a.requestedAt)),
    );
  }

  async requestPayout(input: CreatePayoutInput): Promise<Payout> {
    const agentId = this.currentAgentId();
    const available = await this.getAvailableBalance();
    if (input.amount > available)
      throw new ApiError("INSUFFICIENT_BALANCE", "Amount exceeds available balance");
    const payout: Payout = {
      id: `po-${Date.now()}`,
      agentId,
      totalAmount: input.amount,
      method: input.method,
      status: "REQUESTED",
      requestedAt: new Date().toISOString(),
      processedAt: null,
      rejectionNote: null,
    };
    this.store.payouts.push(payout);
    return delay({ ...payout });
  }

  private transitionPayout(id: string, to: Payout["status"]): Payout {
    this.requireAdmin();
    const p = this.store.payouts.find((x) => x.id === id);
    if (!p) throw new ApiError("NOT_FOUND", "Payout not found");
    if (!canTransition(PAYOUT_TRANSITIONS, p.status, to))
      throw new ApiError("INVALID_STATE", `Cannot move ${p.status} -> ${to}`);
    p.status = to;
    if (to === "COMPLETED" || to === "REJECTED")
      p.processedAt = new Date().toISOString();
    const agentName = this.store.agents.find((a) => a.id === p.agentId)?.name ?? "agent";
    const verb = to === "PROCESSING" ? "Processing payout" : to === "COMPLETED" ? "Completed payout" : "Rejected payout";
    this.audit(verb, `${agentName} · ₱${p.totalAmount}`);
    return p;
  }

  async processPayout(id: string): Promise<Payout> {
    return delay({ ...this.transitionPayout(id, "PROCESSING") });
  }

  async completePayout(id: string): Promise<Payout> {
    const p = this.transitionPayout(id, "COMPLETED");
    // Mark this agent's APPROVED commissions as PAID up to the payout amount (MVP simplification).
    let remaining = p.totalAmount;
    for (const c of this.store.commissions) {
      if (c.agentId === p.agentId && c.status === "APPROVED" && remaining > 0) {
        c.status = "PAID";
        remaining -= c.amount;
      }
    }
    return delay({ ...p });
  }

  async rejectPayout(id: string, input: RejectPayoutInput): Promise<Payout> {
    const p = this.transitionPayout(id, "REJECTED");
    p.rejectionNote = input.note;
    return delay({ ...p });
  }

  // --- Agent Management [ADMIN] ---
  private withDocs = (a: Agent): AgentDetail => {
    const schools = this.store.schools.filter((s) => s.agentId === a.id);
    const schoolIds = new Set(schools.map((s) => s.id));
    const subs = this.store.payments.filter((p) => schoolIds.has(p.schoolId) && p.status !== "REFUNDED");
    const commissions = this.store.commissions.filter((c) => c.agentId === a.id && c.status !== "REVERSED");
    return {
      ...a,
      documents: this.store.documents
        .filter((d) => d.agentId === a.id)
        .sort((x, y) => y.uploadedAt.localeCompare(x.uploadedAt)),
      schoolsCount: schools.length,
      subscriptionsCount: subs.length,
      commissionsTotal: commissions.reduce((t, c) => t + c.amount, 0),
      schools: schools
        .map((s) => ({
          id: s.id,
          name: s.name,
          subscriptionCount: this.store.payments.filter((p) => p.schoolId === s.id && p.status !== "REFUNDED").length,
        }))
        .sort((x, y) => y.subscriptionCount - x.subscriptionCount),
    };
  };

  async listAgents(): Promise<Agent[]> {
    this.requireAdmin();
    return delay(this.store.agents.slice());
  }

  async getAgent(id: string): Promise<AgentDetail> {
    this.requireAdmin();
    const a = this.store.agents.find((x) => x.id === id);
    if (!a) throw new ApiError("NOT_FOUND", "Agent not found");
    return delay(this.withDocs(a));
  }

  async onboardAgent(input: OnboardAgentInput): Promise<OnboardResult> {
    this.requireAdmin();
    if (this.store.agents.some((a) => a.email === input.email))
      throw new ApiError("CONFLICT", "An agent with this email already exists");

    const stamp = Date.now();
    const userId = `u-${stamp}`;
    const tempPassword = `Temp-${Math.random().toString(36).slice(2, 8)}`;
    this.store.users.push({
      id: userId,
      email: input.email,
      role: "AGENT",
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
    });
    this.tempPasswords.set(userId, tempPassword);

    const seq = this.store.agents.length + 1;
    const agent: Agent = {
      id: `ag-${stamp}`,
      userId,
      name: input.name,
      email: input.email,
      referralCode: `${input.name.slice(0, 3).toUpperCase()}-${String(seq).padStart(3, "0")}`,
      status: "ACTIVE",
      phone: null,
      address: null,
      kycStatus: "PENDING",
      payoutMethod: null,
      payoutDetails: null,
      createdAt: new Date().toISOString(),
    };
    this.store.agents.push(agent);
    this.audit("Onboarded agent", agent.name);
    return delay({ agent: { ...agent }, tempPassword });
  }

  async updateAgent(id: string, input: UpdateAgentInput): Promise<Agent> {
    this.requireAdmin();
    const a = this.store.agents.find((x) => x.id === id);
    if (!a) throw new ApiError("NOT_FOUND", "Agent not found");
    Object.assign(a, input);
    return delay({ ...a });
  }

  async setAgentStatus(id: string, active: boolean): Promise<Agent> {
    this.requireAdmin();
    const a = this.store.agents.find((x) => x.id === id);
    if (!a) throw new ApiError("NOT_FOUND", "Agent not found");
    a.status = active ? "ACTIVE" : "INACTIVE";
    this.audit(active ? "Reactivated agent" : "Suspended agent", a.name);
    return delay({ ...a });
  }

  async deleteAgent(id: string): Promise<void> {
    this.requireAdmin();
    const a = this.store.agents.find((x) => x.id === id);
    if (!a) throw new ApiError("NOT_FOUND", "Agent not found");
    // Protect financial history — only removable if the agent has no records.
    if (this.store.commissions.some((c) => c.agentId === id))
      throw new ApiError("CONFLICT", "Agent has commissions and can't be deleted. Suspend instead.");
    if (this.store.payouts.some((p) => p.agentId === id))
      throw new ApiError("CONFLICT", "Agent has payouts and can't be deleted. Suspend instead.");
    if (this.store.schools.some((s) => s.agentId === id))
      throw new ApiError("CONFLICT", "Agent holds schools. Reassign them first.");
    this.store.agents = this.store.agents.filter((x) => x.id !== id);
    this.store.documents = this.store.documents.filter((d) => d.agentId !== id);
    this.store.users = this.store.users.filter((u) => u.id !== a.userId);
    this.audit("Deleted agent", a.name);
    return delay(undefined);
  }

  // --- Subscriptions [ADMIN] ---
  async recordSubscription(input: RecordSubscriptionInput): Promise<CommissionDetail> {
    this.requireAdmin();
    const school = this.store.schools.find((s) => s.id === input.schoolId);
    if (!school) throw new ApiError("NOT_FOUND", "School not found");
    if (this.store.payments.some((p) => p.referenceNo === input.referenceNo))
      throw new ApiError("CONFLICT", "A payment with this reference number already exists");

    const agent = this.store.agents.find((a) => a.id === school.agentId);
    if (!agent) throw new ApiError("NOT_FOUND", "School's agent not found");
    if (agent.status === "INACTIVE")
      throw new ApiError("AGENT_INACTIVE", "School's agent is suspended — no commission accrues");

    const now = new Date().toISOString();
    const payment: Payment = {
      id: `p-${Date.now()}`,
      schoolId: school.id,
      payerName: input.payerName,
      amount: this.store.settings.subscriptionPrice, // configurable ₱ price
      datePaid: input.datePaid,
      referenceNo: input.referenceNo,
      status: "RECORDED",
      createdAt: now,
    };
    this.store.payments.push(payment);

    const commission: Commission = {
      id: `cm-${payment.id}`,
      agentId: agent.id,
      paymentId: payment.id,
      amount: this.store.settings.agentShare, // configurable flat share
      status: "PENDING",
      approvedAt: null,
      createdAt: now,
    };
    this.store.commissions.push(commission);
    this.audit("Recorded subscription", `${payment.payerName} · ${school.name}`);
    return delay(this.toDetail(commission));
  }

  private toPaymentView = (p: Payment): PaymentView => {
    const school = this.store.schools.find((s) => s.id === p.schoolId);
    const agent = school ? this.store.agents.find((a) => a.id === school.agentId) : undefined;
    const commission = this.store.commissions.find((c) => c.paymentId === p.id);
    return {
      ...p,
      schoolName: school?.name ?? "—",
      agentName: agent?.name ?? "—",
      commissionStatus: commission?.status ?? null,
    };
  };

  async listPayments(filters: PaymentFilters): Promise<Page<PaymentView>> {
    this.requireAdmin();
    let rows = this.store.payments
      .slice()
      .sort((a, b) => b.datePaid.localeCompare(a.datePaid))
      .map(this.toPaymentView);
    if (filters.status) rows = rows.filter((p) => p.status === filters.status);
    if (filters.q) {
      const q = filters.q.toLowerCase();
      rows = rows.filter(
        (p) =>
          p.payerName.toLowerCase().includes(q) ||
          p.schoolName.toLowerCase().includes(q) ||
          p.referenceNo.toLowerCase().includes(q),
      );
    }
    const offset = filters.cursor ? Number(filters.cursor) : 0;
    const items = rows.slice(offset, offset + filters.limit);
    const nextCursor = offset + filters.limit < rows.length ? String(offset + filters.limit) : null;
    return delay({ items, nextCursor });
  }

  async refundPayment(id: string): Promise<PaymentView> {
    this.requireAdmin();
    const p = this.store.payments.find((x) => x.id === id);
    if (!p) throw new ApiError("NOT_FOUND", "Payment not found");
    if (p.status === "REFUNDED") throw new ApiError("INVALID_STATE", "Payment is already refunded");
    const commission = this.store.commissions.find((c) => c.paymentId === id);
    if (commission?.status === "PAID")
      throw new ApiError("CONFLICT", "Commission already paid out — can't refund this subscription.");
    p.status = "REFUNDED";
    if (commission) commission.status = "REVERSED";
    this.audit("Refunded subscription", `${p.payerName} · ₱${p.amount}`);
    return delay(this.toPaymentView(p));
  }

  async reviewDocument(docId: string, input: ReviewDocumentInput): Promise<KYCDocument> {
    this.requireAdmin();
    const doc = this.store.documents.find((d) => d.id === docId);
    if (!doc) throw new ApiError("NOT_FOUND", "Document not found");
    if (!canTransition(KYC_TRANSITIONS, doc.status, input.status))
      throw new ApiError("INVALID_STATE", `Cannot review from ${doc.status}`);
    doc.status = input.status;
    doc.reviewNote = input.note ?? null;
    this.recomputeKyc(doc.agentId);
    const agentName = this.store.agents.find((a) => a.id === doc.agentId)?.name ?? "agent";
    this.audit(input.status === "VERIFIED" ? "Verified KYC document" : "Rejected KYC document", agentName);
    return delay({ ...doc });
  }

  /** Agent is VERIFIED once they have at least one VERIFIED ID doc; else reflects latest. */
  private recomputeKyc(agentId: string) {
    const agent = this.store.agents.find((a) => a.id === agentId);
    if (!agent) return;
    const docs = this.store.documents.filter((d) => d.agentId === agentId);
    if (docs.some((d) => d.type === "ID" && d.status === "VERIFIED"))
      agent.kycStatus = "VERIFIED";
    else if (docs.some((d) => d.status === "REJECTED")) agent.kycStatus = "REJECTED";
    else agent.kycStatus = "PENDING";
  }

  // --- Agent self-service profile [AGENT] ---
  async getMyProfile(): Promise<AgentDetail> {
    const id = this.currentAgentId();
    const a = this.store.agents.find((x) => x.id === id)!;
    return delay(this.withDocs(a));
  }

  async updateMyProfile(input: UpdateProfileInput): Promise<Agent> {
    const id = this.currentAgentId();
    const a = this.store.agents.find((x) => x.id === id)!;
    Object.assign(a, input);
    return delay({ ...a });
  }

  async uploadDocument(input: UploadDocumentInput): Promise<KYCDocument> {
    const agentId = this.currentAgentId();
    const doc: KYCDocument = {
      id: `doc-${Date.now()}`,
      agentId,
      type: input.type,
      fileName: input.fileName,
      status: "PENDING",
      reviewNote: null,
      uploadedAt: new Date().toISOString(),
    };
    this.store.documents.push(doc);
    this.recomputeKyc(agentId);
    return delay({ ...doc });
  }

  // --- Audit log ---
  /** Append an audit entry attributed to the current actor. */
  private audit(action: string, target: string) {
    this.store.audit.push({
      id: `au-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: this.session?.user.email ?? "system",
      action,
      target,
      createdAt: new Date().toISOString(),
    });
  }

  async listAgentAudit(agentId: string, limit = 10): Promise<AuditEntry[]> {
    this.requireAdmin();
    const agent = this.store.agents.find((a) => a.id === agentId);
    if (!agent) throw new ApiError("NOT_FOUND", "Agent not found");
    // Match audit entries whose target mentions this agent's name (covers onboard/suspend/KYC/payouts).
    const name = agent.name.toLowerCase();
    const rows = this.store.audit
      .filter((e) => e.target.toLowerCase().includes(name))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
    return delay(rows);
  }

  async listAudit(filters: AuditFilters): Promise<Page<AuditEntry>> {
    this.requireAdmin();
    let rows = this.store.audit.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filters.q) {
      const q = filters.q.toLowerCase();
      rows = rows.filter(
        (e) =>
          e.action.toLowerCase().includes(q) ||
          e.target.toLowerCase().includes(q) ||
          e.actor.toLowerCase().includes(q),
      );
    }
    const offset = filters.cursor ? Number(filters.cursor) : 0;
    const items = rows.slice(offset, offset + filters.limit);
    const nextCursor = offset + filters.limit < rows.length ? String(offset + filters.limit) : null;
    return delay({ items, nextCursor });
  }

  // --- Settings & Reports [ADMIN] ---
  async getSettings(): Promise<AppSettings> {
    this.requireAdmin();
    return delay({ ...this.store.settings });
  }

  async updateSettings(input: UpdateSettingsInput): Promise<AppSettings> {
    this.requireAdmin();
    this.store.settings = { ...this.store.settings, ...input };
    this.audit("Updated settings", `Subscription ₱${input.subscriptionPrice} · share ₱${input.agentShare}`);
    return delay({ ...this.store.settings });
  }

  async getOutstandingLiability(): Promise<number> {
    this.requireAdmin();
    return delay(
      this.store.commissions
        .filter((c) => c.status === "APPROVED")
        .reduce((t, c) => t + c.amount, 0),
    );
  }

  async getReports(): Promise<ReportsSummary> {
    this.requireAdmin();
    // Refunded payments and reversed commissions are excluded from the financial picture.
    const payments = this.store.payments.filter((p) => p.status !== "REFUNDED");
    const commissions = this.store.commissions.filter((c) => c.status !== "REVERSED");
    const revenue = payments.reduce((t, p) => t + p.amount, 0);
    const totalCommissions = commissions.reduce((t, c) => t + c.amount, 0);
    const paidCommissions = commissions.filter((c) => c.status === "PAID").reduce((t, c) => t + c.amount, 0);
    const outstandingLiability = commissions.filter((c) => c.status === "APPROVED").reduce((t, c) => t + c.amount, 0);

    const agents = this.store.agents
      .map((a) => {
        const cs = commissions.filter((c) => c.agentId === a.id);
        return {
          agentId: a.id,
          name: a.name,
          subscriptions: cs.length,
          commissions: cs.reduce((t, c) => t + c.amount, 0),
        };
      })
      .sort((x, y) => y.commissions - x.commissions);

    const schools = this.store.schools
      .map((s) => {
        const ps = payments.filter((p) => p.schoolId === s.id);
        return {
          schoolId: s.id,
          name: s.name,
          agentName: this.store.agents.find((a) => a.id === s.agentId)?.name ?? "—",
          subscriptions: ps.length,
          collected: ps.reduce((t, p) => t + p.amount, 0),
        };
      })
      .sort((x, y) => y.subscriptions - x.subscriptions);

    return delay({
      subscriptions: payments.length,
      revenue,
      companyShare: revenue - totalCommissions,
      totalCommissions,
      paidCommissions,
      outstandingLiability,
      agents,
      schools,
    });
  }

  // --- Schools [ADMIN] ---
  private toSchoolView = (s: { id: string; agentId: string; name: string; createdAt: string }): SchoolView => ({
    ...s,
    agentName: this.store.agents.find((a) => a.id === s.agentId)?.name ?? "—",
  });

  async listSchools(): Promise<SchoolView[]> {
    this.requireAdmin();
    return delay(
      this.store.schools
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(this.toSchoolView),
    );
  }

  async getSchool(id: string): Promise<SchoolDetail> {
    this.requireAdmin();
    const s = this.store.schools.find((x) => x.id === id);
    if (!s) throw new ApiError("NOT_FOUND", "School not found");
    const payments = this.store.payments.filter((p) => p.schoolId === id && p.status !== "REFUNDED");
    const paymentIds = new Set(payments.map((p) => p.id));
    return delay({
      ...this.toSchoolView(s),
      subscriptionCount: payments.length,
      totalCollected: payments.reduce((t, p) => t + p.amount, 0),
      commissionsTotal: this.store.commissions
        .filter((c) => paymentIds.has(c.paymentId) && c.status !== "REVERSED")
        .reduce((t, c) => t + c.amount, 0),
    });
  }

  async listSchoolSubscriptions(
    schoolId: string,
    filters: SubscriptionFilters,
  ): Promise<Page<Payment>> {
    this.requireAdmin();
    let rows = this.store.payments
      .filter((p) => p.schoolId === schoolId)
      .sort((a, b) => b.datePaid.localeCompare(a.datePaid));
    if (filters.q) {
      const q = filters.q.toLowerCase();
      rows = rows.filter(
        (p) => p.payerName.toLowerCase().includes(q) || p.referenceNo.toLowerCase().includes(q),
      );
    }
    const offset = filters.cursor ? Number(filters.cursor) : 0;
    const limit = filters.limit;
    const items = rows.slice(offset, offset + limit);
    const nextCursor = offset + limit < rows.length ? String(offset + limit) : null;
    return delay({ items, nextCursor });
  }

  async createSchool(input: CreateSchoolInput): Promise<SchoolView> {
    this.requireAdmin();
    if (!this.store.agents.some((a) => a.id === input.agentId))
      throw new ApiError("NOT_FOUND", "Agent not found");
    const school = {
      id: `sc-${Date.now()}`,
      agentId: input.agentId,
      name: input.name,
      createdAt: new Date().toISOString(),
    };
    this.store.schools.push(school);
    this.audit("Added school", school.name);
    return delay(this.toSchoolView(school));
  }

  async assignSchool(id: string, input: AssignSchoolInput): Promise<SchoolView> {
    this.requireAdmin();
    const s = this.store.schools.find((x) => x.id === id);
    if (!s) throw new ApiError("NOT_FOUND", "School not found");
    if (!this.store.agents.some((a) => a.id === input.agentId))
      throw new ApiError("NOT_FOUND", "Agent not found");
    s.agentId = input.agentId;
    const view = this.toSchoolView(s);
    this.audit("Reassigned school", `${s.name} → ${view.agentName}`);
    return delay(view);
  }

  async updateSchool(id: string, input: UpdateSchoolInput): Promise<SchoolView> {
    this.requireAdmin();
    const s = this.store.schools.find((x) => x.id === id);
    if (!s) throw new ApiError("NOT_FOUND", "School not found");
    s.name = input.name;
    return delay(this.toSchoolView(s));
  }

  async deleteSchool(id: string): Promise<void> {
    this.requireAdmin();
    const s = this.store.schools.find((x) => x.id === id);
    if (!s) throw new ApiError("NOT_FOUND", "School not found");
    if (this.store.payments.some((p) => p.schoolId === id))
      throw new ApiError("CONFLICT", "School has subscription payments and can't be deleted.");
    this.store.schools = this.store.schools.filter((x) => x.id !== id);
    this.audit("Deleted school", s.name);
    return delay(undefined);
  }
}
