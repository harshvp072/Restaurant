# API Design

## Base URL
```
/api/v1
```

## Authentication
All endpoints (except `/auth/**` and `/customer/**`) require:
```
Authorization: Bearer <access_token>
```

---

## Auth

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | /auth/register | Public | Register new user |
| POST | /auth/login | Public | Login, returns JWT |
| POST | /auth/refresh | Public | Refresh access token |
| POST | /auth/logout | Authenticated | Revoke refresh token |
| GET | /auth/me | Authenticated | Current user profile |
| PUT | /auth/me/password | Authenticated | Change password |

---

## Restaurants

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /restaurants | SUPER_ADMIN | List all restaurants |
| POST | /restaurants | SUPER_ADMIN | Create restaurant |
| GET | /restaurants/{id} | OWNER+ | Get restaurant |
| PUT | /restaurants/{id} | OWNER | Update restaurant |
| GET | /restaurants/{id}/branches | OWNER+ | List branches |
| POST | /restaurants/{id}/branches | OWNER | Create branch |
| PUT | /branches/{id} | OWNER | Update branch |

---

## Menu

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/menu/categories | Staff+ | List categories |
| POST | /branches/{bId}/menu/categories | MANAGER+ | Create category |
| PUT | /branches/{bId}/menu/categories/{id} | MANAGER+ | Update category |
| DELETE | /branches/{bId}/menu/categories/{id} | MANAGER+ | Delete category |
| GET | /branches/{bId}/menu/items | Staff+ | List items |
| POST | /branches/{bId}/menu/items | MANAGER+ | Create item |
| GET | /branches/{bId}/menu/items/{id} | Staff+ | Get item |
| PUT | /branches/{bId}/menu/items/{id} | MANAGER+ | Update item |
| DELETE | /branches/{bId}/menu/items/{id} | MANAGER+ | Delete item |
| POST | /branches/{bId}/menu/items/{id}/variants | MANAGER+ | Add variant |
| POST | /branches/{bId}/menu/items/{id}/addons | MANAGER+ | Add addon |

---

## Recipes

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/recipes | MANAGER+ | List recipes |
| POST | /branches/{bId}/recipes | MANAGER+ | Create recipe |
| GET | /branches/{bId}/recipes/{id} | MANAGER+ | Get recipe with cost |
| PUT | /branches/{bId}/recipes/{id} | MANAGER+ | Update recipe |
| DELETE | /branches/{bId}/recipes/{id} | OWNER | Delete recipe |
| POST | /branches/{bId}/recipes/{id}/ingredients | MANAGER+ | Add ingredient |
| PUT | /branches/{bId}/recipes/{id}/ingredients/{riId} | MANAGER+ | Update ingredient qty |
| DELETE | /branches/{bId}/recipes/{id}/ingredients/{riId} | MANAGER+ | Remove ingredient |
| GET | /branches/{bId}/recipes/{id}/cost | MANAGER+ | Get current cost breakdown |
| GET | /branches/{bId}/recipes/{id}/cost-history | MANAGER+ | Cost over time |
| POST | /branches/{bId}/recipes/{id}/duplicate | MANAGER+ | Duplicate recipe |

---

## Ingredients & Inventory

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/ingredients | INV_MANAGER+ | List ingredients |
| POST | /branches/{bId}/ingredients | INV_MANAGER+ | Create ingredient |
| GET | /branches/{bId}/ingredients/{id} | INV_MANAGER+ | Get ingredient |
| PUT | /branches/{bId}/ingredients/{id} | INV_MANAGER+ | Update ingredient |
| DELETE | /branches/{bId}/ingredients/{id} | MANAGER+ | Delete ingredient |
| GET | /branches/{bId}/ingredients/low-stock | MANAGER+ | Low stock alerts |
| POST | /branches/{bId}/inventory/stock-in | INV_MANAGER+ | Record stock-in |
| POST | /branches/{bId}/inventory/stock-out | INV_MANAGER+ | Record stock-out |
| POST | /branches/{bId}/inventory/adjustment | MANAGER+ | Manual adjustment |
| POST | /branches/{bId}/inventory/wastage | INV_MANAGER+ | Record wastage |
| GET | /branches/{bId}/inventory/transactions | MANAGER+ | Transaction history |

---

## Suppliers & Purchases

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/suppliers | INV_MANAGER+ | List suppliers |
| POST | /branches/{bId}/suppliers | INV_MANAGER+ | Create supplier |
| PUT | /branches/{bId}/suppliers/{id} | INV_MANAGER+ | Update supplier |
| DELETE | /branches/{bId}/suppliers/{id} | MANAGER+ | Delete supplier |
| GET | /branches/{bId}/purchase-orders | INV_MANAGER+ | List POs |
| POST | /branches/{bId}/purchase-orders | INV_MANAGER+ | Create PO |
| GET | /branches/{bId}/purchase-orders/{id} | INV_MANAGER+ | Get PO |
| PUT | /branches/{bId}/purchase-orders/{id} | INV_MANAGER+ | Update PO |
| POST | /branches/{bId}/purchase-orders/{id}/receive | INV_MANAGER+ | Receive goods |
| POST | /branches/{bId}/purchase-orders/{id}/cancel | MANAGER+ | Cancel PO |
| POST | /branches/{bId}/suppliers/{id}/payments | INV_MANAGER+ | Record payment |

---

## Tables

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/tables | CASHIER+ | List tables |
| POST | /branches/{bId}/tables | MANAGER+ | Create table |
| PUT | /branches/{bId}/tables/{id} | MANAGER+ | Update table |
| DELETE | /branches/{bId}/tables/{id} | MANAGER+ | Delete table |
| PUT | /branches/{bId}/tables/{id}/status | CASHIER+ | Update status |

---

## Orders

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/orders | CASHIER+ | List orders |
| POST | /branches/{bId}/orders | CASHIER+ | Create order |
| GET | /branches/{bId}/orders/{id} | CASHIER+ | Get order |
| PUT | /branches/{bId}/orders/{id} | CASHIER+ | Update order |
| PUT | /branches/{bId}/orders/{id}/status | CASHIER+ | Update status |
| POST | /branches/{bId}/orders/{id}/items | CASHIER+ | Add item |
| PUT | /branches/{bId}/orders/{id}/items/{itemId} | CASHIER+ | Update item |
| DELETE | /branches/{bId}/orders/{id}/items/{itemId} | CASHIER+ | Remove item |
| POST | /branches/{bId}/orders/{id}/confirm | CASHIER+ | Confirm (triggers inventory deduction) |
| POST | /branches/{bId}/orders/{id}/cancel | MANAGER+ | Cancel order |
| POST | /branches/{bId}/orders/{id}/payments | CASHIER+ | Record payment |
| POST | /branches/{bId}/orders/{id}/refunds | MANAGER+ | Initiate refund |
| GET | /branches/{bId}/orders/{id}/invoice | CASHIER+ | Get invoice |

---

## Kitchen

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/kitchen/queue | KITCHEN_STAFF+ | Active order queue |
| PUT | /branches/{bId}/kitchen/order-items/{id}/status | KITCHEN_STAFF+ | Update item status |
| GET | /branches/{bId}/kitchen/order-items/{id}/recipe | KITCHEN_STAFF+ | View recipe |

---

## Employees

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/employees | MANAGER+ | List employees |
| POST | /branches/{bId}/employees | MANAGER+ | Create employee |
| GET | /branches/{bId}/employees/{id} | MANAGER+ | Get employee |
| PUT | /branches/{bId}/employees/{id} | MANAGER+ | Update employee |
| DELETE | /branches/{bId}/employees/{id} | OWNER | Delete employee |
| POST | /branches/{bId}/attendance/check-in | CASHIER+ | Check-in |
| POST | /branches/{bId}/attendance/check-out | CASHIER+ | Check-out |
| GET | /branches/{bId}/attendance | MANAGER+ | Attendance list |
| GET | /branches/{bId}/payroll | MANAGER+ | List payroll |
| POST | /branches/{bId}/payroll/process | OWNER | Process payroll |
| GET | /branches/{bId}/payroll/{id}/payslip | MANAGER+ | Get payslip |

---

## Customers

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/customers | MANAGER+ | List customers |
| POST | /branches/{bId}/customers | CASHIER+ | Create customer |
| GET | /branches/{bId}/customers/{id} | CASHIER+ | Get customer |
| PUT | /branches/{bId}/customers/{id} | MANAGER+ | Update customer |
| GET | /branches/{bId}/customers/{id}/orders | MANAGER+ | Customer order history |

---

## Expenses

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/expenses | MANAGER+ | List expenses |
| POST | /branches/{bId}/expenses | MANAGER+ | Create expense |
| PUT | /branches/{bId}/expenses/{id} | MANAGER+ | Update expense |
| DELETE | /branches/{bId}/expenses/{id} | MANAGER+ | Delete expense |
| GET | /branches/{bId}/expense-categories | MANAGER+ | List categories |
| POST | /branches/{bId}/expense-categories | MANAGER+ | Create category |

---

## Finance & Reports

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/reports/pnl | OWNER+ | P&L report |
| GET | /branches/{bId}/reports/sales | MANAGER+ | Sales report |
| GET | /branches/{bId}/reports/inventory | INV_MANAGER+ | Inventory report |
| GET | /branches/{bId}/reports/product-performance | MANAGER+ | Menu item performance |
| GET | /branches/{bId}/reports/recipe-profitability | MANAGER+ | Recipe margins |
| GET | /branches/{bId}/reports/expenses | MANAGER+ | Expense report |
| GET | /branches/{bId}/reports/attendance | MANAGER+ | Attendance report |
| GET | /branches/{bId}/reports/payroll | OWNER+ | Payroll summary |
| GET | /branches/{bId}/dashboard | MANAGER+ | Dashboard metrics |
| GET | /branches/{bId}/reports/pnl/export | OWNER+ | Export P&L (PDF/Excel) |

---

## Reservations

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /branches/{bId}/reservations | CASHIER+ | List reservations |
| POST | /branches/{bId}/reservations | CASHIER+ | Create reservation |
| PUT | /branches/{bId}/reservations/{id} | CASHIER+ | Update reservation |
| PUT | /branches/{bId}/reservations/{id}/status | CASHIER+ | Update status |

---

## Notifications

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /notifications | Authenticated | My notifications |
| PUT | /notifications/{id}/read | Authenticated | Mark read |
| PUT | /notifications/read-all | Authenticated | Mark all read |

---

## Customer Portal (Public + Customer Role)

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /customer/restaurants/{branchId}/menu | Public | Browse menu |
| POST | /customer/orders | CUSTOMER | Place order |
| GET | /customer/orders | CUSTOMER | My orders |
| GET | /customer/orders/{id} | CUSTOMER | Track order |
| POST | /customer/orders/{id}/feedback | CUSTOMER | Submit rating |

---

## Common Query Parameters

| Parameter | Description |
|-----------|-------------|
| `page` | Zero-based page number (default: 0) |
| `size` | Page size (default: 20, max: 100) |
| `sort` | Field and direction, e.g. `createdAt,desc` |
| `search` | Full-text search term |
| `startDate` | ISO date filter start (YYYY-MM-DD) |
| `endDate` | ISO date filter end (YYYY-MM-DD) |
| `status` | Status filter |
