/**
 * Back-office API (/api/admin/*, /api/auth/*). Session cookie + CSRF header
 * are handled by apiFetch. Images are uploaded with a separate multipart
 * PATCH so that every other save stays plain JSON.
 */
import { apiFetch } from '@/services/api'
import type { Paginated } from '@/types/api'

// --- Types ------------------------------------------------------------------------

export interface StaffUser {
  id: number
  email: string
  first_name: string
  last_name: string
  role: 'owner' | 'manager' | 'courier'
  is_owner: boolean
  is_courier: boolean
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled'

export const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'completed',
  'cancelled',
]

export interface AdminOrderItem {
  id: number
  product: number | null
  offer: number | null
  choices: {
    id: number
    group_name: string
    product: number | null
    product_name: string
    quantity: number
  }[]
  product_name: string
  product_price: string
  variant_name: string
  variant_price: string
  addons: { id: number; addon: number | null; addon_name: string; addon_price: string }[]
  quantity: number
  unit_price: string
  line_total: string
  special_instructions: string
  /** Current photo of the dish; null without one, or once the dish is deleted. */
  image: string | null
}

/** A status an order can move to ("pending" is only ever the starting point). */
export type NextStatus = Exclude<OrderStatus, 'pending'>

/** Why a courier came back with an order. */
export type CancellationReason =
  'customer_absent' | 'unreachable' | 'customer_refused' | 'wrong_address' | 'other'

/** One step of an order's history. Names are kept as they were at the time. */
export type AdminOrderEvent = {
  id: number
  courier_name: string
  actor_name: string
  /** Empty on orders older than the history. */
  actor_role: 'customer' | 'staff' | 'courier' | 'system' | ''
  created_at: string
} & ({ kind: 'status'; status: OrderStatus } | { kind: 'courier'; status: '' })

export interface AdminOrderSummary {
  id: number
  reference: string
  status: OrderStatus
  allowed_statuses: NextStatus[]
  order_type: 'delivery' | 'pickup'
  customer_name: string
  customer_phone: string
  delivery_address: string
  city: string
  delivery_zone: number | null
  delivery_zone_name: string
  customer_notes: string
  item_count: number
  items: AdminOrderItem[]
  delivery_fee: string
  discount_amount: string
  total: string
  currency: string
  created_at: string
  confirmed_at: string | null
  courier: number | null
  courier_name: string | null
  picked_up_at: string | null
  delivered_at: string | null
  /** Set when a courier cancelled during the delivery. */
  cancellation_reason: CancellationReason | ''
  cancellation_note: string
}

export interface AdminOrderDetail extends Omit<AdminOrderSummary, 'item_count'> {
  language: string
  subtotal: string
  coupon_code: string
  whatsapp_number: string
  whatsapp_message: string
  updated_at: string
  courier_phone: string | null
  assigned_at: string | null
  events: AdminOrderEvent[]
}

export interface DashboardSummary {
  orders: number
  confirmed: number
  pending: number
  completed: number
  cancelled: number
  revenue: string
  average_order_value: string
}

/** Last N days, or a custom range (both days included). */
export type DashboardPeriod = { days: number } | { start: string; end: string }

export interface Dashboard {
  orders: {
    initiated: number
    confirmed: number
    revenue: string
    by_status: Record<OrderStatus, number>
  }
  today: DashboardSummary
  period: DashboardSummary & { start: string; end: string }
  order_types: Record<'delivery' | 'pickup', { orders: number; revenue: string }>
  products: { total: number; active: number; available: number }
  popular_products: {
    product_id: number
    name: string
    quantity: number
    revenue: string
    orders: number
  }[]
  orders_by_date: { date: string; orders: number; confirmed: number; revenue: string }[]
  period_days: number
}

export interface Translated {
  name_fr: string
  name_ar: string
  name_en: string
}

export interface AdminCategory extends Translated {
  id: number
  slug: string
  description_fr: string
  description_ar: string
  description_en: string
  image: string | null
  display_order: number
  is_active: boolean
  product_count: number
}

export interface AdminAddon extends Translated {
  id: number
  price: string
  display_order: number
  is_active: boolean
}

export interface AdminVariant extends Translated {
  id: number
  product: number
  price_delta: string
  display_order: number
  is_active: boolean
}

export interface AdminProduct extends Translated {
  id: number
  category: number
  slug: string
  description_fr: string
  description_ar: string
  description_en: string
  price: string
  sale_price: string | null
  effective_price: string
  image: string | null
  is_active: boolean
  is_available: boolean
  is_featured: boolean
  display_order: number
  addons: number[]
  variants: AdminVariant[]
  images: { id: number; product: number; image: string; display_order: number }[]
  created_at: string
  updated_at: string
}

export interface AdminOfferGroup extends Translated {
  id?: number
  /** Number of dishes the customer picks in this group. */
  quantity: number
  products: number[]
  display_order?: number
}

export interface AdminOffer extends Translated {
  id: number
  slug: string
  description_fr: string
  description_ar: string
  description_en: string
  price: string
  image: string | null
  is_active: boolean
  starts_on: string | null
  ends_on: string | null
  display_order: number
  groups: AdminOfferGroup[]
  created_at: string
  updated_at: string
}

export interface AdminZone extends Translated {
  id: number
  delivery_fee: string
  minimum_order_amount: string
  display_order: number
  is_active: boolean
}

export type CouponType = 'percent' | 'fixed'

export interface AdminCoupon {
  id: number
  code: string
  description: string
  discount_type: CouponType
  value: string
  minimum_order_amount: string
  starts_at: string | null
  expires_at: string | null
  usage_limit: number | null
  times_used: number
  is_active: boolean
}

export type AdminCouponInput = Omit<AdminCoupon, 'id' | 'times_used'>

export interface AdminSettings {
  name: string
  logo: string | null
  description_fr: string
  description_ar: string
  description_en: string
  address: string
  city: string
  phone: string
  whatsapp_number: string
  email: string
  currency: string
  facebook_url: string
  instagram_url: string
  tiktok_url: string
  google_maps_url: string
  is_accepting_orders: boolean
  delivery_enabled: boolean
  pickup_enabled: boolean
  auto_assign_couriers: boolean
  minimum_order_amount: string
  free_delivery_threshold: string | null
  delivery_time_minutes: number | null
  tagline_fr: string
  tagline_ar: string
  tagline_en: string
  primary_color: string
  secondary_color: string
  accent_color: string
  favicon: string | null
  announcement_fr: string
  announcement_ar: string
  announcement_en: string
  hero_title_fr: string
  hero_title_ar: string
  hero_title_en: string
  hero_subtitle_fr: string
  hero_subtitle_ar: string
  hero_subtitle_en: string
  hero_image: string | null
  hero_image_mobile: string | null
  meta_description_fr: string
  meta_description_ar: string
  meta_description_en: string
  share_image: string | null
}

/** Settings fields that hold an uploaded image. */
export const BRAND_IMAGES = [
  'logo',
  'favicon',
  'hero_image',
  'hero_image_mobile',
  'share_image',
] as const
export type BrandImage = (typeof BRAND_IMAGES)[number]

export interface AdminCourier {
  id: number
  email: string
  first_name: string
  last_name: string
  phone: string
  zones: number[]
  is_on_duty: boolean
  is_active: boolean
  active_orders: number
  last_assigned_at: string | null
  created_at: string
}

export interface AdminOpeningHour {
  id?: number
  weekday: number
  opens_at: string | null
  closes_at: string | null
  is_closed: boolean
}

// --- Helpers ---------------------------------------------------------------------

type Params = Record<string, string | number | boolean | string[] | null | undefined>

function query(params: Params = {}): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) value.forEach((item) => search.append(key, item))
    else search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

function uploadImage(path: string, file: File, field = 'image') {
  const form = new FormData()
  form.append(field, file)
  return apiFetch<unknown>(path, { method: 'PATCH', body: form })
}

/** Generic CRUD for a collection under /admin/. */
function resource<T, Input = Partial<T>>(base: string) {
  return {
    list: (params?: Params) => apiFetch<Paginated<T>>(`${base}${query(params)}`),
    get: (id: number) => apiFetch<T>(`${base}${id}/`),
    create: (data: Input) => apiFetch<T>(base, { method: 'POST', body: data }),
    update: (id: number, data: Input) =>
      apiFetch<T>(`${base}${id}/`, { method: 'PATCH', body: data }),
    remove: (id: number) => apiFetch<unknown>(`${base}${id}/`, { method: 'DELETE' }),
  }
}

// --- Endpoints -------------------------------------------------------------------

export const authApi = {
  csrf: () => apiFetch<unknown>('/auth/csrf/'),
  me: () => apiFetch<StaffUser>('/auth/me/'),
  login: (email: string, password: string) =>
    apiFetch<StaffUser>('/auth/login/', { method: 'POST', body: { email, password } }),
  logout: () => apiFetch<unknown>('/auth/logout/', { method: 'POST' }),
}

export const dashboardApi = {
  get: (period: DashboardPeriod) => apiFetch<Dashboard>(`/admin/dashboard/${query(period)}`),
}

export const ordersApi = {
  list: (params: Params) =>
    apiFetch<Paginated<AdminOrderSummary>>(`/admin/orders/${query(params)}`),
  counts: () => apiFetch<Record<OrderStatus, number>>('/admin/orders/counts/'),
  get: (id: number) => apiFetch<AdminOrderDetail>(`/admin/orders/${id}/`),
  setStatus: (id: number, status: OrderStatus) =>
    apiFetch<AdminOrderDetail>(`/admin/orders/${id}/status/`, {
      method: 'PATCH',
      body: { status },
    }),
  assignCourier: (id: number, courier: number | null) =>
    apiFetch<AdminOrderDetail>(`/admin/orders/${id}/courier/`, {
      method: 'PATCH',
      body: { courier },
    }),
  autoAssign: (id: number) =>
    apiFetch<AdminOrderDetail>(`/admin/orders/${id}/auto-assign/`, { method: 'POST' }),
}

export const productsApi = {
  ...resource<AdminProduct>('/admin/products/'),
  uploadImage: (id: number, file: File) => uploadImage(`/admin/products/${id}/`, file),
  clearImage: (id: number) =>
    apiFetch<AdminProduct>(`/admin/products/${id}/`, { method: 'PATCH', body: { image: null } }),
  variants: (productId: number) => ({
    create: (data: Partial<AdminVariant>) =>
      apiFetch<AdminVariant>(`/admin/products/${productId}/variants/`, {
        method: 'POST',
        body: data,
      }),
    update: (id: number, data: Partial<AdminVariant>) =>
      apiFetch<AdminVariant>(`/admin/products/${productId}/variants/${id}/`, {
        method: 'PATCH',
        body: data,
      }),
    remove: (id: number) =>
      apiFetch<unknown>(`/admin/products/${productId}/variants/${id}/`, { method: 'DELETE' }),
  }),
  addPhoto: (productId: number, file: File) => {
    const form = new FormData()
    form.append('image', file)
    return apiFetch<unknown>(`/admin/products/${productId}/images/`, { method: 'POST', body: form })
  },
  removePhoto: (productId: number, id: number) =>
    apiFetch<unknown>(`/admin/products/${productId}/images/${id}/`, { method: 'DELETE' }),
}

export type ImportAction = 'create' | 'update' | 'skip' | 'error'
export type ImportIssueCode =
  | 'required'
  | 'too_long'
  | 'invalid_price'
  | 'sale_not_below_price'
  | 'invalid_boolean'
  | 'duplicate_in_file'

export interface ImportRow {
  line: number
  action: ImportAction
  category: string
  name_fr: string
  price: string | null
  sale_price: string | null
  new_category: boolean
  existing_id: number | null
  errors: { field: string; code: ImportIssueCode }[]
}

export interface ImportReport {
  committed: boolean
  update_existing: boolean
  columns: string[]
  ignored_columns: string[]
  summary: Record<ImportAction, number> & { total: number; new_categories: string[] }
  rows: ImportRow[]
}

/** Menu import: a preview first, then the same file again with commit. */
export const importApi = {
  run: (file: File, { updateExisting, commit }: { updateExisting: boolean; commit: boolean }) => {
    const form = new FormData()
    form.append('file', file)
    form.append('update_existing', String(updateExisting))
    form.append('commit', String(commit))
    return apiFetch<ImportReport>('/admin/products/import/', { method: 'POST', body: form })
  },
}

export const addonsApi = resource<AdminAddon>('/admin/addons/')

/** Every product (all pages), e.g. to choose the dishes of an offer. */
export async function allProducts(): Promise<AdminProduct[]> {
  const products: AdminProduct[] = []
  for (let page = 1; page <= 20; page += 1) {
    const data = await productsApi.list({ page, page_size: 100 })
    products.push(...data.results)
    if (!data.next) break
  }
  return products
}

type OfferInput = Partial<Omit<AdminOffer, 'id' | 'image' | 'created_at' | 'updated_at'>>

export const offersApi = {
  list: () => apiFetch<AdminOffer[]>('/admin/offers/'),
  get: (id: number) => apiFetch<AdminOffer>(`/admin/offers/${id}/`),
  create: (data: OfferInput) =>
    apiFetch<AdminOffer>('/admin/offers/', { method: 'POST', body: data }),
  update: (id: number, data: OfferInput) =>
    apiFetch<AdminOffer>(`/admin/offers/${id}/`, { method: 'PATCH', body: data }),
  remove: (id: number) => apiFetch<unknown>(`/admin/offers/${id}/`, { method: 'DELETE' }),
  uploadImage: (id: number, file: File) => uploadImage(`/admin/offers/${id}/`, file),
  clearImage: (id: number) =>
    apiFetch<AdminOffer>(`/admin/offers/${id}/`, { method: 'PATCH', body: { image: null } }),
}

export const categoriesApi = {
  ...resource<AdminCategory>('/admin/categories/'),
  uploadImage: (id: number, file: File) => uploadImage(`/admin/categories/${id}/`, file),
  clearImage: (id: number) =>
    apiFetch<AdminCategory>(`/admin/categories/${id}/`, { method: 'PATCH', body: { image: null } }),
  reorder: (ids: number[]) =>
    apiFetch<AdminCategory[]>('/admin/categories/reorder/', { method: 'POST', body: { ids } }),
}

export const zonesApi = resource<AdminZone>('/admin/delivery/zones/')

const coupons = resource<AdminCoupon, AdminCouponInput>('/admin/coupons/')
export const couponsApi = {
  ...coupons,
  // Not paginated: a restaurant runs a handful of codes.
  list: () => apiFetch<AdminCoupon[]>('/admin/coupons/'),
}

export const couriersApi = {
  // Couriers are few: the endpoint returns the full list (no pagination).
  list: () => apiFetch<AdminCourier[]>('/admin/couriers/'),
  create: (data: Partial<AdminCourier> & { password?: string }) =>
    apiFetch<AdminCourier>('/admin/couriers/', { method: 'POST', body: data }),
  update: (id: number, data: Partial<AdminCourier> & { password?: string }) =>
    apiFetch<AdminCourier>(`/admin/couriers/${id}/`, { method: 'PATCH', body: data }),
  remove: (id: number) => apiFetch<unknown>(`/admin/couriers/${id}/`, { method: 'DELETE' }),
}

export const settingsApi = {
  get: () => apiFetch<AdminSettings>('/admin/settings/'),
  update: (data: Partial<AdminSettings>) =>
    apiFetch<AdminSettings>('/admin/settings/', { method: 'PATCH', body: data }),
  /** New files in one multipart request; cleared images are sent as null. */
  saveImages: async (files: Partial<Record<BrandImage, File>>, cleared: BrandImage[]) => {
    const entries = Object.entries(files)
    if (entries.length) {
      const form = new FormData()
      for (const [field, file] of entries) form.append(field, file)
      await apiFetch<AdminSettings>('/admin/settings/', { method: 'PATCH', body: form })
    }
    if (cleared.length) {
      await apiFetch<AdminSettings>('/admin/settings/', {
        method: 'PATCH',
        body: Object.fromEntries(cleared.map((field) => [field, null])),
      })
    }
  },
  hours: () => apiFetch<AdminOpeningHour[]>('/admin/settings/hours/'),
  saveHours: (hours: AdminOpeningHour[]) =>
    apiFetch<AdminOpeningHour[]>('/admin/settings/hours/', { method: 'PUT', body: { hours } }),
}
