import { api, extractData } from '@/lib/api'

export interface LoginPayload { email: string; password: string }
export interface RegisterPayload {
  email: string; password: string; firstName: string; lastName?: string; phone?: string
}

export interface AuthUser {
  id: string; email: string; firstName: string; lastName?: string; role: string
  restaurantId?: string; branchId?: string
}

export interface AuthResponse {
  accessToken: string; refreshToken: string; tokenType: string; expiresIn: number; user: AuthUser
}

export const authApi = {
  login: (data: LoginPayload) =>
    api.post<{ data: AuthResponse }>('/auth/login', data).then(extractData),
  register: (data: RegisterPayload) =>
    api.post<{ data: AuthResponse }>('/auth/register', data).then(extractData),
  logout: () => api.post('/auth/logout'),
  me: () => api.get<{ data: AuthUser }>('/auth/me').then(extractData),
}
