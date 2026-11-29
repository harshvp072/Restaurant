-- =============================================================
-- Seed Data — Demo restaurant for development/testing
-- Migration: V2__seed_data.sql
-- =============================================================

-- Default super admin (password: Admin@1234)
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'admin@rms.local',
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VCbKGKDlO',
    'Super', 'Admin', 'SUPER_ADMIN', true
) ON CONFLICT (email) DO NOTHING;

-- Demo owner (password: Owner@1234)
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active)
VALUES (
    'a0000000-0000-0000-0000-000000000002',
    'owner@spicegardenrestaurant.com',
    '$2a$12$KIHGTNjAYhNmFNjqLF2Y7eBOT8Rq5WNlVJP2D8v9JFkwcCHcmPFmu',
    'Rahul', 'Sharma', 'OWNER', true
) ON CONFLICT (email) DO NOTHING;

-- Demo manager (password: Manager@1234)
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active)
VALUES (
    'a0000000-0000-0000-0000-000000000003',
    'manager@spicegardenrestaurant.com',
    '$2a$12$Yb7F1XFXnAiHQrXiJ4PxRO1EyCwnVANIDOQSwKwRh1RlVrfxBvGge',
    'Priya', 'Patel', 'MANAGER', true
) ON CONFLICT (email) DO NOTHING;

-- Demo cashier (password: Cashier@1234)
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active)
VALUES (
    'a0000000-0000-0000-0000-000000000004',
    'cashier@spicegardenrestaurant.com',
    '$2a$12$g5yVHsHQxmTvuJ9hLv5aMOBN14cJXvCCVPQtgqzEqOCJ3Rb0kHvwW',
    'Amit', 'Kumar', 'CASHIER', true
) ON CONFLICT (email) DO NOTHING;

-- Demo restaurant
INSERT INTO restaurants (id, owner_id, name, legal_name, gstin, cuisine_type, currency_code, timezone, is_active)
VALUES (
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000002',
    'Spice Garden', 'Spice Garden Restaurant Pvt Ltd',
    '27AABCU9603R1ZX', 'Indian', 'INR', 'Asia/Kolkata', true
) ON CONFLICT DO NOTHING;

-- Demo branch (Main)
INSERT INTO restaurant_branches (id, restaurant_id, name, address_line1, city, state, postal_code, phone, email, gst_rate, service_charge, is_active)
VALUES (
    'c0000000-0000-0000-0000-000000000001',
    'b0000000-0000-0000-0000-000000000001',
    'Main Branch', '123, MG Road', 'Mumbai', 'Maharashtra', '400001',
    '+91-9876543210', 'main@spicegardenrestaurant.com',
    5.00, 2.00, true
) ON CONFLICT DO NOTHING;

-- Assign branch roles
INSERT INTO user_branch_roles (user_id, branch_id, role)
VALUES
    ('a0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'OWNER'),
    ('a0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'MANAGER'),
    ('a0000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000001', 'CASHIER')
ON CONFLICT DO NOTHING;

-- Menu categories
INSERT INTO menu_categories (id, branch_id, name, sort_order, is_active)
VALUES
    ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'Starters', 1, true),
    ('d0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'Main Course', 2, true),
    ('d0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'Breads', 3, true),
    ('d0000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000001', 'Beverages', 4, true),
    ('d0000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000001', 'Desserts', 5, true)
ON CONFLICT DO NOTHING;

-- Menu items
INSERT INTO menu_items (id, branch_id, category_id, name, description, base_price, gst_rate, food_type, is_available)
VALUES
    ('e0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001',
     'd0000000-0000-0000-0000-000000000001', 'Paneer Tikka', 'Marinated cottage cheese grilled in tandoor', 280.00, 5.00, 'VEG', true),
    ('e0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001',
     'd0000000-0000-0000-0000-000000000001', 'Veg Spring Roll', 'Crispy rolls with vegetable filling', 160.00, 5.00, 'VEG', true),
    ('e0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001',
     'd0000000-0000-0000-0000-000000000002', 'Paneer Butter Masala', 'Rich tomato-based cottage cheese curry', 320.00, 5.00, 'VEG', true),
    ('e0000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000001',
     'd0000000-0000-0000-0000-000000000002', 'Dal Makhani', 'Slow-cooked black lentils with butter', 240.00, 5.00, 'VEG', true),
    ('e0000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000001',
     'd0000000-0000-0000-0000-000000000003', 'Butter Naan', 'Soft bread with butter', 50.00, 5.00, 'VEG', true),
    ('e0000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000001',
     'd0000000-0000-0000-0000-000000000004', 'Lassi', 'Fresh yogurt drink', 90.00, 5.00, 'VEG', true)
ON CONFLICT DO NOTHING;

-- Restaurant tables
INSERT INTO restaurant_tables (id, branch_id, table_number, capacity, floor, status, pos_x, pos_y)
VALUES
    ('f0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'T01', 2, 'Ground', 'AVAILABLE', 100, 100),
    ('f0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'T02', 4, 'Ground', 'AVAILABLE', 250, 100),
    ('f0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'T03', 4, 'Ground', 'AVAILABLE', 400, 100),
    ('f0000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000001', 'T04', 6, 'Ground', 'AVAILABLE', 100, 250),
    ('f0000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000001', 'T05', 6, 'Ground', 'AVAILABLE', 250, 250),
    ('f0000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000001', 'T06', 8, 'First',  'AVAILABLE', 100, 100),
    ('f0000000-0000-0000-0000-000000000007', 'c0000000-0000-0000-0000-000000000001', 'T07', 8, 'First',  'AVAILABLE', 300, 100),
    ('f0000000-0000-0000-0000-000000000008', 'c0000000-0000-0000-0000-000000000001', 'T08', 10,'First',  'AVAILABLE', 100, 280)
ON CONFLICT DO NOTHING;

-- Expense categories
INSERT INTO expense_categories (id, branch_id, name)
VALUES
    ('ec000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'Rent'),
    ('ec000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'Electricity'),
    ('ec000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'Water'),
    ('ec000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000001', 'Gas'),
    ('ec000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000001', 'Internet'),
    ('ec000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000001', 'Salaries'),
    ('ec000000-0000-0000-0000-000000000007', 'c0000000-0000-0000-0000-000000000001', 'Marketing'),
    ('ec000000-0000-0000-0000-000000000008', 'c0000000-0000-0000-0000-000000000001', 'Maintenance'),
    ('ec000000-0000-0000-0000-000000000009', 'c0000000-0000-0000-0000-000000000001', 'Miscellaneous')
ON CONFLICT DO NOTHING;

-- Ingredient categories
INSERT INTO ingredient_categories (id, branch_id, name)
VALUES
    ('aa000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'Dairy'),
    ('aa000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'Vegetables'),
    ('aa000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'Spices'),
    ('aa000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000001', 'Oils & Fats'),
    ('aa000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000001', 'Grains & Pulses'),
    ('aa000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000001', 'Beverages')
ON CONFLICT DO NOTHING;

-- Ingredients (stock in kg/L/pcs as base unit, cost per base unit)
INSERT INTO ingredients (id, branch_id, category_id, name, base_unit, current_stock, min_stock_level, avg_purchase_cost, latest_purchase_cost)
VALUES
    ('ab000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000001', 'Paneer', 'kg', 10.000, 2.000, 400.00, 400.00),
    ('ab000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000004', 'Butter', 'kg', 5.000, 1.000, 500.00, 500.00),
    ('ab000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000002', 'Tomato', 'kg', 20.000, 5.000, 40.00, 40.00),
    ('ab000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000002', 'Onion', 'kg', 15.000, 5.000, 30.00, 30.00),
    ('ab000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000001', 'Cream', 'L', 3.000, 0.500, 180.00, 180.00),
    ('ab000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000004', 'Cooking Oil', 'L', 10.000, 2.000, 130.00, 130.00),
    ('ab000000-0000-0000-0000-000000000007', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000003', 'Mixed Spices', 'kg', 2.000, 0.500, 800.00, 800.00),
    ('ab000000-0000-0000-0000-000000000008', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000005', 'Maida', 'kg', 25.000, 5.000, 45.00, 45.00),
    ('ab000000-0000-0000-0000-000000000009', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000005', 'Urad Dal', 'kg', 10.000, 2.000, 160.00, 160.00),
    ('ab000000-0000-0000-000a-000000000010', 'c0000000-0000-0000-0000-000000000001',
     'aa000000-0000-0000-0000-000000000001', 'Yogurt', 'kg', 5.000, 1.000, 60.00, 60.00)
ON CONFLICT DO NOTHING;

-- Recipe: Paneer Butter Masala
INSERT INTO recipes (id, branch_id, menu_item_id, name, category, serving_size, serving_unit, prep_time_min, cook_time_min)
VALUES (
    'ac000000-0000-0000-0000-000000000001',
    'c0000000-0000-0000-0000-000000000001',
    'e0000000-0000-0000-0000-000000000003',
    'Paneer Butter Masala', 'Main Course', 1, 'plate', 15, 20
) ON CONFLICT DO NOTHING;

INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
VALUES
    ('ac000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000001', 200, 'g'),
    ('ac000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000002', 30, 'g'),
    ('ac000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000003', 150, 'g'),
    ('ac000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000004', 100, 'g'),
    ('ac000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000005', 50, 'ml'),
    ('ac000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000006', 15, 'ml'),
    ('ac000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000007', 10, 'g')
ON CONFLICT DO NOTHING;

-- Demo departments
INSERT INTO departments (id, branch_id, name)
VALUES
    ('ad000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'Kitchen'),
    ('ad000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'Service'),
    ('ad000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'Management')
ON CONFLICT DO NOTHING;
