# System Architecture

## High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                          CLIENTS                                │
│  React SPA (Admin)          React SPA (Customer Portal)        │
│  Port 5173 (dev)            Port 5174 (dev)                     │
└───────────────────────┬────────────────────────┬───────────────┘
                        │  HTTPS / REST + JSON   │
                        ▼                        ▼
┌─────────────────────────────────────────────────────────────────┐
│               Spring Boot API Gateway                           │
│               Port 8080                                         │
│  Spring Security (JWT)  │  CORS  │  Rate Limiting               │
│  OpenAPI / Swagger UI   │  Global Exception Handler             │
└───────────────────────┬─────────────────────────────────────────┘
                        │  JDBC (HikariCP)
                        ▼
┌─────────────────────────────────────────────────────────────────┐
│               Supabase (PostgreSQL 15)                          │
│  Flyway Migrations  │  Row Level Security  │  Indexes           │
│  NUMERIC precision  │  UUID PKs            │  Soft deletes       │
└─────────────────────────────────────────────────────────────────┘
```

## Frontend Architecture

```
frontend/
├── public/
├── src/
│   ├── app/                  # App root, providers, router
│   ├── assets/               # Static images, icons
│   ├── components/
│   │   ├── ui/               # shadcn/ui base components
│   │   ├── layout/           # Sidebar, Header, Breadcrumb
│   │   ├── charts/           # Recharts wrappers
│   │   └── shared/           # DataTable, Modal, Form, etc.
│   ├── features/             # Feature-scoped modules
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── pos/
│   │   ├── tables/
│   │   ├── menu/
│   │   ├── recipes/
│   │   ├── inventory/
│   │   ├── suppliers/
│   │   ├── employees/
│   │   ├── customers/
│   │   ├── orders/
│   │   ├── kitchen/
│   │   ├── expenses/
│   │   ├── finance/
│   │   ├── reports/
│   │   ├── reservations/
│   │   └── settings/
│   ├── hooks/                # Shared custom hooks
│   ├── lib/                  # API client, utils, constants
│   ├── store/                # Zustand global state
│   ├── types/                # Shared TypeScript types
│   └── customer-app/         # Customer-facing portal
└── ...config files
```

### Key Frontend Libraries
| Library | Purpose |
|---------|---------|
| React 18 + TypeScript | UI framework |
| Vite | Build tool |
| Tailwind CSS 3 | Utility CSS |
| shadcn/ui (Radix UI) | Accessible component library |
| React Router v6 | Client-side routing |
| TanStack Query v5 | Server state, caching, mutations |
| React Hook Form + Zod | Form management and validation |
| Recharts | Charts and data visualizations |
| Zustand | Lightweight global state (auth, theme) |
| Axios | HTTP client with interceptors |
| date-fns | Date manipulation |
| lucide-react | Icon library |
| react-hot-toast | Notifications |
| jsPDF + xlsx | Export to PDF / Excel |

## Backend Architecture

```
backend/
├── src/main/java/com/rms/
│   ├── RmsApplication.java
│   ├── config/               # Security, CORS, Swagger, JPA config
│   ├── common/               # Base entity, pagination, response wrappers
│   │   ├── exception/        # Global exception handler
│   │   ├── audit/            # AuditLog entity and service
│   │   └── util/             # Unit conversion, math utils
│   ├── auth/                 # JWT, login, register, refresh
│   ├── restaurant/           # Restaurant and branch CRUD
│   ├── user/                 # User management
│   ├── menu/                 # Category, MenuItem, Variant, AddOn
│   ├── recipe/               # Recipe, RecipeIngredient, costing
│   ├── inventory/            # Ingredient, Inventory, InventoryTransaction
│   ├── supplier/             # Supplier, PurchaseOrder, PurchaseOrderItem
│   ├── table/                # RestaurantTable, TableStatus
│   ├── reservation/          # Reservation
│   ├── order/                # Order, OrderItem, OrderStatus
│   ├── payment/              # Payment, Refund
│   ├── kitchen/              # KDS events, ticket management
│   ├── employee/             # Employee, Attendance, Shift, Leave
│   ├── payroll/              # Payroll, Payslip
│   ├── customer/             # Customer, LoyaltyPoints, Feedback
│   ├── expense/              # Expense, ExpenseCategory
│   ├── finance/              # P&L, AccountingEntry
│   ├── reports/              # Report aggregation services
│   └── notification/         # Notification entity and service
└── src/main/resources/
    ├── application.yml
    ├── application-dev.yml
    ├── application-prod.yml
    └── db/migration/         # Flyway SQL scripts
```

### Key Backend Libraries
| Library | Purpose |
|---------|---------|
| Spring Boot 3.2 | Application framework |
| Spring Security 6 | Auth and authorization |
| JJWT 0.12 | JWT generation and validation |
| Spring Data JPA / Hibernate 6 | ORM |
| Flyway | DB migrations |
| PostgreSQL JDBC Driver | DB connectivity |
| MapStruct | DTO ↔ Entity mapping |
| Lombok | Boilerplate reduction |
| SpringDoc OpenAPI 2 | Swagger UI |
| Spring Boot Actuator | Health checks |
| Bucket4j | Rate limiting |
| iText / Apache POI | PDF and Excel export |
| BCrypt (Spring Security) | Password hashing |

## Database Connection — Supabase

```yaml
# application-dev.yml
spring:
  datasource:
    url: jdbc:postgresql://<supabase-host>:5432/postgres
    username: postgres
    password: ${SUPABASE_DB_PASSWORD}
    hikari:
      maximum-pool-size: 10
      connection-timeout: 30000
  jpa:
    hibernate:
      ddl-auto: validate        # Flyway owns the schema
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
        default_schema: public
  flyway:
    enabled: true
    locations: classpath:db/migration
    baseline-on-migrate: true
```

## Security Architecture

```
Request → JwtAuthFilter → UsernamePasswordAuth → Controller
              │
              ▼
        Validate JWT signature + expiry
              │
              ▼
        Load UserDetails (userId, restaurantId, role)
              │
              ▼
        @PreAuthorize / method-level security checks
              │
              ▼
        Service enforces restaurantId isolation
```

### JWT Token Structure
```json
{
  "sub": "uuid-user-id",
  "restaurantId": "uuid-restaurant-id",
  "branchId": "uuid-branch-id",
  "role": "OWNER",
  "iat": 1700000000,
  "exp": 1700000900
}
```

## Module Integration Map

```
Menu Item ──────────┐
                    ▼
Recipe ◄──── RecipeIngredient ──── Ingredient ──► Inventory
                    │                                  ▲
                    │                                  │
Order Item ─────────┘                                  │
     │          (on confirm: deduct stock)              │
     │                                                  │
     ▼                                           PurchaseOrderItem
  Payment ──────────────────────► AccountingEntry
                                        │
                                        ▼
                               P&L Report / Financial Dashboard
```

## API Design Conventions

- Base path: `/api/v1`
- Authentication: `Authorization: Bearer <token>`
- Pagination: `?page=0&size=20&sort=createdAt,desc`
- Filtering: query parameters, e.g. `?status=ACTIVE&categoryId=uuid`
- Response envelope:
```json
{
  "success": true,
  "data": { ... },
  "message": "OK",
  "timestamp": "2024-01-01T10:00:00Z"
}
```
- Error response:
```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Recipe not found",
    "details": {}
  },
  "timestamp": "2024-01-01T10:00:00Z"
}
```

## Deployment Architecture

```
docker-compose.yml
├── backend       (Spring Boot JAR, port 8080)
├── frontend      (Nginx serving React build, port 80/443)
└── (Supabase is external — no local DB container needed)
```

Environment variables managed via `.env` files, never committed to git.
