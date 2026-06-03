Build a full-stack Agent Commission Portal System with the following requirements:

Frontend:
- Create a modern SaaS dashboard UI
- Include pages: Dashboard, Commissions, Transaction Details, Payouts, Profile

Backend:
- Use Node.js (Express)
- REST API structure
- Implement authentication (JWT)

Database:
- Use PostgreSQL
- Tables: Agents, Customers, Payments, Commissions, Payouts

Core Logic:
- When a payment is created, automatically calculate commission
- Commission = payment_amount × rate
- Store commission with status = pending
- Admin can approve commissions
- Agents can request payouts
- Admin can mark payouts as paid

UI Requirements:
- Dashboard with earnings cards and chart
- Table with filters and search
- Clean, modern design (like Stripe dashboard)

Additional:
- Add status system (Pending, Approved, Paid)
- Add audit logs
- Add API endpoints for all modules

Goal:
Produce a working MVP with clean UI and scalable architecture.