# Restaurant Management System — Requirements

## Overview

A production-ready, multi-tenant Restaurant ERP SaaS platform that enables restaurant owners,
managers, kitchen staff, cashiers, inventory managers, and customers to manage every aspect
of restaurant operations from a single system.

## Database

**Supabase** (managed PostgreSQL) is used as the database.
- Supabase provides the PostgreSQL instance, connection pooling via PgBouncer, Row Level Security (RLS), and real-time subscriptions.
- Backend connects via JDBC using the Supabase direct connection string (port 5432) or Transaction mode pooler (port 6543).
- Flyway handles all schema migrations; RLS policies are defined in migration scripts.
- Supabase Auth is NOT used — the backend implements its own JWT authentication to maintain full control over roles and permissions.

## Functional Requirements

### FR-001 — Authentication & Authorization
- JWT-based login with refresh token rotation.
- Roles: SUPER_ADMIN, OWNER, MANAGER, CASHIER, KITCHEN_STAFF, INVENTORY_MANAGER, CUSTOMER.
- Every API endpoint is protected; roles determine accessible resources.
- Restaurant-level data isolation enforced at service and RLS level.

### FR-002 — Multi-Branch Support
- One Owner account may manage multiple restaurant branches.
- Each branch has independent inventory, employees, tables, orders, and financials.
- Consolidated cross-branch reports available to Owners and Super Admins.

### FR-003 — Dashboard
- Real-time metrics: revenue, orders, AOV, gross profit, net profit, food cost %, low-stock alerts.
- Charts: revenue over time, sales by category, top/bottom items, expense breakdown.
- Date filters: Today, Yesterday, 7 days, 30 days, This Month, Custom.
- All numbers sourced from live database aggregations.

### FR-004 — Point of Sale (POS)
- Table/takeaway/delivery selection.
- Category and search-based menu browsing.
- Cart with quantity, discounts, special instructions, variants.
- Tax and service charge application.
- Multiple payment methods (Cash, Card, UPI, Other).
- Invoice generation and receipt printing.
- Hold/resume orders, split bills.

### FR-005 — Table Management
- Visual floor layout.
- Table statuses: Available, Occupied, Reserved, Cleaning.
- Assign/transfer/merge orders between tables.

### FR-006 — Menu Management
- Categories, items, variants, add-ons.
- Images, descriptions, pricing, tax, availability.
- Veg/non-veg flag, availability schedule.
- Each item optionally linked to a recipe.

### FR-007 — Recipe Management (Core)
- Recipe with ingredients list (ingredient, quantity, unit).
- Auto cost calculation: (ingredient purchase cost / purchase unit size) × recipe quantity.
- Displays: total cost, cost per serving, selling price, gross profit, food cost %.
- On order confirmation, deducts ingredient quantities from inventory per recipe × order quantity.
- On order cancellation, reverses deduction.
- Recipe cost history tracked when ingredient prices change.

### FR-008 — Inventory Management
- Ingredients with current stock, min/max levels, unit, storage location, expiry.
- Stock-in, stock-out, adjustment, wastage recording.
- Inventory transactions ledger.
- Low-stock and expiry alerts.
- Batch tracking and valuation (weighted average cost).

### FR-009 — Supplier & Purchase Management
- Supplier CRUD with payment terms, outstanding balance.
- Purchase orders with line items, GST, status workflow.
- On goods receipt, inventory increases and purchase cost updates weighted average.
- Supplier payment recording, outstanding balance tracking.

### FR-010 — Employee Management
- Employee profile, role, department, salary, joining date.
- Attendance (check-in/out), shift scheduling, leave management.
- Payroll processing with payslip generation.
- Overtime tracking.

### FR-011 — Customer Management & CRM
- Customer profiles, order history, total spend, loyalty points.
- Feedback and ratings.
- VIP/membership identification.

### FR-012 — Order & Kitchen Management
- Order lifecycle: Pending → Confirmed → Preparing → Ready → Served → Completed / Cancelled.
- Kitchen Display System (KDS) view.
- Preparation timers, priority orders, special instructions.
- Refund handling.

### FR-013 — Expense Management
- Expense categories, recurring expenses.
- Payment method, receipt upload.
- When payroll is processed, creates corresponding expense record.

### FR-014 — Profit & Loss Reporting
- Revenue: food + beverage + other − discounts − refunds.
- COGS: actual ingredient consumption cost (from inventory transactions), not purchase cost.
- Gross Profit = Revenue − COGS.
- Operating Expenses = salaries + rent + utilities + marketing + other recorded expenses.
- Net Operating Profit = Gross Profit − Operating Expenses.
- Daily / Weekly / Monthly / Yearly / Custom range.
- Export to PDF and Excel.

### FR-015 — Reports & Analytics
- Sales, product performance, category sales, recipe profitability.
- Inventory, consumption, wastage, supplier, purchase.
- Attendance, payroll, expense, P&L, tax, customer reports.
- Date filters, sort, search, pagination, CSV/Excel/PDF export.

### FR-016 — Reservations
- Customer name, date, time, party size, table, special requests, status.
- Reservation history and cancellation.

### FR-017 — Customer-Facing Ordering App
- Menu browsing, cart, checkout, dine-in/takeaway/delivery.
- Order tracking, history, ratings.
- Mobile-first design.

### FR-018 — Settings & Administration
- Restaurant profile, branding, hours, GST, tax, service charges.
- Invoice configuration, currency.
- User management, role/permission management.
- Notification preferences, audit logs.

## Non-Functional Requirements

| ID | Requirement |
|----|------------|
| NFR-001 | API response time < 500 ms for typical queries |
| NFR-002 | Database transactions used for all multi-step writes |
| NFR-003 | Soft-delete for entities where data must be preserved for audit |
| NFR-004 | All financial values stored as NUMERIC(15,4) |
| NFR-005 | Passwords hashed with BCrypt (strength 12) |
| NFR-006 | JWT access token TTL: 15 min; refresh token TTL: 7 days |
| NFR-007 | Rate limiting on auth endpoints |
| NFR-008 | CORS restricted to configured origins |
| NFR-009 | All sensitive actions recorded in audit_logs |
| NFR-010 | API documented with OpenAPI 3.1 / Swagger UI |
| NFR-011 | Frontend responsive: desktop (1280px+), tablet (768px), mobile (375px) |
| NFR-012 | Light and dark mode support |
