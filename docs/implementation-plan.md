# Implementation Plan

## Phase 1 — Project Architecture & Documentation ✅
- [x] requirements.md
- [x] architecture.md
- [x] database-schema.md
- [x] implementation-plan.md
- [x] API-design.md

## Phase 2 — Foundation
- [ ] Initialize React + TypeScript + Vite frontend
- [ ] Install and configure Tailwind CSS, shadcn/ui
- [ ] Set up React Router, TanStack Query, Zustand
- [ ] Create application layout: Sidebar, Header, Breadcrumb
- [ ] Light/dark mode implementation
- [ ] Initialize Spring Boot backend project (Maven)
- [ ] Configure Supabase PostgreSQL connection
- [ ] Set up Flyway migrations
- [ ] Implement JWT authentication (login, register, refresh)
- [ ] Implement role-based security
- [ ] Create API response wrappers and global exception handler
- [ ] Set up Swagger/OpenAPI

## Phase 3 — Core Restaurant Setup
- [ ] Restaurant and branch management APIs + UI
- [ ] Menu category and item management
- [ ] Ingredient categories and ingredient CRUD
- [ ] Recipe management with ingredient linking
- [ ] Recipe cost calculation engine
- [ ] Supplier management

## Phase 4 — Restaurant Operations
- [ ] Table management with visual floor layout
- [ ] POS — full order creation flow
- [ ] Order management module
- [ ] Kitchen Display System
- [ ] Payment processing
- [ ] Invoice generation
- [ ] Inventory transaction recording
- [ ] Automatic stock deduction on order confirm
- [ ] Purchase order management
- [ ] Goods receipt and inventory update

## Phase 5 — Workforce
- [ ] Employee management CRUD
- [ ] Attendance check-in/out
- [ ] Shift scheduling
- [ ] Leave management
- [ ] Payroll processing

## Phase 6 — Financial Management
- [ ] Expense management
- [ ] Accounting entries
- [ ] P&L calculation engine
- [ ] Financial reports
- [ ] Export to PDF/Excel

## Phase 7 — Analytics & Customer App
- [ ] Executive dashboard with live metrics
- [ ] Sales analytics charts
- [ ] Product performance reports
- [ ] Inventory analytics
- [ ] Customer-facing ordering app
- [ ] Notifications center
- [ ] Reservations

## Phase 8 — Polish & Deployment
- [ ] Settings and admin panel
- [ ] Audit logs
- [ ] User management
- [ ] Docker configuration
- [ ] README with deployment guide
- [ ] Integration tests for critical business logic

---

## Prioritization for Implementation

Given the breadth of this project, the implementation order is:

1. **Backend foundation** — auth, restaurant/branch, security
2. **Frontend skeleton** — layout, routing, auth pages
3. **Menu + Recipe + Inventory** — the core data model everything else depends on
4. **POS + Orders** — the primary revenue-generating workflow
5. **Dashboard** — surfaces all metrics
6. **Suppliers + Purchases** — inventory restocking
7. **Employees + Payroll**
8. **Expenses + P&L**
9. **Reports + Analytics**
10. **Customer App**
11. **Docker + Docs**
