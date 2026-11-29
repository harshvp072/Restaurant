import React, { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'

// Lazy loaded pages
const LoginPage = lazy(() => import('@/features/auth/LoginPage'))
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'))
const MenuPage = lazy(() => import('@/features/menu/MenuPage'))
const MenuCategoriesPage = lazy(() => import('@/features/menu/MenuCategoriesPage'))
const RecipesPage = lazy(() => import('@/features/recipes/RecipesPage'))
const RecipeCostingPage = lazy(() => import('@/features/recipes/RecipeCostingPage'))
const InventoryPage = lazy(() => import('@/features/inventory/InventoryPage'))
const IngredientsPage = lazy(() => import('@/features/inventory/IngredientsPage'))
const StockMovementsPage = lazy(() => import('@/features/inventory/StockMovementsPage'))
const WastagePage = lazy(() => import('@/features/inventory/WastagePage'))
const SuppliersPage = lazy(() => import('@/features/suppliers/SuppliersPage'))
const PurchaseOrdersPage = lazy(() => import('@/features/suppliers/PurchaseOrdersPage'))
const TablesPage = lazy(() => import('@/features/tables/TablesPage'))
const OrdersPage = lazy(() => import('@/features/orders/OrdersPage'))
const PosPage = lazy(() => import('@/features/pos/PosPage'))
const KitchenPage = lazy(() => import('@/features/kitchen/KitchenPage'))
const EmployeesPage = lazy(() => import('@/features/employees/EmployeesPage'))
const AttendancePage = lazy(() => import('@/features/employees/AttendancePage'))
const ShiftsPage = lazy(() => import('@/features/employees/ShiftsPage'))
const PayrollPage = lazy(() => import('@/features/employees/PayrollPage'))
const CustomersPage = lazy(() => import('@/features/customers/CustomersPage'))
const ExpensesPage = lazy(() => import('@/features/expenses/ExpensesPage'))
const RevenuePage = lazy(() => import('@/features/finance/RevenuePage'))
const PnlPage = lazy(() => import('@/features/finance/PnlPage'))
const PaymentsPage = lazy(() => import('@/features/finance/PaymentsPage'))
const FinancialReportsPage = lazy(() => import('@/features/finance/FinancialReportsPage'))
const ReservationsPage = lazy(() => import('@/features/reservations/ReservationsPage'))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'))
const NotificationsPage = lazy(() => import('@/features/settings/NotificationsPage'))

function PageLoader() {
  return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  )
}

function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>
}

export const router = createBrowserRouter([
  { path: '/login', element: <SuspenseWrapper><LoginPage /></SuspenseWrapper> },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <SuspenseWrapper><DashboardPage /></SuspenseWrapper> },
      { path: 'pos', element: <SuspenseWrapper><PosPage /></SuspenseWrapper> },
      { path: 'orders', element: <SuspenseWrapper><OrdersPage /></SuspenseWrapper> },
      { path: 'kitchen', element: <SuspenseWrapper><KitchenPage /></SuspenseWrapper> },
      { path: 'tables', element: <SuspenseWrapper><TablesPage /></SuspenseWrapper> },
      { path: 'reservations', element: <SuspenseWrapper><ReservationsPage /></SuspenseWrapper> },
      { path: 'menu', element: <SuspenseWrapper><MenuPage /></SuspenseWrapper> },
      { path: 'menu/categories', element: <SuspenseWrapper><MenuCategoriesPage /></SuspenseWrapper> },
      { path: 'recipes', element: <SuspenseWrapper><RecipesPage /></SuspenseWrapper> },
      { path: 'recipes/costing', element: <SuspenseWrapper><RecipeCostingPage /></SuspenseWrapper> },
      { path: 'inventory', element: <SuspenseWrapper><InventoryPage /></SuspenseWrapper> },
      { path: 'inventory/ingredients', element: <SuspenseWrapper><IngredientsPage /></SuspenseWrapper> },
      { path: 'inventory/transactions', element: <SuspenseWrapper><StockMovementsPage /></SuspenseWrapper> },
      { path: 'inventory/wastage', element: <SuspenseWrapper><WastagePage /></SuspenseWrapper> },
      { path: 'suppliers', element: <SuspenseWrapper><SuppliersPage /></SuspenseWrapper> },
      { path: 'suppliers/purchases', element: <SuspenseWrapper><PurchaseOrdersPage /></SuspenseWrapper> },
      { path: 'employees', element: <SuspenseWrapper><EmployeesPage /></SuspenseWrapper> },
      { path: 'employees/attendance', element: <SuspenseWrapper><AttendancePage /></SuspenseWrapper> },
      { path: 'employees/shifts', element: <SuspenseWrapper><ShiftsPage /></SuspenseWrapper> },
      { path: 'employees/payroll', element: <SuspenseWrapper><PayrollPage /></SuspenseWrapper> },
      { path: 'customers', element: <SuspenseWrapper><CustomersPage /></SuspenseWrapper> },
      { path: 'expenses', element: <SuspenseWrapper><ExpensesPage /></SuspenseWrapper> },
      { path: 'finance/revenue', element: <SuspenseWrapper><RevenuePage /></SuspenseWrapper> },
      { path: 'finance/pnl', element: <SuspenseWrapper><PnlPage /></SuspenseWrapper> },
      { path: 'finance/payments', element: <SuspenseWrapper><PaymentsPage /></SuspenseWrapper> },
      { path: 'finance/reports', element: <SuspenseWrapper><FinancialReportsPage /></SuspenseWrapper> },
      { path: 'notifications', element: <SuspenseWrapper><NotificationsPage /></SuspenseWrapper> },
      { path: 'settings', element: <SuspenseWrapper><SettingsPage /></SuspenseWrapper> },
      { path: 'settings/users', element: <SuspenseWrapper><SettingsPage /></SuspenseWrapper> },
      // Reports
      { path: 'reports/sales', element: <SuspenseWrapper><RevenuePage /></SuspenseWrapper> },
      { path: 'reports/products', element: <SuspenseWrapper><FinancialReportsPage /></SuspenseWrapper> },
      { path: 'reports/inventory', element: <SuspenseWrapper><InventoryPage /></SuspenseWrapper> },
      { path: 'reports/employees', element: <SuspenseWrapper><AttendancePage /></SuspenseWrapper> },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
])
