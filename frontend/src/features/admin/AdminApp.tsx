/**
 * The administration dashboard, loaded as its own chunk on /admin/*.
 * Every page requires a staff session; the API enforces it too.
 */
import {
  Bike,
  ClipboardList,
  Cog,
  Gift,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MapPin,
  QrCode,
  Tags,
  TicketPercent,
  UtensilsCrossed,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router'

import './i18n'

import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Logo } from '@/components/Logo'
import { Toaster } from '@/components/Toaster'
import { useBrand } from '@/hooks/useBrand'
import { useRestaurant } from '@/hooks/useCatalog'
import { cx } from '@/lib/cx'

import { useLogout } from './auth'
import { RequireStaff } from './RequireStaff'
import { CategoriesPage } from './pages/CategoriesPage'
import { CouponsPage } from './pages/CouponsPage'
import { CouriersPage } from './pages/CouriersPage'
import { DashboardPage } from './pages/DashboardPage'
import { DeliveryPage } from './pages/DeliveryPage'
import { ImportPage } from './pages/ImportPage'
import { LoginPage } from './pages/LoginPage'
import { OrderDetailPage } from './pages/OrderDetailPage'
import { OfferEditPage } from './pages/OfferEditPage'
import { OffersPage } from './pages/OffersPage'
import { OrdersPage } from './pages/OrdersPage'
import { AddonsPage } from './pages/AddonsPage'
import { ProductEditPage } from './pages/ProductEditPage'
import { ProductsPage } from './pages/ProductsPage'
import { QrMenuPage } from './pages/QrMenuPage'
import { SettingsPage } from './pages/SettingsPage'

const NAV = [
  { to: '/admin/dashboard', key: 'dashboard', icon: LayoutDashboard },
  { to: '/admin/orders', key: 'orders', icon: ClipboardList },
  { to: '/admin/products', key: 'products', icon: UtensilsCrossed },
  { to: '/admin/offers', key: 'offers', icon: Gift },
  { to: '/admin/coupons', key: 'coupons', icon: TicketPercent },
  { to: '/admin/qr', key: 'qr', icon: QrCode },
  { to: '/admin/categories', key: 'categories', icon: Tags },
  { to: '/admin/delivery', key: 'delivery', icon: MapPin },
  { to: '/admin/couriers', key: 'couriers', icon: Bike },
  { to: '/admin/settings', key: 'settings', icon: Cog },
] as const

function AdminShell() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const logout = useLogout()
  const { data: restaurant } = useRestaurant()
  useBrand(restaurant) // the restaurant's colours and favicon here too

  return (
    <RequireStaff>
      {(user) => (
        <div className="flex min-h-dvh flex-col bg-background lg:flex-row">
          <title>{`${t('admin.title')} | ${restaurant?.name ?? t('brand.name')}`}</title>
          <meta name="robots" content="noindex" />
          <aside className="sticky top-0 z-30 border-b border-border bg-surface lg:h-dvh lg:w-64 lg:shrink-0 lg:border-e lg:border-b-0 print:hidden">
            {/* Phones: logo and account tools on one row, the sections scroll below.
                Large screens: a sidebar with the tools at the bottom. */}
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center lg:flex lg:h-full lg:flex-col lg:items-stretch">
              <Link
                to="/admin/dashboard"
                className="flex min-w-0 flex-col items-start px-4 pt-3 pb-2 lg:px-5 lg:pt-6 lg:pb-4"
              >
                <Logo restaurant={restaurant} fallbackName={t('brand.name')} />
                <span className="mt-1 hidden text-xs font-semibold text-muted lg:block">
                  {t('admin.title')}
                </span>
              </Link>
              <div className="flex items-center gap-1 pe-2 text-sm lg:order-last lg:block lg:space-y-1 lg:border-t lg:border-border lg:p-3">
                <div className="flex items-center gap-1 lg:px-1 lg:pb-2">
                  <LanguageSwitcher />
                  <ThemeToggle />
                </div>
                <p className="hidden truncate px-3 text-xs text-muted lg:block" title={user.email}>
                  {user.email}
                </p>
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden min-h-10 items-center gap-3 rounded-xl px-3 font-semibold text-muted hover:bg-surface-raised hover:text-foreground lg:flex"
                >
                  <ExternalLink aria-hidden className="size-4" />
                  {t('admin.nav.viewSite')}
                </a>
                <button
                  type="button"
                  onClick={() =>
                    logout.mutate(undefined, { onSettled: () => navigate('/admin/login') })
                  }
                  className="flex size-10 items-center justify-center gap-3 rounded-full font-semibold text-muted hover:bg-surface-raised hover:text-foreground lg:h-10 lg:w-full lg:justify-start lg:rounded-xl lg:px-3"
                >
                  <LogOut aria-hidden className="size-4 shrink-0 rtl:-scale-x-100" />
                  <span className="max-lg:sr-only">{t('admin.nav.logout')}</span>
                </button>
              </div>
              <nav
                aria-label={t('admin.nav.label')}
                className="col-span-2 px-2 pb-2 lg:flex-1 lg:overflow-y-auto lg:px-3"
              >
                <ul className="flex scrollbar-none gap-1 overflow-x-auto lg:flex-col">
                  {NAV.map(({ to, key, icon: Icon }) => (
                    <li key={key} className="shrink-0">
                      <NavLink
                        to={to}
                        className={({ isActive }) =>
                          cx(
                            'flex min-h-10 items-center gap-3 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap transition-colors lg:min-h-11 lg:rounded-xl',
                            isActive
                              ? 'bg-brand text-on-brand'
                              : 'text-muted hover:bg-surface-raised hover:text-foreground',
                          )
                        }
                      >
                        <Icon aria-hidden className="size-[1.125rem]" />
                        {t(`admin.nav.${key}`)}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </aside>
          <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10 print:p-0">
            {restaurant?.demo_mode && (
              <p className="mx-auto mb-6 max-w-6xl rounded-card bg-cta/25 px-4 py-2.5 text-sm font-medium print:hidden">
                {t('demo.adminNotice')}
              </p>
            )}
            <div className="mx-auto max-w-6xl">
              <Outlet context={user} />
            </div>
          </main>
          <Toaster />
        </div>
      )}
    </RequireStaff>
  )
}

export function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<AdminShell />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/addons" element={<AddonsPage />} />
        <Route path="products/import" element={<ImportPage />} />
        <Route path="products/new" element={<ProductEditPage />} />
        <Route path="products/:id" element={<ProductEditPage />} />
        <Route path="offers" element={<OffersPage />} />
        <Route path="offers/new" element={<OfferEditPage />} />
        <Route path="offers/:id" element={<OfferEditPage />} />
        <Route path="coupons" element={<CouponsPage />} />
        <Route path="qr" element={<QrMenuPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="delivery" element={<DeliveryPage />} />
        <Route path="couriers" element={<CouriersPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  )
}
