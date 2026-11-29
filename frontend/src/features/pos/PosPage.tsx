import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Minus, Trash2, ShoppingCart, Search, ChevronRight, Printer, CreditCard } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, foodTypeColor } from '@/lib/utils'

interface MenuItem { id: string; name: string; basePrice: number; foodType: string; categoryId?: string; categoryName?: string; isAvailable: boolean; imageUrl?: string }
interface Category { id: string; name: string }
interface Table { id: string; tableNumber: string; status: string; capacity: number }

interface CartItem { menuItemId: string; name: string; price: number; quantity: number; specialInstructions?: string }

const PAY_METHODS = ['CASH', 'CARD', 'UPI', 'WALLET', 'OTHER']

export default function PosPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()

  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('')
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'>('DINE_IN')
  const [selectedTable, setSelectedTable] = useState('')
  const [discount, setDiscount] = useState(0)
  const [discountType, setDiscountType] = useState<'FLAT' | 'PERCENT'>('FLAT')
  const [payMethod, setPayMethod] = useState('CASH')
  const [specialInstructions, setSpecialInstructions] = useState('')
  const [showPayment, setShowPayment] = useState(false)
  const [creating, setCreating] = useState(false)

  const { data: items = [] } = useQuery<MenuItem[]>({
    queryKey: ['menu-items', branchId],
    queryFn: () => api.get<{ data: MenuItem[] }>(`/branches/${branchId}/menu/items?isAvailable=true`).then(extractData),
    enabled: !!branchId,
  })

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['menu-categories', branchId],
    queryFn: () => api.get<{ data: Category[] }>(`/branches/${branchId}/menu/categories`).then(extractData),
    enabled: !!branchId,
  })

  const { data: tables = [] } = useQuery<Table[]>({
    queryKey: ['tables', branchId],
    queryFn: () => api.get<{ data: Table[] }>(`/branches/${branchId}/tables?status=AVAILABLE`).then(extractData),
    enabled: !!branchId && orderType === 'DINE_IN',
  })

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const idx = prev.findIndex(c => c.menuItemId === item.id)
      if (idx >= 0) {
        const updated = [...prev]
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + 1 }
        return updated
      }
      return [...prev, { menuItemId: item.id, name: item.name, price: item.basePrice, quantity: 1 }]
    })
  }

  const changeQty = (menuItemId: string, delta: number) => {
    setCart(prev => prev.map(c => c.menuItemId === menuItemId ? { ...c, quantity: Math.max(0, c.quantity + delta) } : c).filter(c => c.quantity > 0))
  }

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0)
  const discountAmount = discountType === 'FLAT' ? Math.min(discount, subtotal) : subtotal * discount / 100
  const taxRate = 5
  const taxAmount = (subtotal - discountAmount) * taxRate / 100
  const total = subtotal - discountAmount + taxAmount

  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      const orderRes = await api.post(`/branches/${branchId}/orders`, {
        orderType,
        tableId: orderType === 'DINE_IN' ? selectedTable || null : null,
        specialInstructions,
        items: cart.map(c => ({ menuItemId: c.menuItemId, quantity: c.quantity, unitPrice: c.price })),
        discountAmount: discountAmount,
        discountType,
      })
      const order = orderRes.data.data
      await api.post(`/branches/${branchId}/orders/${order.id}/confirm`)
      await api.post(`/branches/${branchId}/orders/${order.id}/payments`, {
        amount: total, method: payMethod,
      })
      return order
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      setCart([])
      setShowPayment(false)
      setDiscount(0)
      setSelectedTable('')
      toast.success('Order placed successfully!')
    },
    onError: () => toast.error('Failed to place order'),
  })

  const filtered = items.filter(i =>
    (!activeCat || i.categoryId === activeCat) &&
    (!search || i.name.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="flex h-[calc(100vh-7rem)] gap-4 overflow-hidden">
      {/* Left — Menu */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Search + order type */}
        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input className="pl-8" placeholder="Search menu..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {(['DINE_IN', 'TAKEAWAY', 'DELIVERY'] as const).map(t => (
            <Button key={t} size="sm" variant={orderType === t ? 'default' : 'outline'} onClick={() => setOrderType(t)}>
              {t.replace('_', '-')}
            </Button>
          ))}
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-none">
          <button
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${!activeCat ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}
            onClick={() => setActiveCat('')}
          >All</button>
          {categories.map(c => (
            <button
              key={c.id}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${activeCat === c.id ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}
              onClick={() => setActiveCat(c.id)}
            >{c.name}</button>
          ))}
        </div>

        {/* Menu grid */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map(item => {
              const inCart = cart.find(c => c.menuItemId === item.id)
              return (
                <button
                  key={item.id}
                  className="text-left rounded-xl border border-border bg-card p-3 hover:shadow-medium hover:border-primary/30 transition-all group relative"
                  onClick={() => addToCart(item)}
                >
                  <div className="bg-muted rounded-lg h-24 flex items-center justify-center mb-2 text-muted-foreground text-xs overflow-hidden">
                    {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-cover" /> : item.name[0]}
                  </div>
                  <p className="text-sm font-medium line-clamp-2">{item.name}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-sm font-bold text-primary">{formatCurrency(item.basePrice)}</span>
                    <span className={`text-xs ${foodTypeColor(item.foodType)}`}>●</span>
                  </div>
                  {inCart && (
                    <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full h-5 w-5 flex items-center justify-center text-xs font-bold">
                      {inCart.quantity}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Right — Cart */}
      <div className="w-80 flex flex-col border-l border-border pl-4">
        <div className="flex items-center gap-2 mb-4">
          <ShoppingCart className="h-5 w-5" />
          <h2 className="font-semibold">Order</h2>
          <span className="ml-auto text-xs text-muted-foreground">{cart.length} items</span>
          {cart.length > 0 && (
            <button className="text-xs text-destructive hover:underline" onClick={() => setCart([])}>Clear</button>
          )}
        </div>

        {/* Table selection */}
        {orderType === 'DINE_IN' && (
          <div className="mb-3">
            <select value={selectedTable} onChange={e => setSelectedTable(e.target.value)}
              className="h-8 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="">Select Table</option>
              {tables.map(t => <option key={t.id} value={t.id}>Table {t.tableNumber} (Seats {t.capacity})</option>)}
            </select>
          </div>
        )}

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto space-y-2 mb-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
              <ShoppingCart className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-sm">Cart is empty</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.menuItemId} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{formatCurrency(item.price)} each</p>
                </div>
                <div className="flex items-center gap-1">
                  <button className="h-5 w-5 rounded-full border border-border flex items-center justify-center hover:bg-secondary" onClick={() => changeQty(item.menuItemId, -1)}>
                    <Minus className="h-2.5 w-2.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                  <button className="h-5 w-5 rounded-full border border-border flex items-center justify-center hover:bg-secondary" onClick={() => changeQty(item.menuItemId, 1)}>
                    <Plus className="h-2.5 w-2.5" />
                  </button>
                </div>
                <span className="text-sm font-semibold w-16 text-right">{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))
          )}
        </div>

        {/* Summary */}
        {cart.length > 0 && (
          <div className="border-t border-border pt-3 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>

            {/* Discount */}
            <div className="flex gap-2">
              <select value={discountType} onChange={e => setDiscountType(e.target.value as 'FLAT' | 'PERCENT')}
                className="h-7 w-20 rounded border border-input bg-background px-2 text-xs">
                <option value="FLAT">₹ Off</option>
                <option value="PERCENT">% Off</option>
              </select>
              <Input className="h-7 text-xs" type="number" min="0" value={discount || ''}
                onChange={e => setDiscount(Number(e.target.value))} placeholder="Discount" />
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Discount</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">GST (5%)</span>
              <span>{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex justify-between font-bold text-base pt-1 border-t border-border">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>

            {/* Payment method */}
            <div className="grid grid-cols-5 gap-1">
              {PAY_METHODS.map(m => (
                <button key={m} onClick={() => setPayMethod(m)}
                  className={`text-xs py-1 rounded border transition-colors ${payMethod === m ? 'border-primary bg-primary/10 text-primary font-medium' : 'border-border hover:bg-secondary'}`}>
                  {m}
                </button>
              ))}
            </div>

            <Button className="w-full" onClick={() => placeOrderMutation.mutate()} loading={placeOrderMutation.isPending}>
              <CreditCard className="h-4 w-4 mr-2" />
              Place Order · {formatCurrency(total)}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
