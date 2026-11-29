import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, Package, ShoppingBag, Settings, CheckCheck } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'

interface Notification { id: string; type: string; title: string; body?: string; isRead: boolean; referenceType?: string; createdAt: string }

const TYPE_ICONS: Record<string, React.ReactNode> = {
  LOW_STOCK: <Package className='h-4 w-4 text-orange-500' />,
  ORDER: <ShoppingBag className='h-4 w-4 text-blue-500' />,
  SYSTEM: <Settings className='h-4 w-4 text-gray-500' />,
  PAYMENT: <ShoppingBag className='h-4 w-4 text-green-500' />,
}

const TYPE_BG: Record<string, string> = {
  LOW_STOCK: 'bg-orange-50 dark:bg-orange-950/20',
  ORDER: 'bg-blue-50 dark:bg-blue-950/20',
  SYSTEM: 'bg-gray-50 dark:bg-gray-800/30',
  PAYMENT: 'bg-green-50 dark:bg-green-950/20',
}

export default function NotificationsPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState('ALL')

  const { data: notifications = [], isLoading } = useQuery<Notification[]>({ queryKey: ['notifications'], queryFn: () => api.get<{ data: Notification[] }>('/notifications').then(extractData), enabled: !!user, refetchInterval: 30000 })

  const readMut = useMutation({ mutationFn: (id: string) => api.put('/notifications/' + id + '/read', {}), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) })
  const readAllMut = useMutation({ mutationFn: () => api.put('/notifications/read-all', {}), onSuccess: () => { qc.invalidateQueries({ queryKey: ['notifications'] }); toast.success('All notifications marked as read') } })

  const tabs = [
    { id: 'ALL', label: 'All', count: notifications.length },
    { id: 'UNREAD', label: 'Unread', count: notifications.filter(n => !n.isRead).length },
    { id: 'LOW_STOCK', label: 'Low Stock', count: notifications.filter(n => n.type === 'LOW_STOCK').length },
    { id: 'ORDER', label: 'Orders', count: notifications.filter(n => n.type === 'ORDER').length },
  ]

  const filtered = notifications.filter(n => {
    if (activeTab === 'ALL') return true
    if (activeTab === 'UNREAD') return !n.isRead
    return n.type === activeTab
  })

  const unreadCount = notifications.filter(n => !n.isRead).length

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold flex items-center gap-2'>
            <Bell className='h-6 w-6' /> Notifications
            {unreadCount > 0 && <Badge variant='destructive' className='ml-1'>{unreadCount}</Badge>}
          </h1>
          <p className='text-sm text-muted-foreground'>{notifications.length} total · {unreadCount} unread</p>
        </div>
        {unreadCount > 0 && <Button variant='outline' size='sm' onClick={() => readAllMut.mutate()} loading={readAllMut.isPending}><CheckCheck className='h-4 w-4 mr-2' />Mark All Read</Button>}
      </div>

      <div className='flex gap-1 border-b border-border pb-0'>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={'px-4 py-2 text-sm font-medium border-b-2 transition-colors ' + (activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
            {tab.label} {tab.count > 0 && <span className='ml-1 text-xs bg-muted px-1.5 py-0.5 rounded-full'>{tab.count}</span>}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className='space-y-2'>{Array.from({ length: 5 }).map((_, i) => <div key={i} className='h-16 rounded-lg bg-muted animate-pulse' />)}</div>
      ) : filtered.length === 0 ? (
        <div className='rounded-xl border border-dashed border-border p-12 text-center'>
          <Bell className='h-10 w-10 text-muted-foreground/40 mx-auto mb-3' />
          <p className='font-medium text-muted-foreground'>No notifications</p>
          <p className='text-sm text-muted-foreground mt-1'>Low stock alerts, order updates, and system messages will appear here</p>
        </div>
      ) : (
        <div className='space-y-2'>
          {filtered.map(notif => (
            <div key={notif.id} className={'flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-all hover:shadow-soft ' + (notif.isRead ? 'border-border bg-card' : 'border-primary/20 ' + (TYPE_BG[notif.type] || 'bg-muted/30'))} onClick={() => !notif.isRead && readMut.mutate(notif.id)}>
              <div className='mt-0.5'>{TYPE_ICONS[notif.type] || <Bell className='h-4 w-4' />}</div>
              <div className='flex-1'>
                <div className='flex items-start justify-between gap-2'>
                  <p className={'text-sm ' + (notif.isRead ? 'text-foreground' : 'font-semibold')}>{notif.title}</p>
                  <span className='text-xs text-muted-foreground whitespace-nowrap'>{formatDate(notif.createdAt, 'dd MMM, hh:mm a')}</span>
                </div>
                {notif.body && <p className='text-xs text-muted-foreground mt-0.5'>{notif.body}</p>}
              </div>
              {!notif.isRead && <div className='h-2 w-2 rounded-full bg-primary mt-1 shrink-0' />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
