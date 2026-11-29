import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | string, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(Number(amount))
}

export function formatDate(date: string | Date, fmt = 'dd MMM yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, fmt)
}

export function formatDateTime(date: string | Date): string {
  return formatDate(date, 'dd MMM yyyy, hh:mm a')
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`
}

export function truncate(str: string, length = 50): string {
  return str.length > length ? str.slice(0, length) + '…' : str
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-700',
    AVAILABLE: 'bg-green-100 text-green-700',
    COMPLETED: 'bg-green-100 text-green-700',
    PAID: 'bg-green-100 text-green-700',
    PENDING: 'bg-yellow-100 text-yellow-700',
    PREPARING: 'bg-blue-100 text-blue-700',
    CONFIRMED: 'bg-blue-100 text-blue-700',
    OCCUPIED: 'bg-orange-100 text-orange-700',
    RESERVED: 'bg-purple-100 text-purple-700',
    CANCELLED: 'bg-red-100 text-red-700',
    CLEANING: 'bg-gray-100 text-gray-700',
    DRAFT: 'bg-gray-100 text-gray-700',
    READY: 'bg-teal-100 text-teal-700',
    SERVED: 'bg-teal-100 text-teal-700',
  }
  return map[status?.toUpperCase()] ?? 'bg-gray-100 text-gray-600'
}

export function foodTypeColor(type: string): string {
  const map: Record<string, string> = {
    VEG: 'text-green-600',
    NON_VEG: 'text-red-600',
    VEGAN: 'text-emerald-600',
    EGG: 'text-yellow-600',
  }
  return map[type] ?? 'text-gray-500'
}

export function debounce<T extends (...args: unknown[]) => void>(fn: T, delay = 300) {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}
