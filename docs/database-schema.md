# Database Schema

All tables use `UUID` primary keys, `created_at` / `updated_at` timestamps, and `deleted_at` for soft deletes unless noted.

Financial amounts use `NUMERIC(15,4)`. Weights/volumes use `NUMERIC(15,6)`.

---

## 1. Auth & Users

```sql
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           VARCHAR(255) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  first_name      VARCHAR(100) NOT NULL,
  last_name       VARCHAR(100),
  phone           VARCHAR(20),
  role            VARCHAR(50) NOT NULL,   -- SUPER_ADMIN | OWNER | MANAGER | CASHIER | KITCHEN_STAFF | INVENTORY_MANAGER | CUSTOMER
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 2. Restaurants & Branches

```sql
CREATE TABLE restaurants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        UUID NOT NULL REFERENCES users(id),
  name            VARCHAR(255) NOT NULL,
  legal_name      VARCHAR(255),
  gstin           VARCHAR(20),
  logo_url        TEXT,
  cuisine_type    VARCHAR(100),
  currency_code   CHAR(3) NOT NULL DEFAULT 'INR',
  timezone        VARCHAR(50) NOT NULL DEFAULT 'Asia/Kolkata',
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

CREATE TABLE restaurant_branches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name            VARCHAR(255) NOT NULL,
  address_line1   VARCHAR(255),
  address_line2   VARCHAR(255),
  city            VARCHAR(100),
  state           VARCHAR(100),
  postal_code     VARCHAR(20),
  country         CHAR(2) NOT NULL DEFAULT 'IN',
  phone           VARCHAR(20),
  email           VARCHAR(255),
  opening_time    TIME,
  closing_time    TIME,
  gst_rate        NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  service_charge  NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

-- Maps users to branches with a specific role at that branch
CREATE TABLE user_branch_roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  branch_id   UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  role        VARCHAR(50) NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, branch_id)
);
```

---

## 3. Menu

```sql
CREATE TABLE menu_categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id     UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  name          VARCHAR(100) NOT NULL,
  description   TEXT,
  image_url     TEXT,
  sort_order    INT NOT NULL DEFAULT 0,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at    TIMESTAMPTZ
);

CREATE TABLE menu_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  category_id     UUID REFERENCES menu_categories(id),
  name            VARCHAR(255) NOT NULL,
  description     TEXT,
  image_url       TEXT,
  base_price      NUMERIC(15,4) NOT NULL,
  gst_rate        NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  food_type       VARCHAR(20) NOT NULL DEFAULT 'VEG',  -- VEG | NON_VEG | VEGAN | EGG
  is_available    BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
  prep_time_min   INT,
  sort_order      INT NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

CREATE TABLE menu_item_variants (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id     UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,  -- e.g. Small, Medium, Large
  price       NUMERIC(15,4) NOT NULL,
  is_default  BOOLEAN NOT NULL DEFAULT FALSE,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE menu_addons (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id   UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  price       NUMERIC(15,4) NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE menu_item_addons (
  item_id   UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  addon_id  UUID NOT NULL REFERENCES menu_addons(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, addon_id)
);

CREATE TABLE menu_availability_schedules (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id     UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL,  -- 0=Sun .. 6=Sat
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL
);
```

---

## 4. Recipes

```sql
CREATE TABLE recipes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id         UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  menu_item_id      UUID REFERENCES menu_items(id),
  name              VARCHAR(255) NOT NULL,
  category          VARCHAR(100),
  serving_size      NUMERIC(10,4) NOT NULL DEFAULT 1,
  serving_unit      VARCHAR(50) NOT NULL DEFAULT 'plate',
  prep_time_min     INT,
  cook_time_min     INT,
  instructions      TEXT,
  notes             TEXT,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ
);

CREATE TABLE recipe_ingredients (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id       UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  ingredient_id   UUID NOT NULL REFERENCES ingredients(id),
  quantity        NUMERIC(15,6) NOT NULL,
  unit            VARCHAR(50) NOT NULL,  -- must be convertible to ingredient's base unit
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Snapshot of recipe cost at a point in time (for cost history)
CREATE TABLE recipe_cost_history (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id       UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  total_cost      NUMERIC(15,4) NOT NULL,
  cost_per_serving NUMERIC(15,4) NOT NULL,
  selling_price   NUMERIC(15,4),
  food_cost_pct   NUMERIC(5,2),
  gross_profit    NUMERIC(15,4),
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 5. Ingredients & Inventory

```sql
CREATE TABLE ingredient_categories (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  name      VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ingredients (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id           UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  category_id         UUID REFERENCES ingredient_categories(id),
  name                VARCHAR(255) NOT NULL,
  base_unit           VARCHAR(50) NOT NULL,   -- kg | g | L | ml | pcs | pkt
  current_stock       NUMERIC(15,6) NOT NULL DEFAULT 0,
  min_stock_level     NUMERIC(15,6) NOT NULL DEFAULT 0,
  max_stock_level     NUMERIC(15,6),
  avg_purchase_cost   NUMERIC(15,4) NOT NULL DEFAULT 0,  -- per base_unit
  latest_purchase_cost NUMERIC(15,4) NOT NULL DEFAULT 0,
  storage_location    VARCHAR(100),
  supplier_id         UUID REFERENCES suppliers(id),
  is_active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at          TIMESTAMPTZ
);

CREATE TABLE inventory_batches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ingredient_id   UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  batch_number    VARCHAR(100),
  quantity        NUMERIC(15,6) NOT NULL,
  unit_cost       NUMERIC(15,4) NOT NULL,
  received_date   DATE NOT NULL,
  expiry_date     DATE,
  supplier_id     UUID REFERENCES suppliers(id),
  po_id           UUID REFERENCES purchase_orders(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inventory_transactions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id         UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  ingredient_id     UUID NOT NULL REFERENCES ingredients(id),
  transaction_type  VARCHAR(50) NOT NULL,  -- STOCK_IN | STOCK_OUT | ADJUSTMENT | WASTAGE | TRANSFER | RETURN
  quantity          NUMERIC(15,6) NOT NULL,  -- positive for in, negative for out
  unit              VARCHAR(50) NOT NULL,
  unit_cost         NUMERIC(15,4),
  reference_type    VARCHAR(50),   -- ORDER | PURCHASE_ORDER | MANUAL | WASTAGE
  reference_id      UUID,
  notes             TEXT,
  performed_by      UUID REFERENCES users(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 6. Suppliers & Purchases

```sql
CREATE TABLE suppliers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  name            VARCHAR(255) NOT NULL,
  contact_person  VARCHAR(100),
  phone           VARCHAR(20),
  email           VARCHAR(255),
  address         TEXT,
  gstin           VARCHAR(20),
  payment_terms   VARCHAR(100),
  outstanding_balance NUMERIC(15,4) NOT NULL DEFAULT 0,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

CREATE TABLE purchase_orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  supplier_id     UUID NOT NULL REFERENCES suppliers(id),
  po_number       VARCHAR(50) NOT NULL,
  status          VARCHAR(50) NOT NULL DEFAULT 'DRAFT',  -- DRAFT | ORDERED | PARTIAL | RECEIVED | CANCELLED
  order_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_date   DATE,
  received_date   DATE,
  subtotal        NUMERIC(15,4) NOT NULL DEFAULT 0,
  gst_amount      NUMERIC(15,4) NOT NULL DEFAULT 0,
  total_amount    NUMERIC(15,4) NOT NULL DEFAULT 0,
  paid_amount     NUMERIC(15,4) NOT NULL DEFAULT 0,
  notes           TEXT,
  created_by      UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE purchase_order_items (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id               UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  ingredient_id       UUID NOT NULL REFERENCES ingredients(id),
  ordered_quantity    NUMERIC(15,6) NOT NULL,
  received_quantity   NUMERIC(15,6) NOT NULL DEFAULT 0,
  unit                VARCHAR(50) NOT NULL,
  unit_price          NUMERIC(15,4) NOT NULL,
  gst_rate            NUMERIC(5,2) NOT NULL DEFAULT 0,
  total_price         NUMERIC(15,4) NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE supplier_payments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  po_id       UUID REFERENCES purchase_orders(id),
  amount      NUMERIC(15,4) NOT NULL,
  method      VARCHAR(50) NOT NULL,
  reference   VARCHAR(100),
  paid_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes       TEXT,
  created_by  UUID REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 7. Tables & Reservations

```sql
CREATE TABLE restaurant_tables (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id     UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  table_number  VARCHAR(20) NOT NULL,
  capacity      INT NOT NULL,
  floor         VARCHAR(50),
  status        VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE',  -- AVAILABLE | OCCUPIED | RESERVED | CLEANING
  pos_x         INT,
  pos_y         INT,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reservations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  customer_id     UUID REFERENCES customers(id),
  table_id        UUID REFERENCES restaurant_tables(id),
  customer_name   VARCHAR(100) NOT NULL,
  customer_phone  VARCHAR(20),
  party_size      INT NOT NULL,
  reservation_date DATE NOT NULL,
  reservation_time TIME NOT NULL,
  status          VARCHAR(30) NOT NULL DEFAULT 'PENDING',  -- PENDING | CONFIRMED | SEATED | COMPLETED | CANCELLED | NO_SHOW
  special_requests TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 8. Orders & Payments

```sql
CREATE TABLE customers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id         UUID REFERENCES restaurant_branches(id),
  user_id           UUID REFERENCES users(id),
  name              VARCHAR(100) NOT NULL,
  phone             VARCHAR(20),
  email             VARCHAR(255),
  date_of_birth     DATE,
  address           TEXT,
  loyalty_points    INT NOT NULL DEFAULT 0,
  total_orders      INT NOT NULL DEFAULT 0,
  total_spent       NUMERIC(15,4) NOT NULL DEFAULT 0,
  membership_level  VARCHAR(30) NOT NULL DEFAULT 'STANDARD',
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ
);

CREATE TABLE orders (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id           UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  order_number        VARCHAR(50) NOT NULL,
  order_type          VARCHAR(30) NOT NULL,  -- DINE_IN | TAKEAWAY | DELIVERY
  status              VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  table_id            UUID REFERENCES restaurant_tables(id),
  customer_id         UUID REFERENCES customers(id),
  cashier_id          UUID REFERENCES users(id),
  subtotal            NUMERIC(15,4) NOT NULL DEFAULT 0,
  discount_amount     NUMERIC(15,4) NOT NULL DEFAULT 0,
  discount_type       VARCHAR(20),  -- FLAT | PERCENT
  tax_amount          NUMERIC(15,4) NOT NULL DEFAULT 0,
  service_charge      NUMERIC(15,4) NOT NULL DEFAULT 0,
  total_amount        NUMERIC(15,4) NOT NULL DEFAULT 0,
  paid_amount         NUMERIC(15,4) NOT NULL DEFAULT 0,
  special_instructions TEXT,
  is_billed           BOOLEAN NOT NULL DEFAULT FALSE,
  inventory_deducted  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at        TIMESTAMPTZ,
  cancelled_at        TIMESTAMPTZ,
  cancellation_reason TEXT
);

CREATE TABLE order_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id          UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id      UUID NOT NULL REFERENCES menu_items(id),
  variant_id        UUID REFERENCES menu_item_variants(id),
  name              VARCHAR(255) NOT NULL,  -- snapshot at order time
  quantity          INT NOT NULL,
  unit_price        NUMERIC(15,4) NOT NULL,
  total_price       NUMERIC(15,4) NOT NULL,
  gst_rate          NUMERIC(5,2) NOT NULL DEFAULT 0,
  discount_amount   NUMERIC(15,4) NOT NULL DEFAULT 0,
  special_instructions TEXT,
  status            VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_item_addons (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  addon_id    UUID REFERENCES menu_addons(id),
  name        VARCHAR(100) NOT NULL,
  price       NUMERIC(15,4) NOT NULL
);

CREATE TABLE payments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL REFERENCES orders(id),
  amount          NUMERIC(15,4) NOT NULL,
  method          VARCHAR(50) NOT NULL,  -- CASH | CARD | UPI | WALLET | OTHER
  reference_no    VARCHAR(100),
  status          VARCHAR(30) NOT NULL DEFAULT 'PENDING',  -- PENDING | COMPLETED | FAILED | REFUNDED
  paid_at         TIMESTAMPTZ,
  notes           TEXT,
  created_by      UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refunds (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES orders(id),
  payment_id  UUID REFERENCES payments(id),
  amount      NUMERIC(15,4) NOT NULL,
  reason      TEXT NOT NULL,
  status      VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  approved_by UUID REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 9. Employees

```sql
CREATE TABLE departments (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  name      VARCHAR(100) NOT NULL
);

CREATE TABLE employees (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES users(id),
  department_id   UUID REFERENCES departments(id),
  employee_code   VARCHAR(50),
  first_name      VARCHAR(100) NOT NULL,
  last_name       VARCHAR(100),
  phone           VARCHAR(20),
  email           VARCHAR(255),
  address         TEXT,
  job_title       VARCHAR(100) NOT NULL,
  employment_type VARCHAR(30) NOT NULL DEFAULT 'FULL_TIME',  -- FULL_TIME | PART_TIME | CONTRACT
  employment_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  joining_date    DATE NOT NULL,
  leaving_date    DATE,
  basic_salary    NUMERIC(15,4) NOT NULL DEFAULT 0,
  emergency_contact_name  VARCHAR(100),
  emergency_contact_phone VARCHAR(20),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

CREATE TABLE shifts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id   UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE employee_schedules (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  shift_id    UUID NOT NULL REFERENCES shifts(id),
  scheduled_date DATE NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE attendance (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id     UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  branch_id       UUID NOT NULL REFERENCES restaurant_branches(id),
  attendance_date DATE NOT NULL,
  check_in        TIMESTAMPTZ,
  check_out       TIMESTAMPTZ,
  status          VARCHAR(30) NOT NULL DEFAULT 'PRESENT',  -- PRESENT | ABSENT | HALF_DAY | LEAVE
  overtime_hours  NUMERIC(5,2) NOT NULL DEFAULT 0,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(employee_id, attendance_date)
);

CREATE TABLE leave_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id     UUID NOT NULL REFERENCES employees(id),
  leave_type      VARCHAR(50) NOT NULL,  -- SICK | CASUAL | ANNUAL | UNPAID
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  reason          TEXT,
  status          VARCHAR(30) NOT NULL DEFAULT 'PENDING',  -- PENDING | APPROVED | REJECTED
  reviewed_by     UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payroll (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id           UUID NOT NULL REFERENCES restaurant_branches(id),
  employee_id         UUID NOT NULL REFERENCES employees(id),
  pay_period_start    DATE NOT NULL,
  pay_period_end      DATE NOT NULL,
  basic_salary        NUMERIC(15,4) NOT NULL,
  overtime_pay        NUMERIC(15,4) NOT NULL DEFAULT 0,
  allowances          NUMERIC(15,4) NOT NULL DEFAULT 0,
  deductions          NUMERIC(15,4) NOT NULL DEFAULT 0,
  gross_pay           NUMERIC(15,4) NOT NULL,
  net_pay             NUMERIC(15,4) NOT NULL,
  status              VARCHAR(30) NOT NULL DEFAULT 'DRAFT',  -- DRAFT | APPROVED | PAID
  paid_at             TIMESTAMPTZ,
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 10. Expenses & Finance

```sql
CREATE TABLE expense_categories (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  name      VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE expenses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID NOT NULL REFERENCES restaurant_branches(id) ON DELETE CASCADE,
  category_id     UUID REFERENCES expense_categories(id),
  title           VARCHAR(255) NOT NULL,
  amount          NUMERIC(15,4) NOT NULL,
  payment_method  VARCHAR(50),
  expense_date    DATE NOT NULL,
  reference_no    VARCHAR(100),
  receipt_url     TEXT,
  is_recurring    BOOLEAN NOT NULL DEFAULT FALSE,
  recurrence_type VARCHAR(30),  -- DAILY | WEEKLY | MONTHLY | YEARLY
  notes           TEXT,
  created_by      UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

CREATE TABLE accounting_entries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID NOT NULL REFERENCES restaurant_branches(id),
  entry_type      VARCHAR(50) NOT NULL,   -- SALE | COGS | EXPENSE | PAYROLL | PURCHASE | REFUND | ADJUSTMENT
  reference_type  VARCHAR(50),
  reference_id    UUID,
  amount          NUMERIC(15,4) NOT NULL,
  description     TEXT,
  entry_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 11. Notifications & Audit

```sql
CREATE TABLE notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID NOT NULL REFERENCES restaurant_branches(id),
  user_id         UUID REFERENCES users(id),
  type            VARCHAR(50) NOT NULL,   -- LOW_STOCK | ORDER | PAYMENT | SYSTEM
  title           VARCHAR(255) NOT NULL,
  body            TEXT,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  reference_type  VARCHAR(50),
  reference_id    UUID,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID REFERENCES restaurant_branches(id),
  user_id         UUID REFERENCES users(id),
  action          VARCHAR(100) NOT NULL,
  entity_type     VARCHAR(100),
  entity_id       UUID,
  old_value       JSONB,
  new_value       JSONB,
  ip_address      VARCHAR(45),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## Key Indexes

```sql
-- Users
CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;

-- Orders
CREATE INDEX idx_orders_branch_status ON orders(branch_id, status);
CREATE INDEX idx_orders_branch_created ON orders(branch_id, created_at DESC);
CREATE INDEX idx_orders_table ON orders(table_id) WHERE status NOT IN ('COMPLETED','CANCELLED');

-- Inventory
CREATE INDEX idx_inventory_transactions_ingredient ON inventory_transactions(ingredient_id, created_at DESC);
CREATE INDEX idx_ingredients_branch ON ingredients(branch_id) WHERE deleted_at IS NULL;

-- Accounting
CREATE INDEX idx_accounting_entries_branch_date ON accounting_entries(branch_id, entry_date DESC);

-- Notifications
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;
```
