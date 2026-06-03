# 📌 Project: Agent Commission Portal System

## 🎯 Objective
Build a web-based portal where agents can:
- Track commissions per customer payment
- View earnings in real-time
- Request payouts
- See detailed breakdown of each transaction

Admins can:
- Manage agents
- Configure commission rules
- Approve payments and payouts
- Monitor financial liabilities

---

# 🏗️ SYSTEM ARCHITECTURE

## 1. User Roles

### Agent
- View dashboard
- Track commissions
- Request payouts

### Admin
- Manage agents
- Verify payments
- Approve commissions
- Process payouts

---

# 🧩 CORE MODULES

## A. Dashboard Module

### Features:
- Total Earnings Card
- Pending Commissions Card
- Paid Commissions Card
- Available for Withdrawal Card
- Earnings Chart (Daily / Weekly / Monthly)
- Recent Transactions Table

---

## B. Commission Tracking Module

### Features:
- List all commissions
- Filter by:
  - Date range
  - Status (Pending / Approved / Paid)
- Search by customer name
- Export CSV

---

## C. Transaction Details Module

### Features:
- Payment Amount
- Commission Rate
- Commission Earned
- Customer Info
- Payment Date
- Status

---

## D. Payout Module

### Features:
- Show Available Balance
- Request Withdrawal Form:
  - Amount
  - Payment Method (GCash / Bank)
- Payout History Table
- Status:
  - Processing
  - Completed
  - Rejected

---

## E. Profile & Settings Module

### Features:
- Personal Info
- Payment Details
- Security Settings

---

# 🔄 SYSTEM FLOW

## 1. Payment Event
- Customer makes payment
- System records transaction

## 2. Commission Calculation
commission = payment_amount × commission_rate

## 3. Commission Record Created
- Status: Pending

## 4. Admin Approval
- Status → Approved

## 5. Agent Withdrawal Request
- Moves to payout queue

## 6. Admin Payout Processing
- Status → Paid

---

# 🗄️ DATABASE SCHEMA

## Agents
- id
- name
- email
- referral_code
- status

## Customers
- id
- name
- agent_id

## Payments
- id
- customer_id
- amount
- date_paid
- status
- reference_no

## Commissions
- id
- agent_id
- payment_id
- amount
- rate
- status (pending, approved, paid)
- created_at

## Payouts
- id
- agent_id
- total_amount
- status
- requested_at
- paid_at

---

# 🎨 UI/UX SPECIFICATION

## Layout
- Sidebar Navigation (left)
- Top Bar (search, notifications, profile)
- Main Content Area (cards + tables)

---

## Pages

### 1. Dashboard
- Earnings cards
- Line chart
- Recent transactions table

---

### 2. Commissions Page
- Table view
- Filters
- Export button

---

### 3. Transaction Details
- Modal or separate page
- Breakdown of commission

---

### 4. Payout Page
- Available balance
- Withdrawal form
- History table

---

### 5. Profile Page
- Editable form

---

# ⚙️ TECH STACK

## Frontend
- React / Next.js
- Tailwind CSS

## Backend
- Node.js (Express or NestJS)

## Database
- PostgreSQL or MySQL

## Optional
- WebSockets (real-time updates)

---

# 🔐 IMPORTANT FEATURES

- Audit Logs (track all changes)
- Real-time notifications
- Commission breakdown visibility
- Manual adjustments (admin)
- Role-based access control

---

# 🚫 EDGE CASES TO HANDLE

- Refunds → reverse commission
- Duplicate payments
- Partial payments
- Delayed commission release

---

# 🚀 MVP SCOPE

Include ONLY:
- Dashboard
- Commission tracking
- Payout request
- Admin approval system

---

# 📈 FUTURE FEATURES

- Multi-level commissions
- Leaderboard
- Bonuses
- Commission tiers