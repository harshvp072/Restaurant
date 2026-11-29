# Restaurant Management System (RMS)

A production-ready, full-stack Restaurant ERP platform built with **React + TypeScript** (frontend) and **Spring Boot 3** (backend), backed by **Supabase (PostgreSQL)**.

---

## Features

| Module | Description |
|--------|-------------|
| **Dashboard** | Live KPIs — revenue, profit, food cost %, low stock, pending orders |
| **POS** | Full-featured Point of Sale with cart, discounts, taxes, payment methods |
| **Orders** | Complete order lifecycle from Pending → Completed with real-time status |
| **Kitchen Display** | KDS with preparation timers, item-level status updates |
| **Table Management** | Visual floor layout, status tracking, table assignment |
| **Reservations** | Customer reservation booking and management |
| **Menu Management** | Categories, items, variants, add-ons, images, availability |
| **Recipe Management** | Ingredient-level costing with automatic cost calculation |
| **Inventory** | Real-time stock tracking, low-stock alerts, expiry tracking |
| **Stock Movements** | Complete audit ledger of every inventory transaction |
| **Suppliers** | Supplier profiles, purchase orders, goods receipt |
| **Employees** | Employee management, attendance, shifts, payroll |
| **Customers** | CRM with order history, loyalty points, spending analytics |
| **Expenses** | Expense tracking with categories and payment methods |
| **P&L Reports** | Actual financial statements using real consumption data |
| **Multi-branch** | Each branch has independent data with consolidated reports |
| **Auth & RBAC** | JWT authentication, 7 roles, restaurant-level data isolation |

---

## Technology Stack

### Frontend
- React 18 + TypeScript + Vite
- Tailwind CSS + shadcn/ui (Radix UI)
- TanStack Query v5 (server state)
- React Router v6
- React Hook Form + Zod
- Recharts (visualizations)
- Zustand (auth/theme state)
- Axios with JWT auto-refresh

### Backend
- Spring Boot 3.3 (Java 21+)
- Spring Security 6 (JWT / BCrypt)
- Spring Data JPA + Hibernate 6
- Flyway (database migrations)
- PostgreSQL (via Supabase)
- MapStruct + Lombok
- SpringDoc OpenAPI (Swagger UI)

### Database
- Supabase (managed PostgreSQL 15)
- Full relational schema with foreign keys, indexes, soft deletes
- UUID primary keys, NUMERIC(15,4) for financial values

---

## Quick Start

### Prerequisites
- Java 21+ (`java --version`)
- Maven 3.9+ (`mvn --version`)
- Node.js 18+ (`node --version`)
- A [Supabase](https://supabase.com) account (free tier works)

---

### 1. Set Up Supabase Database

1. Create a new Supabase project at https://supabase.com/dashboard
2. Go to **Project → Settings → Database**
3. Copy your connection string (Direct connection, port 5432)
4. The Flyway migrations will automatically create all tables on first run

---

### 2. Configure Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
SUPABASE_DB_URL=jdbc:postgresql://<project>.supabase.co:5432/postgres
SUPABASE_DB_USERNAME=postgres
SUPABASE_DB_PASSWORD=<your-supabase-db-password>
JWT_SECRET=<generate-with: openssl rand -base64 64>
CORS_ORIGINS=http://localhost:5173
```

Start the backend:
```bash
# Windows (PowerShell)
$env:SUPABASE_DB_URL="jdbc:postgresql://..."; $env:SUPABASE_DB_PASSWORD="..."; $env:JWT_SECRET="..."; mvn spring-boot:run

# Or using the .env file with a tool like dotenv
mvn spring-boot:run
```

Backend starts on **http://localhost:8080**

Swagger UI: **http://localhost:8080/swagger-ui.html**

---

### 3. Configure Frontend

```bash
cd frontend
cp .env.example .env
# .env already defaults to http://localhost:8080/api/v1
npm install
npm run dev
```

Frontend starts on **http://localhost:5173**

---

### 4. Demo Login

| Role | Email | Password |
|------|-------|----------|
| Owner | owner@spicegardenrestaurant.com | Owner@1234 |
| Manager | manager@spicegardenrestaurant.com | Manager@1234 |
| Cashier | cashier@spicegardenrestaurant.com | Cashier@1234 |
| Super Admin | admin@rms.local | Admin@1234 |

---

## Docker Deployment

```bash
# Create docker .env
cat > docker/.env << EOF
SUPABASE_DB_URL=jdbc:postgresql://...
SUPABASE_DB_USERNAME=postgres
SUPABASE_DB_PASSWORD=...
JWT_SECRET=...
CORS_ORIGINS=http://localhost:3000
EOF

# Build and start
cd docker
docker-compose up --build
```

App available at **http://localhost:3000**

---

## Project Structure

```
restaurent/
├── docs/                   # Architecture, schema, API design docs
├── frontend/               # React + TypeScript SPA
│   └── src/
│       ├── features/       # Feature-scoped modules (menu, pos, orders, etc.)
│       ├── components/     # Shared UI components
│       ├── lib/            # API client, utilities
│       └── store/          # Zustand state (auth, theme)
├── backend/                # Spring Boot API
│   └── src/main/java/com/rms/
│       ├── auth/           # JWT authentication
│       ├── menu/           # Menu management
│       ├── recipe/         # Recipe management + cost calculation
│       ├── inventory/      # Ingredient + stock management
│       ├── order/          # Order processing + inventory deduction
│       ├── reports/        # Dashboard + P&L
│       └── ...             # Other modules
└── docker/                 # Docker Compose configuration
```

---

## Key Business Logic

### Automatic Inventory Deduction
When an order is confirmed, the system:
1. Looks up the recipe linked to each menu item
2. Calculates required ingredient quantities using unit conversion (g→kg, ml→L, etc.)
3. Scales quantities by order quantity
4. Deducts from inventory in a single database transaction
5. Records each deduction in the inventory_transactions ledger

If an order is cancelled, the inventory deduction is automatically reversed.

### Recipe Cost Calculation
```
Cost contribution = (avgPurchaseCost per kg) × (recipeQuantity in kg)

Example — Paneer Butter Masala:
  Paneer:  200g × (₹400/kg) = ₹80.00
  Butter:   30g × (₹500/kg) = ₹15.00
  Tomato:  150g × (₹40/kg)  = ₹6.00
  ...
  Total cost per serving = ₹107.50
  Selling price = ₹320
  Gross profit = ₹212.50
  Food cost % = 33.6%
```

### P&L Calculation
- **Revenue** = Completed order totals − discounts − refunds
- **COGS** = Actual ingredient consumption cost (from inventory_transactions, not purchase cost)
- **Gross Profit** = Revenue − COGS
- **Operating Expenses** = Recorded expenses (salaries, rent, utilities, etc.)
- **Net Profit** = Gross Profit − Operating Expenses

---

## API Documentation

After starting the backend, visit:
```
http://localhost:8080/swagger-ui.html
```

All endpoints follow the pattern:
```
GET /api/v1/branches/{branchId}/menu/items
POST /api/v1/branches/{branchId}/orders
PUT /api/v1/branches/{branchId}/orders/{id}/status
```

---

## Database Migrations

Flyway runs automatically on startup.

| Version | Description |
|---------|-------------|
| V1 | Initial schema — all tables |
| V2 | Seed data — demo restaurant, users, ingredients, recipes |

To reset: drop all tables in Supabase SQL editor and restart the backend.

---

## Environment Variables Reference

### Backend
| Variable | Required | Description |
|----------|----------|-------------|
| SUPABASE_DB_URL | ✓ | JDBC connection URL |
| SUPABASE_DB_USERNAME | ✓ | Database username |
| SUPABASE_DB_PASSWORD | ✓ | Database password |
| JWT_SECRET | ✓ | HS256 signing key (min 32 chars) |
| CORS_ORIGINS | ✓ | Comma-separated allowed origins |
| SPRING_PROFILE | | `dev` or `prod` (default: dev) |

### Frontend
| Variable | Default | Description |
|----------|---------|-------------|
| VITE_API_URL | http://localhost:8080/api/v1 | Backend API base URL |
