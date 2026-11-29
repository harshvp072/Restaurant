import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface MetricCardProps {
  title: string
  value: string | number
  subtitle?: string
  change?: number
  changeLabel?: string
  icon?: React.ComponentType<{ className?: string }>
  iconColor?: string
  iconBg?: string
  loading?: boolean
  onClick?: () => void
}

export function MetricCard({
  title, value, subtitle, change, changeLabel = 'vs yesterday',
  icon: Icon, iconColor = 'text-primary', iconBg = 'bg-primary/10',
  loading, onClick,
}: MetricCardProps) {
  const isPositive = change !== undefined && change >= 0

  return (
    <Card
      className={cn('transition-all', onClick && 'cursor-pointer hover:shadow-medium hover:-translate-y-0.5')}
      onClick={onClick}
    >
      <CardContent className="p-5">
        {loading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-3 w-24 bg-muted rounded" />
            <div className="h-7 w-32 bg-muted rounded" />
          </div>
        ) : (
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
              <p className="text-2xl font-bold tracking-tight">{value}</p>
              {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
              {change !== undefined && (
                <div className={cn('flex items-center gap-1 text-xs font-medium', isPositive ? 'text-green-600' : 'text-red-500')}>
                  {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  <span>{isPositive ? '+' : ''}{change.toFixed(1)}% {changeLabel}</span>
                </div>
              )}
            </div>
            {Icon && (
              <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg shrink-0', iconBg)}>
                <Icon className={cn('h-5 w-5', iconColor)} />
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
