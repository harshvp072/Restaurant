import React, { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import {
  LayoutDashboard, ShoppingCart, ClipboardList, ChefHat, Grid3X3, CalendarCheck,
  UtensilsCrossed, Tag, BookOpen, Calculator, Package, Layers, ArrowLeftRight,
  Trash2, Truck, Building2, Users, CalendarDays, Clock, CreditCard, UserCircle,
  TrendingUp, Receipt, BarChart3, PieChart, BarChart2, Warehouse, FileText,
  Bell, Settings, Shield, ChevronLeft, ChevronRight, Utensils
} from 'lucide-react'

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  roles?: string[]
}

interface NavSection {
  title: string
  items: NavItem[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { label: 'POS', href: '/pos', icon: ShoppingCart, roles: ['OWNER','MANAGER','CASHIER'] },
      { label: 'Orders', href: '/orders', icon: ClipboardList },
      { label: 'Kitchen Display', href: '/kitchen', icon: ChefHat },
      { label: 'Tables', href: '/tables', icon: Grid3X3 },
      { label: 'Reservations', href: '/reservations', icon: CalendarCheck },
    ],
  },
  {
    title: 'MENU & RECIPES',
    items: [
      { label: 'Menu Management', href: '/menu', icon: UtensilsCrossed },
      { label: 'Categories', href: '/menu/categories', icon: Tag },
      { label: 'Recipe Management', href: '/recipes', icon: BookOpen },
      { label: 'Recipe Costing', href: '/recipes/costing', icon: Calculator },
    ],
  },
  {
    title: 'INVENTORY',
    items: [
      { label: 'Inv. Dashboard', href: '/inventory', icon: Warehouse },
      { label: 'Ingredients', href: '/inventory/ingredients', icon: Package },
      { label: 'Stock Movements', href: '/inventory/transactions', icon: ArrowLeftRight },
      { label: 'Wastage', href: '/inventory/wastage', icon: Trash2 },
      { label: 'Purchase Orders', href: '/suppliers/purchases', icon: Truck },
      { label: 'Suppliers', href: '/suppliers', icon: Building2 },
    ],
  },
  {
    title: 'PEOPLE',
    items: [
      { label: 'Employees', href: '/employees', icon: Users, roles: ['OWNER','MANAGER'] },
      { label: 'Attendance', href: '/employees/attendance', icon: CalendarDays },
      { label: 'Shifts', href: '/employees/shifts', icon: Clock },
      { label: 'Payroll', href: '/employees/payroll', icon: CreditCard, roles: ['OWNER','MANAGER'] },
      { label: 'Customers', href: '/customers', icon: UserCircle },
    ],
  },
  {
    title: 'FINANCE',
    items: [
      { label: 'Revenue', href: '/finance/revenue', icon: TrendingUp, roles: ['OWNER','MANAGER'] },
      { label: 'Expenses', href: '/expenses', icon: Receipt },
      { label: 'Profit & Loss', href: '/finance/pnl', icon: BarChart3, roles: ['OWNER','MANAGER'] },
      { label: 'Payments', href: '/finance/payments', icon: CreditCard },
      { label: 'Financial Reports', href: '/finance/reports', icon: FileText, roles: ['OWNER','MANAGER'] },
    ],
  },
  {
    title: 'ANALYTICS',
    items: [
      { label: 'Sales Analytics', href: '/reports/sales', icon: BarChart2 },
      { label: 'Product Performance', href: '/reports/products', icon: PieChart },
      { label: 'Inventory Analytics', href: '/reports/inventory', icon: Layers },
      { label: 'Employee Reports', href: '/reports/employees', icon: Users, roles: ['OWNER','MANAGER'] },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { label: 'Notifications', href: '/notifications', icon: Bell },
      { label: 'User Management', href: '/settings/users', icon: Shield, roles: ['OWNER','SUPER_ADMIN'] },
      { label: 'Settings', href: '/settings', icon: Settings },
    ],
  },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const { user } = useAuthStore()
  const location = useLocation()

  const canView = (item: NavItem) => {
    if (!item.roles) return true
    return user ? item.roles.includes(user.role) : false
  }

  return (
    <aside
      className={cn(
        'relative flex h-screen flex-col border-r border-border bg-card transition-all duration-200',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center gap-2.5 px-4 py-4 border-b border-border', collapsed && 'justify-center px-2')}>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0">
          <Utensils className="h-4 w-4" />
        </div>
        {!collapsed && (
          <div>
            <p className="text-sm font-bold leading-tight">Spice Garden</p>
            <p className="text-[10px] text-muted-foreground">Restaurant ERP</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {NAV_SECTIONS.map((section) => {
          const visibleItems = section.items.filter(canView)
          if (visibleItems.length === 0) return null

          return (
            <div key={section.title}>
              {!collapsed && (
                <p className="mb-1.5 px-2 text-[10px] font-semibold tracking-wider text-muted-foreground">
                  {section.title}
                </p>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    end={item.href === '/dashboard'}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors',
                        isActive
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                        collapsed && 'justify-center px-2',
                      )
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </NavLink>
                ))}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground shadow-soft z-10"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>

      {/* User info */}
      {!collapsed && user && (
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
              {user.firstName[0]}{user.lastName?.[0] ?? ''}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium">{user.firstName} {user.lastName}</p>
              <p className="truncate text-[10px] text-muted-foreground">{user.role}</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
