import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { Utensils } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { useAuthStore } from '@/store/authStore'
import { authApi } from './authApi'

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
})

type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const { mutate, isPending } = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken, data.refreshToken)
      toast.success(`Welcome back, ${data.user.firstName}!`)
      navigate('/dashboard')
    },
    onError: () => {
      toast.error('Invalid email or password')
    },
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Utensils className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold">Restaurant ERP</p>
              <p className="text-xs text-muted-foreground">Management Platform</p>
            </div>
          </div>
        </div>

        <Card className="shadow-medium">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl">Sign in</CardTitle>
            <CardDescription>Enter your credentials to access the dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((d) => mutate(d))} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input
                  {...register('email')}
                  type="email"
                  placeholder="owner@restaurant.com"
                  autoComplete="email"
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label>Password</Label>
                <Input
                  {...register('password')}
                  type="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
              </div>

              <Button type="submit" className="w-full" loading={isPending}>
                Sign in
              </Button>
            </form>

            {/* Demo credentials */}
            <div className="mt-5 rounded-lg bg-muted p-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Demo credentials</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { role: 'Owner', email: 'owner@spicegardenrestaurant.com', password: 'Owner@1234' },
                  { role: 'Manager', email: 'manager@spicegardenrestaurant.com', password: 'Manager@1234' },
                  { role: 'Cashier', email: 'cashier@spicegardenrestaurant.com', password: 'Cashier@1234' },
                  { role: 'Super Admin', email: 'admin@rms.local', password: 'Admin@1234' },
                ].map((cred) => (
                  <div key={cred.role} className="rounded bg-background p-1.5">
                    <p className="font-medium text-foreground">{cred.role}</p>
                    <p className="text-muted-foreground truncate">{cred.email}</p>
                    <p className="text-muted-foreground">{cred.password}</p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
