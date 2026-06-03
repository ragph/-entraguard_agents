# 📐 Entraguard Agent Commission Portal — Aligned Master Spec (v3)

> **Status:** Source of truth. On any conflict, **this file wins**.
>
> **Scope:** v1 commission portal + v2 Agent Management + the **v3 Entraguard business model**
> (§0.6, which overrides earlier commission/customer assumptions). Deferred items in §11.

---

## 0.6 v3 — Entraguard Business Model (authoritative; overrides earlier commission model)

**Product:** Entraguard, a school-access app sold as a **₱99/year subscription paid by parents**.

**How agents earn:** an agent gets Entraguard adopted at **schools** (an agent can hold **many
schools**). For **every parent at the agent's school who pays the ₱99 subscription**, the agent
earns a **flat ₱39 commission**. The remaining ₱60 is the company's. Renews yearly.

**This overrides the earlier `amount × rate` model.** Key changes from v2:

| v2 (superseded) | v3 (current) |
|---|---|
| Commission = `payment.amount × agent.rate` | Commission = **flat ₱39** per paid subscription |
| Per-agent `commissionRate` field | **Removed.** Global constants: `SUBSCRIPTION_PRICE = ₱99`, `AGENT_SHARE = ₱39` |
| "Customers" assigned to agent | **"Schools"** assigned to agent (rename) |
| Payment had no payer identity | Payment records the **parent/payer name** (each = one parent's yearly subscription) |

**Flow (v3):** admin records a parent's ₱99 subscription at a school → system creates a payment
(₱99, parent name) and a **PENDING commission of ₱39** for that school's agent → admin approves →
agent requests payout of approved ₱39s → admin completes → PAID. (State machines from §4 unchanged.)

**Entities (v3 deltas to §5):**
- `School` (was `Customer`): `id, agentId, name, createdAt`. Agent ⇒ many Schools.
- `Payment`: adds `payerName` (parent). `amount` defaults to `SUBSCRIPTION_PRICE` (₱99).
- `Commission`: `amount = AGENT_SHARE` (₱39); the `rate` field is dropped.
- `Agent`: `commissionRate` removed.

**API deltas (to §6):** `/customers*` → `/schools*`; `POST /payments` becomes "record subscription"
`{ schoolId, payerName, referenceNo, datePaid }` (amount + ₱39 commission derived server-side).

---

## 0.7 v3 — Admin Operations Suite (current)

Beyond the core loop, the admin gains a full operations toolkit. All are role-gated to `ADMIN`,
mock-first behind the same `ApiClient` seam, and follow the cursor-`Page<T>` pagination envelope.

**Settings** — the business model is no longer hardcoded. `SUBSCRIPTION_PRICE` / `AGENT_SHARE`
become **defaults** for a configurable `AppSettings { subscriptionPrice, agentShare, companyName }`.
`recordSubscription` reads the live settings (price → payment amount, share → commission amount);
historical records keep the rate they were created with. Validation: `agentShare ≤ subscriptionPrice`.
- `GET /settings`, `PATCH /settings`.

**Reports / Analytics** — `GET /reports` → `ReportsSummary`: revenue (Σ non-refunded payments),
companyShare (revenue − commissions), totalCommissions, paidCommissions, **outstandingLiability**
(Σ `APPROVED` = owed to agents), plus an **agent leaderboard** and **school performance** list.
Refunded payments and `REVERSED` commissions are excluded from all totals.

**Payments master list + refunds** — `GET /payments` (joined `PaymentView`: school, agent,
commissionStatus; searchable, paginated, status-filterable). `POST /payments/:id/refund` sets the
payment `REFUNDED` and **reverses** its commission (`→ REVERSED`). **Guarded:** refusing if the
commission is already `PAID`. This activates the `Payment.REFUNDED` + `Commission.REVERSED` statuses
(previously deferred placeholders).

**Payouts — queue + liability** — admin Payouts view surfaces **outstanding liability** (owed to
agents) and **pending-request count**, and orders the list actionable-first
(`REQUESTED → PROCESSING → done`). `GET /payouts/liability` (or derived).

**Audit Log** — `GET /audit` (searchable, paginated `AuditEntry { actor, action, target, createdAt }`).
Every money/account-sensitive mutation appends an entry attributed to the acting user: record
subscription, approve commission, payout transitions, agent onboard/suspend/reactivate/delete,
KYC verify/reject, school add/reassign/delete, settings update, **refund**.

**New ApiClient methods:** `getSettings`, `updateSettings`, `getReports`, `getOutstandingLiability`,
`listAudit`, `listPayments`, `refundPayment`. **Admin menu (final):** Dashboard · Commissions ·
Payouts · Agents · Schools · Payments · Reports · Audit Log · Settings. (Agents: Dashboard ·
Commissions · Payouts · Profile.)

---

## 0.5 v2 Scope Expansion — Agent Management

The system is now **two halves under one app, with separate accounts** (AGENT vs ADMIN):

1. **Agent Portal** (agent-facing, built in v1): dashboard, commissions, payouts — **plus** a new
   self-service **Profile & Settings** page (edit personal info + payout details, change password).
2. **Agent Management** (admin-facing, new in v2):
   - **Onboard agent accounts** — admin creates an agent (name, email, rate); system provisions a
     `User(AGENT)` with a **temporary password** the admin shares. Agent must change it on first login.
   - **Suspend / reactivate** — `Agent.status` toggles `ACTIVE`/`INACTIVE`. INACTIVE blocks login and
     stops new commissions from accruing.
   - **Full profiles + KYC** — extended profile fields and document uploads with a verification status
     (`PENDING → VERIFIED | REJECTED`), reviewed by admin.
   - **Customer / lead assignment** — admin creates customers and assigns/reassigns them to agents.

These were previously deferred; v2 pulls them into scope. **Frontend-first with mocks still applies**
(§2) — every new capability is added to the `ApiClient` interface and implemented in `MockApiClient`
first, mirroring the eventual backend contract.

---

## 0. Locked Decisions (resolves the 6 conflicts found across the files)

| # | Conflict / gap | Resolution |
|---|---|---|
| 1 | Stack ambiguity ("React/Next.js", "Express or NestJS", "PostgreSQL or MySQL") | **Frontend:** Vite + React + TypeScript + TailwindCSS + shadcn/ui. **Backend:** Express + TypeScript (REST). **DB:** PostgreSQL + Prisma. **Auth:** JWT. |
| 2 | No `users`/auth entity despite JWT + Admin role | Added a **`User`** entity (auth identity + role). `Agent` becomes a profile linked 1:1 to a `User`. Admins are `User`s with `role = ADMIN`. |
| 3 | Commission status flow underspecified | Defined an explicit **state machine** (§4). Statuses: `PENDING → APPROVED → PAID`, plus `REVERSED` (deferred edge case, modeled but inactive in MVP). |
| 4 | Payout table thin / status mismatch (`Processing/Completed/Rejected` vs schema) | Aligned **Payout** entity with `method` (GCASH/BANK) and statuses `REQUESTED → PROCESSING → COMPLETED | REJECTED`. |
| 5 | Edge cases (refund, duplicate, partial) not in schema | Modeled minimally: `reference_no` is **unique** (duplicate guard); `Payment.amount` supports partials; **refund → commission reversal is now implemented** (v3, §0.7) — `REFUNDED` / `REVERSED` statuses are active. |
| 6 | MVP boundary fuzzy | Locked **Strict MVP** = Dashboard, Commission Tracking, Payout Request, Admin Approval (§3). Everything else deferred (§11). |

---

## 1. System Overview

A web portal where **Agents** earn commissions from customer payments and request payouts,
and **Admins** verify payments, approve commissions, and process payouts.

**Two roles, one app, role-gated views:**
- **Agent** — sees only their own commissions, earnings, payouts; manages own profile & KYC.
- **Admin** — onboards/manages agents, reviews KYC, assigns customers, verifies payments,
  approves commissions, processes payouts.

**Core money flow:** payment recorded → commission auto-calculated (`amount × rate`) →
admin approves → agent requests payout of approved balance → admin marks payout paid.

**Agent lifecycle (v2):** admin onboards agent (temp password) → agent first login forces password
change → agent completes profile + uploads KYC docs → admin verifies KYC → agent fully active.
Admin can suspend (INACTIVE) / reactivate at any time.

---

## 2. Architecture

> **⚡ Current build phase: FRONTEND-FIRST WITH MOCKS.**
> No real backend is built yet. The React app talks to a typed **`ApiClient` interface**
> whose only implementation today is a **`MockApiClient`** (in-memory data + simulated
> latency, seeded from the §11 fixtures). The Express backend, Prisma, and Postgres in the
> diagram below are the **target** design — they get wired up later by adding a `HttpApiClient`
> that implements the same interface. **The UI must never call `fetch`/axios directly** — only
> through `ApiClient` — so the swap is a one-line provider change with zero UI rewrites.
> Sections §5, §6, §9 describe the eventual backend contract the mock must mirror exactly.

**Modular monolith**, two deployables (frontend SPA + backend API). Right-sized for the scale.

```
┌──────────────────────────────┐
│  React SPA (Vite + TS)       │
│  Tailwind + shadcn/ui        │
└──────────────┬───────────────┘
               │ REST / JSON (JWT Bearer)
┌──────────────▼───────────────┐
│  Express + TypeScript API    │
│  Layered per module:         │
│   routes → controller →      │
│   service → repository       │
│  Middleware: auth, role,     │
│   error, validation (Zod)    │
└──────────────┬───────────────┘
               │ Prisma
┌──────────────▼───────────────┐
│  PostgreSQL                   │
└──────────────────────────────┘
```

**Folder layout**

**Built now (frontend-first phase):**

```
/apps
  /web                      # React SPA (Vite + TS)
    /src
      /components/ui         # shadcn primitives
      /components/layout     # Sidebar, TopBar, Shell
      /components/modules    # StatCard, EarningsChart, CommissionTable, PayoutForm...
      /features              # dashboard, commissions, payouts, agents, auth (vertical slices)
      /lib
        /api
          ApiClient.ts       # the interface every feature depends on
          MockApiClient.ts   # in-memory impl + simulated latency  ← active now
          mockData.ts        # seed fixtures (mirrors §11 / seed.ts)
          index.ts           # exports the active client (mock today)
        auth.ts
        formatPHP.ts
      /pages                 # route components
/packages
  /shared                    # Zod schemas + TS types (single source of truth for FE & future BE)
```

**Deferred to backend-integration phase (designed in §5/§6/§9, not built yet):**

```
/apps
  /api                      # Express + TS backend
    /src/modules/{auth,agents,payments,commissions,payouts}
    /src/middleware          # auth, role, error, validate
    /src/lib                 # prisma client, jwt, money utils
    /prisma                  # schema.prisma, migrations, seed.ts
```

When the backend is ready: add `HttpApiClient.ts` implementing `ApiClient`, flip
`/lib/api/index.ts` to export it. No feature/UI code changes.

**Module boundary rule:** modules call each other only through their service interface — never another module's repository.

---

## 3. Core Modules

| Module | Agent capabilities | Admin capabilities |
|---|---|---|
| **Auth** | Login, logout, **first-login password change** | Login, logout |
| **Dashboard** | Earnings cards + chart + recent transactions (own data) | Aggregate view across all agents |
| **Commission Tracking** | List/filter/search own commissions; detail drawer | List all; **approve** pending commissions |
| **Payouts** | View available balance; **request** payout; payout history | List payout requests; **process** (complete/reject) |
| **Profile & Settings** (agent) | Edit personal info + payout details; upload KYC docs; change password | — |
| **Agent Management** (admin) | — | **Onboard** agents (temp password); **suspend/reactivate**; edit profile; **review/verify KYC** |
| **Schools** (admin) | — | Create schools; **assign/reassign** to agents; school detail (subscriptions, totals) |
| **Payments** (admin, v3 §0.7) | — | Master list of parent subscriptions; **refund** (reverses commission) |
| **Reports** (admin, v3 §0.7) | — | Revenue, company share, liability, **agent leaderboard**, school performance |
| **Audit Log** (admin, v3 §0.7) | — | Searchable trail of money/account actions, attributed to actor |
| **Settings** (admin, v3 §0.7) | — | Configure subscription price / agent share / company name |

Agent dashboard cards: **Total Earnings**, **Pending Commissions**, **Paid Commissions**, **Available for Withdrawal**. Chart: earnings over time (Daily/Weekly/Monthly). Plus a **Recent Transactions** list. New agents with no activity see a **welcome empty-state**; agents get a personalized **time-based greeting**. Admin Payouts adds an **outstanding-liability** metric + pending-first queue.

---

## 4. Domain State Machines

**Commission**
```
PENDING ──(admin approve)──> APPROVED ──(included in completed payout)──> PAID
   │                              │
   └──(payment refunded)──────────┴──> REVERSED   [ACTIVE v3 — see §0.7; blocked once PAID]
```
- Only **APPROVED** commissions count toward "Available for Withdrawal".
- A commission moves to **PAID** when the payout that includes it is **COMPLETED**.
- A refund (admin, Payments page) reverses the linked `PENDING`/`APPROVED` commission to **REVERSED**;
  refund is **blocked** once the commission is `PAID`.

**Payout**
```
REQUESTED ──(admin starts)──> PROCESSING ──> COMPLETED
                                          └─> REJECTED  (commissions revert to APPROVED)
```
- Requesting a payout **locks** the included APPROVED commissions (they can't be double-spent).
- On **REJECTED**, locked commissions return to APPROVED (available again).
- On **COMPLETED**, locked commissions become PAID.

**KYC Document (v2)**
```
PENDING ──(admin verify)──> VERIFIED
   │
   └────(admin reject)────> REJECTED ──(agent re-upload)──> PENDING
```
- An agent is considered **KYC-complete** when they have at least one VERIFIED document of each
  required type (MVP: a single `ID` document type is enough).

**Agent status (v2)**
```
ACTIVE ⇄ INACTIVE   (admin suspend / reactivate)
```
- **INACTIVE** blocks login and stops new commissions from being created for that agent.

---

## 5. Database Design (Prisma / PostgreSQL)

```
User 1───1 Agent
Agent 1───* Customer               (assignment; admin can reassign)
Agent 1───* Commission
Agent 1───* Payout
Agent 1───* KYCDocument            (v2)
Customer 1───* Payment
Payment 1───1 Commission           (one commission per payment in MVP)
Payout *───* Commission            (via PayoutItem join)
```

### Entities

```
User
  id                  uuid pk
  email               string unique
  passwordHash        string
  role                enum(AGENT, ADMIN)
  mustChangePassword  boolean default false    # v2: true after admin onboarding (temp password)
  createdAt           datetime

Agent                              # profile for role=AGENT users
  id              uuid pk
  userId          uuid fk -> User (unique)
  name            string
  email           string                       # mirror of User.email (display convenience)
  referralCode    string unique
  status          enum(ACTIVE, INACTIVE)
  commissionRate  decimal(5,4) nullable        # per-agent rate; null -> global default
  # --- v2 profile fields ---
  phone           string nullable
  address         string nullable
  kycStatus       enum(PENDING, VERIFIED, REJECTED) default PENDING
  payoutMethod    enum(GCASH, BANK) nullable   # default for payout form
  payoutDetails   string nullable              # account no / mobile no
  createdAt       datetime

KYCDocument                        # v2
  id            uuid pk
  agentId       uuid fk -> Agent
  type          enum(ID, SELFIE, PAYOUT_PROOF)
  fileName      string                         # mock stores name only; real BE stores file ref/URL
  status        enum(PENDING, VERIFIED, REJECTED)
  reviewNote    string nullable
  uploadedAt    datetime

Customer
  id            uuid pk
  agentId       uuid fk -> Agent               # assignment; admin can reassign
  name          string
  createdAt     datetime

Payment
  id            uuid pk
  customerId    uuid fk -> Customer
  amount        decimal(12,2)                  # supports partial amounts
  datePaid      datetime
  referenceNo   string unique                  # duplicate-payment guard
  status        enum(RECORDED, REFUNDED)       # REFUNDED deferred
  createdAt     datetime

Commission
  id            uuid pk
  agentId       uuid fk -> Agent
  paymentId     uuid fk -> Payment (unique)
  rate          decimal(5,4)                   # e.g. 0.1000 = 10%
  amount        decimal(12,2)                  # = payment.amount * rate
  status        enum(PENDING, APPROVED, PAID, REVERSED)
  approvedAt    datetime nullable
  createdAt     datetime

Payout
  id            uuid pk
  agentId       uuid fk -> Agent
  totalAmount   decimal(12,2)
  method        enum(GCASH, BANK)
  status        enum(REQUESTED, PROCESSING, COMPLETED, REJECTED)
  requestedAt   datetime
  processedAt   datetime nullable
  rejectionNote string nullable

PayoutItem                          # join: which commissions are in a payout
  id            uuid pk
  payoutId      uuid fk -> Payout
  commissionId  uuid fk -> Commission (unique)   # a commission belongs to ≤1 payout
```

**Money handling:** all currency as `decimal`, never float. Commission computed server-side and stored — never recomputed on read.

**Indexes:** `Commission(agentId, status)`, `Payment(referenceNo)` unique, `Payout(agentId, status)`.

---

## 6. API Design (REST, `/api/v1`)

**Conventions:** JWT `Authorization: Bearer <token>`; error envelope `{ error: { code, message, details } }`; cursor pagination `?limit=&cursor=`; all inputs validated with Zod (shared package).

```
# Auth
POST   /auth/login                 { email, password } -> { accessToken, user, mustChangePassword }
                                   (rejects INACTIVE agents — 403 ACCOUNT_SUSPENDED)
POST   /auth/refresh
POST   /auth/logout
POST   /auth/change-password       { currentPassword, newPassword } (clears mustChangePassword)

# Dashboard
GET    /dashboard/summary          role-aware cards + chart series
                                   ?range=daily|weekly|monthly

# Commissions
GET    /commissions                ?status=&from=&to=&q=&cursor=&limit=
                                   (agent: own only; admin: all)
GET    /commissions/:id            full breakdown (payment, rate, customer)
PATCH  /commissions/:id/approve    [ADMIN] PENDING -> APPROVED

# Payouts
GET    /payouts                    (agent: own; admin: all)
GET    /payouts/balance            [AGENT] available = sum(APPROVED, unlocked)
POST   /payouts                    [AGENT] { amount, method } -> creates REQUESTED
PATCH  /payouts/:id/process        [ADMIN] -> PROCESSING
PATCH  /payouts/:id/complete       [ADMIN] -> COMPLETED (commissions -> PAID)
PATCH  /payouts/:id/reject         [ADMIN] { note } -> REJECTED (commissions revert)

# Agent Management (admin)
GET    /agents                     [ADMIN] list (with kycStatus, status)
GET    /agents/:id                 [ADMIN] full profile + documents
POST   /agents                     [ADMIN] onboard { name, email, commissionRate? }
                                   -> creates User(AGENT, mustChangePassword=true) + Agent;
                                      returns { agent, tempPassword }
PATCH  /agents/:id                 [ADMIN] update profile (rate, phone, address, payout details)
PATCH  /agents/:id/status          [ADMIN] ACTIVE/INACTIVE (suspend/reactivate)
GET    /agents/:id/documents       [ADMIN] list KYC docs
PATCH  /documents/:id/review       [ADMIN] { status: VERIFIED|REJECTED, note? }

# Agent self-service profile
GET    /me/profile                 [AGENT] own Agent profile + documents
PATCH  /me/profile                 [AGENT] { phone, address, payoutMethod, payoutDetails }
POST   /me/documents               [AGENT] { type, fileName } -> uploads KYC doc (PENDING)

# Customers (admin)
GET    /customers                  [ADMIN] list (with assigned agent)
POST   /customers                  [ADMIN] { name, agentId }
PATCH  /customers/:id/assign       [ADMIN] { agentId } reassign

# Payments (admin) — entry point that triggers commission calc
POST   /payments                   [ADMIN] { customerId, amount, referenceNo, datePaid }
                                   -> auto-creates PENDING commission (skipped if agent INACTIVE)
```

**Commission auto-calc** happens in the `payments` service on `POST /payments`: looks up the customer's agent, applies the configured `rate`, creates the `Commission` (PENDING) in the same DB transaction. Duplicate `referenceNo` → `409 CONFLICT`.

> **Commission rate source (MVP):** uses `Agent.commissionRate` if set; otherwise falls
> back to the global `DEFAULT_COMMISSION_RATE` from config/env. Admin can set the per-agent
> rate via `PATCH /agents/:id` (rate field). Tiered / multi-level rules remain **deferred** (§11).

---

## 7. Frontend Structure

```
App
 ├── AuthGuard (redirects if no token; forces /change-password if mustChangePassword)
 ├── AppShell
 │    ├── Sidebar (role-aware nav)
 │    ├── TopBar (search, notifications stub, profile menu)
 │    └── <Outlet/>
 │         ├── DashboardPage     (cards grid + chart + recent table)
 │         ├── CommissionsPage   (filters bar + data table + detail drawer)
 │         ├── PayoutsPage        (balance card + request form + history table)
 │         ├── ProfilePage        [AGENT] (personal info, payout details, KYC upload, change pw)
 │         ├── AgentsPage         [ADMIN] (agents table + onboard dialog)
 │         ├── AgentDetailPage    [ADMIN] (profile edit, suspend/reactivate, KYC review)
 │         └── CustomersPage      [ADMIN] (customers table + create + assign)
 ├── LoginPage
 └── ChangePasswordPage   (first-login forced flow)
```

**Component layers** (per UI/UX standard):
- `/components/ui` — shadcn primitives (Button, Card, Table, Dialog, Input, Badge…)
- `/components/layout` — Sidebar, TopBar, AppShell
- `/components/modules` — StatCard, EarningsChart, CommissionTable, PayoutForm, StatusBadge

**Mandatory UI states** on every interactive component: default, hover, focus, active, disabled, loading (skeletons), error, empty.

---

## 8. State Management

| State | Tool |
|---|---|
| Server data (commissions, payouts, summary) | **TanStack Query** — query/mutation fns call `ApiClient`, which is `MockApiClient` for now (see §2). Same hooks work unchanged once the real `HttpApiClient` is swapped in. |
| Auth/session | React context + token in memory; refresh token httpOnly cookie |
| UI state (drawers, filters) | Local state / URL search params |
| Forms | React Hook Form + Zod (shared schemas) |

No Redux — unnecessary at this scale.

---

## 9. Security Model

- **Auth:** JWT access token (15 min) + httpOnly refresh cookie (rotating, server-revocable). Passwords hashed with **argon2/bcrypt**.
- **Onboarding (v2):** admin-provisioned temp password; `mustChangePassword` forces a password change before any other action. Suspended (INACTIVE) agents are rejected at login.
- **RBAC:** two roles. `requireRole(ADMIN)` middleware on all admin endpoints; `/me/*` endpoints are AGENT-scoped to the caller.
- **Ownership scoping:** agent requests are auto-filtered to `agentId = currentUser.agent.id` at the repository layer — an agent can never read another agent's data or another agent's KYC docs (IDOR guard).
- **Validation:** Zod at every API boundary; Prisma parameterized queries.
- **Money integrity:** approvals, payout completion/rejection run in **DB transactions** with status-precondition checks (no double-spend, no double-approve).
- **Headers/CORS:** Helmet + CORS allowlist; HTTPS only.

---

## 10. Design System Constraints (from UI/UX standard)

- **Spacing:** strict 4/8pt grid (`p-4`, `gap-6`).
- **Typography:** clear scale `text-sm → text-2xl`; restrained headings.
- **Color:** neutral base + 1 primary accent + semantic (success/warning/error). Status badges map to commission/payout states.
- **Quality bar:** Linear/Stripe/Vercel/Notion level. Micro-interactions `transition duration-200`, no over-animation.
- **Responsive:** mobile-first; sidebar collapses to drawer on mobile.
- **Accessibility:** semantic HTML, keyboard nav, visible focus rings, AA contrast.

---

## 11. Out of MVP (Deferred — modeled but not built)

- Server-side CSV export (client-side export of loaded commissions is implemented; full server export deferred)
- Real-time notifications / WebSockets (top-bar bell shows an honest empty state for now)
- Real file storage for KYC docs (mock/back end stores filename + status only; no actual upload/preview)
- Email delivery for onboarding/invites (admin shares temp password manually)
- Partial-payment splitting logic beyond storing the amount
- Per-agent / tiered / multi-level commission rules
- Bonuses / commission tiers

**Pulled INTO scope by v2 (§0.5):** Profile & Settings page, agent onboarding, suspend/reactivate,
KYC document workflow (metadata only), customer assignment.

**Pulled INTO scope by v3 (§0.7):** configurable Settings (price/share), Reports/analytics
(incl. agent leaderboard), Payments master list, **refund → commission reversal**, **audit log**,
payout liability/queue. (Previously listed here as deferred — now built, mock-first.)

---

## 12. Resolved Decisions

1. **Currency — PHP (₱).** Display as `₱1,234.56` (peso sign, comma thousands, 2 decimals). Stored as `decimal`; formatting handled by a shared `formatPHP()` helper on the frontend.
2. **Commission — flat ₱39 share per ₱99 subscription (v3, §0.6).** Global constants `SUBSCRIPTION_PRICE = 99`, `AGENT_SHARE = 39`. No per-agent rate. (Superseded the v2 percentage model.)
3. **Seed data — yes.** `prisma/seed.ts` provisions: 1 admin user, 2 agents (with users + rates), a few customers, sample payments (auto-generating PENDING commissions), and one APPROVED commission for payout testing.
4. **Deployment — local-only for now.** Dockerized PostgreSQL via `docker-compose`, both apps run locally (`api` on :4000, `web` on :5173). No cloud host this phase.

---

*End of v2 master spec. Build proceeds from this document.*
