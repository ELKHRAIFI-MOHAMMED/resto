import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { routes } from '@/router'
import { apiError, mockApi, renderRoutes, type MockRequest } from '@/test/utils'

import type { AdminOrderDetail, AdminSettings, Dashboard, ImportReport, StaffUser } from './api'

const owner: StaffUser = {
  id: 1,
  email: 'owner@example.com',
  first_name: '',
  last_name: '',
  role: 'owner',
  is_owner: true,
  is_courier: false,
}
const manager: StaffUser = {
  ...owner,
  id: 2,
  email: 'manager@example.com',
  role: 'manager',
  is_owner: false,
}

const dashboard: Dashboard = {
  orders: {
    initiated: 12,
    confirmed: 9,
    revenue: '1450.00',
    by_status: {
      pending: 3,
      confirmed: 2,
      preparing: 1,
      ready: 0,
      out_for_delivery: 1,
      delivered: 2,
      completed: 4,
      cancelled: 1,
    },
  },
  today: {
    orders: 5,
    confirmed: 4,
    pending: 1,
    completed: 2,
    cancelled: 0,
    revenue: '620.00',
    average_order_value: '155.00',
  },
  period: {
    start: '2026-10-24',
    end: '2026-11-22',
    orders: 12,
    confirmed: 9,
    pending: 3,
    completed: 4,
    cancelled: 1,
    revenue: '1450.00',
    average_order_value: '181.25',
  },
  order_types: {
    delivery: { orders: 9, revenue: '1100.00' },
    pickup: { orders: 3, revenue: '350.00' },
  },
  products: { total: 14, active: 14, available: 13 },
  popular_products: [
    { product_id: 3, name: 'Tacos Poulet', quantity: 8, revenue: '480.00', orders: 6 },
  ],
  orders_by_date: [
    { date: '2026-11-21', orders: 4, confirmed: 3, revenue: '500.00' },
    { date: '2026-11-22', orders: 8, confirmed: 6, revenue: '950.00' },
  ],
  period_days: 30,
}

const order: AdminOrderDetail = {
  id: 7,
  reference: 'RF-2026-0007',
  status: 'pending',
  allowed_statuses: ['confirmed', 'cancelled'],
  order_type: 'delivery',
  customer_name: 'Sara',
  customer_phone: '+212612345678',
  city: 'Casablanca',
  delivery_address: '5 rue Test',
  delivery_zone: 1,
  delivery_zone_name: 'Maârif',
  customer_notes: 'Sonner deux fois',
  language: 'fr',
  items: [
    {
      id: 1,
      product: 3,
      offer: null,
      choices: [],
      product_name: 'Tacos Poulet',
      product_price: '45.00',
      variant_name: 'L',
      variant_price: '15.00',
      addons: [],
      quantity: 2,
      unit_price: '60.00',
      line_total: '120.00',
      special_instructions: 'Sans oignon',
      image: '/media/tacos.webp',
    },
  ],
  subtotal: '120.00',
  delivery_fee: '15.00',
  discount_amount: '0.00',
  coupon_code: '',
  total: '135.00',
  currency: 'MAD',
  whatsapp_number: '212600000000',
  whatsapp_message: 'Bonjour ! Je souhaite passer une commande.',
  created_at: '2026-11-22T18:00:00Z',
  updated_at: '2026-11-22T18:00:00Z',
  confirmed_at: null,
  courier: null,
  courier_name: null,
  courier_phone: null,
  assigned_at: null,
  picked_up_at: null,
  delivered_at: null,
  cancellation_reason: '',
  cancellation_note: '',
  events: [
    {
      id: 1,
      kind: 'status',
      status: 'pending',
      courier_name: '',
      actor_name: 'Sara',
      actor_role: 'customer',
      created_at: '2026-11-22T18:00:00Z',
    },
  ],
}

const page = <T,>(results: T[]) => ({ count: results.length, next: null, previous: null, results })

function mockAdmin(user: StaffUser | null, extra: Record<string, unknown> = {}) {
  let session = user
  const calls: MockRequest[] = []
  mockApi({
    '/auth/csrf/': null,
    '/auth/me/': () => (session ? session : apiError(403, 'not_authenticated')),
    '/auth/login/': (request: MockRequest) => {
      const body = request.body as { password: string }
      if (body.password !== 'right-password')
        return apiError(400, 'validation_error', { non_field_errors: ['x'] })
      session = owner
      return owner
    },
    '/auth/logout/': () => {
      session = null
      return null
    },
    '/admin/dashboard/': (request: MockRequest) => {
      calls.push(request)
      return dashboard
    },
    '/admin/orders/': (request: MockRequest) => {
      calls.push(request)
      return page([{ ...order, item_count: 1 }])
    },
    '/admin/orders/counts/': { ...dashboard.orders.by_status },
    '/admin/orders/7/': order,
    '/admin/orders/7/status/': (request: MockRequest) => {
      calls.push(request)
      return {
        ...order,
        status: 'confirmed',
        allowed_statuses: ['out_for_delivery', 'cancelled'],
        confirmed_at: '2026-11-22T18:05:00Z',
      }
    },
    '/admin/categories/': page([
      { id: 1, name_fr: 'Burgers', name_ar: '', name_en: '', slug: 'burgers' },
    ]),
    '/admin/addons/': page([
      {
        id: 5,
        name_fr: 'Fromage',
        name_ar: '',
        name_en: '',
        price: '8.00',
        is_active: true,
        display_order: 0,
      },
    ]),
    '/admin/products/': (request: MockRequest) => {
      calls.push(request)
      return request.method === 'POST' ? { id: 42, ...(request.body as object) } : page([])
    },
    ...extra,
  })
  return calls
}

// The dashboard is a lazy chunk: compile it once up front so tests time UI, not bundling.
beforeAll(async () => {
  await import('./AdminApp')
})

describe('admin access', () => {
  it('sends anonymous visitors to the login page, then back after logging in', async () => {
    const user = userEvent.setup()
    mockAdmin(null)
    const { router } = renderRoutes(routes, '/admin/orders')

    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('E-mail'), 'owner@example.com')
    await user.type(screen.getByLabelText('Mot de passe'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText('E-mail ou mot de passe incorrect.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Mot de passe'))
    await user.type(screen.getByLabelText('Mot de passe'), 'right-password')
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/orders'))
    expect(await screen.findByRole('heading', { name: 'Commandes' })).toBeInTheDocument()
  })

  it('logs out', async () => {
    const user = userEvent.setup()
    mockAdmin(owner)
    const { router } = renderRoutes(routes, '/admin/dashboard')

    await user.click(await screen.findByRole('button', { name: 'Se déconnecter' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/login'))
  })
})

describe('dashboard', () => {
  it('shows the key figures and an accessible chart', async () => {
    mockAdmin(owner)
    renderRoutes(routes, '/admin/dashboard')

    // Today: the headline figure, then what needs attention
    const today = await screen.findByRole('region', { name: 'Aujourd’hui' })
    expect(within(today).getByText('620 MAD')).toBeInTheDocument()
    expect(within(today).getByText('155 MAD')).toBeInTheDocument() // average order
    expect(within(today).getByRole('link', { name: 'Voir les commandes' })).toHaveAttribute(
      'href',
      '/admin/orders?status=pending',
    )
    // The period: totals, average order, sales chart, delivery vs pickup, best sellers
    const period = screen.getByRole('region', { name: 'Sur la période' })
    expect(within(period).getByText('Commandes initiées')).toBeInTheDocument()
    expect(within(period).getByText('12')).toBeInTheDocument()
    // fr-MA groups thousands with a dot (1.450); accept any separator.
    expect(within(period).getAllByText(/^1\D?450\sMAD$/).length).toBeGreaterThan(0)
    expect(within(period).getByText('181,25 MAD')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Nombre de commandes par jour/ })).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /75 % en livraison, 25 % à emporter/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tacos Poulet' })).toHaveAttribute(
      'href',
      '/admin/products/3',
    )
  })

  it('switches the chart to sales and asks for a custom period', async () => {
    const user = userEvent.setup()
    const calls = mockAdmin(owner)
    renderRoutes(routes, '/admin/dashboard')

    await user.click(await screen.findByRole('button', { name: 'Chiffre d’affaires' }))
    expect(
      screen.getByRole('img', { name: /Chiffre d’affaires confirmé par jour/ }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Dates' }))
    await user.type(screen.getByLabelText('Du'), '2026-11-01')
    await user.type(screen.getByLabelText('Au'), '2026-11-15')
    await user.click(screen.getByRole('button', { name: 'Afficher' }))

    await waitFor(() =>
      expect(calls.some((call) => call.url.search === '?start=2026-11-01&end=2026-11-15')).toBe(
        true,
      ),
    )
  })
})

describe('orders', () => {
  const listCalls = (calls: MockRequest[]) =>
    calls.filter((call) => call.url.pathname === '/api/admin/orders/')

  it('opens on the orders to confirm, with everything to check on the ticket', async () => {
    const calls = mockAdmin(owner)
    const { container } = renderRoutes(routes, '/admin/orders')

    const ticket = await screen.findByRole('article', { name: 'RF-2026-0007' })
    expect(within(ticket).getByText('Tacos Poulet')).toBeInTheDocument()
    expect(within(ticket).getByText('2×')).toBeInTheDocument()
    expect(within(ticket).getByText('Sans oignon')).toBeInTheDocument()
    expect(within(ticket).getByText('Sonner deux fois')).toBeInTheDocument()
    expect(within(ticket).getByText('5 rue Test, Casablanca')).toBeInTheDocument()
    expect(within(ticket).getByText('135 MAD')).toBeInTheDocument()
    expect(within(ticket).getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
      'href',
      'https://wa.me/212612345678',
    )
    expect(within(ticket).getByRole('link', { name: 'Appeler' })).toHaveAttribute(
      'href',
      'tel:+212612345678',
    )
    // Whoever has waited longest comes first.
    const query = listCalls(calls)[0]?.url.searchParams
    expect(query?.getAll('status')).toEqual(['pending'])
    expect(query?.get('ordering')).toBe('created_at')
    // The tabs say how much work is left.
    expect(await screen.findByRole('button', { name: 'À confirmer 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'En cours 4' })).toBeInTheDocument()

    // Contrast cannot be computed in jsdom (see a11y.test.tsx).
    const { violations } = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
    })
    expect(violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([])
  })

  it('confirms from the ticket, which stays stamped until the list refreshes', async () => {
    const user = userEvent.setup()
    let handled = false
    const calls = mockAdmin(owner, {
      '/admin/orders/': () => page(handled ? [] : [{ ...order, item_count: 1 }]),
    })
    renderRoutes(routes, '/admin/orders')

    const ticket = await screen.findByRole('article', { name: 'RF-2026-0007' })
    await user.dblClick(within(ticket).getByRole('button', { name: 'Confirmer' }))
    handled = true

    // On the coloured band and on the stamp.
    expect(await within(ticket).findAllByText('Confirmée')).toHaveLength(2)
    // No button is left under the pointer for a second click.
    expect(within(ticket).queryByRole('button')).not.toBeInTheDocument()
    expect(calls.filter((call) => call.method === 'PATCH')).toEqual([
      expect.objectContaining({ body: { status: 'confirmed' } }),
    ])
    expect(await screen.findByText('Rien à confirmer', {}, { timeout: 4000 })).toBeInTheDocument()
  })

  it('picks one stage with its coloured chip, and a second press shows them all', async () => {
    const user = userEvent.setup()
    const calls = mockAdmin(owner)
    renderRoutes(routes, '/admin/orders')
    const asked = () => listCalls(calls).at(-1)?.url.searchParams.getAll('status')

    await user.click(await screen.findByRole('button', { name: /^En cours/ }))
    const stages = screen.getByRole('group', { name: 'Étapes en cours' })
    const chip = await within(stages).findByRole('button', { name: 'En préparation 1' })
    await user.click(chip)

    await waitFor(() => expect(asked()).toEqual(['preparing']))
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /^En cours/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await user.click(chip)
    await waitFor(() =>
      expect(asked()).toEqual(['confirmed', 'preparing', 'ready', 'out_for_delivery']),
    )
  })

  it('says so when someone else already handled the order', async () => {
    const user = userEvent.setup()
    mockAdmin(owner, {
      '/admin/orders/7/status/': () => apiError(409, 'invalid_status_transition'),
    })
    renderRoutes(routes, '/admin/orders')

    await user.click(await screen.findByRole('button', { name: 'Confirmer' }))

    expect(
      await screen.findByText('Cette commande a déjà changé. La liste est à jour.'),
    ).toBeInTheDocument()
  })

  it('searches every stage, and a tab clears the search', async () => {
    const user = userEvent.setup()
    const calls = mockAdmin(owner)
    renderRoutes(routes, '/admin/orders')
    await screen.findByRole('article', { name: 'RF-2026-0007' })

    await user.type(screen.getByRole('searchbox'), 'Sara')

    await waitFor(() =>
      expect(listCalls(calls).at(-1)?.url.searchParams.get('search')).toBe('Sara'),
    )
    expect(listCalls(calls).at(-1)?.url.searchParams.getAll('status')).toEqual([])

    await user.click(screen.getByRole('button', { name: 'Annulées' }))

    expect(screen.getByRole('searchbox')).toHaveValue('')
    await waitFor(() =>
      expect(listCalls(calls).at(-1)?.url.searchParams.getAll('status')).toEqual(['cancelled']),
    )
  })

  it('shows closed orders as a history by day, and comes back to it', async () => {
    const user = userEvent.setup()
    const { router } = (() => {
      mockAdmin(owner, {
        '/admin/orders/': page([
          { ...order, status: 'completed', allowed_statuses: [], item_count: 1 },
        ]),
      })
      return renderRoutes(routes, '/admin/orders?status=completed')
    })()

    const day = await screen.findByRole('region', { name: 'Dimanche 22 novembre' })
    expect(within(day).queryByRole('button')).not.toBeInTheDocument()
    await user.click(within(day).getByRole('link', { name: /2× Tacos Poulet/ }))
    await user.click(await screen.findByRole('link', { name: 'Retour' }))

    expect(router.state.location.search).toBe('?status=completed')
  })

  it('opens an order and confirms it from its page', async () => {
    const user = userEvent.setup()
    const calls = mockAdmin(owner)
    renderRoutes(routes, '/admin/orders')

    await user.click(await screen.findByRole('link', { name: 'RF-2026-0007' }))

    expect(
      await screen.findByRole('link', { name: /Répondre au client sur WhatsApp/ }),
    ).toHaveAttribute('href', 'https://wa.me/212612345678')

    await user.click(screen.getByRole('button', { name: 'Confirmer' }))

    expect(await screen.findByText('Confirmée, mais aucun livreur disponible.')).toBeInTheDocument()
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ status: 'confirmed' })
    // The courier does the rest; the restaurant only steps in when they cannot.
    expect(screen.getByText(/Le livreur le fait depuis son application/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Marquer en route' })).toBeInTheDocument()
  })

  it('gives a confirmed delivery to a courier straight from the ticket', async () => {
    const user = userEvent.setup()
    const confirmed = {
      ...order,
      status: 'confirmed',
      allowed_statuses: ['out_for_delivery', 'cancelled'],
    }
    const given = { ...confirmed, courier: 2, courier_name: 'Youssef' }
    const courier = {
      email: 'x@example.com',
      last_name: '',
      zones: [1],
      is_active: true,
      is_on_duty: true,
      active_orders: 1,
    }
    let assigned: unknown
    mockAdmin(owner, {
      '/admin/orders/': () => page([{ ...(assigned ? given : confirmed), item_count: 1 }]),
      '/admin/couriers/': [
        { ...courier, id: 1, first_name: 'Karim', is_on_duty: false, active_orders: 0 },
        { ...courier, id: 2, first_name: 'Youssef' },
      ],
      '/admin/orders/7/courier/': (request: MockRequest) => {
        assigned = request.body
        return given
      },
    })
    renderRoutes(routes, '/admin/orders?status=confirmed')

    const ticket = await screen.findByRole('article', { name: 'RF-2026-0007' })
    await user.click(within(ticket).getByRole('button', { name: 'Choisir un livreur' }))
    const sheet = screen.getByRole('dialog', { name: 'Choisir un livreur' })
    // On duty first.
    const couriers = await within(sheet).findAllByRole('listitem')
    expect(couriers[0]).toHaveTextContent('YoussefEn service, dessert ce quartier, 1 livraison')
    await user.click(within(sheet).getByRole('button', { name: /^Youssef/ }))

    expect(await screen.findByText('En attente du livreur')).toBeInTheDocument()
    expect(assigned).toEqual({ courier: 2 })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Marquer en route' })).not.toBeInTheDocument()
  })

  it('closes the orders the courier has delivered', async () => {
    const user = userEvent.setup()
    const calls = mockAdmin(owner, {
      '/admin/orders/': page([
        {
          ...order,
          status: 'delivered',
          allowed_statuses: ['completed', 'cancelled'],
          courier: 2,
          courier_name: 'Youssef',
          item_count: 1,
        },
      ]),
    })
    renderRoutes(routes, '/admin/orders')

    await user.click(await screen.findByRole('button', { name: 'À terminer 2' }))
    await user.click(await screen.findByRole('button', { name: 'Terminer' }))

    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ status: 'completed' })
  })

  it('tells the whole history of an order, with the reason of a cancellation', async () => {
    const step = { courier_name: '', actor_name: 'Youssef', actor_role: 'courier' }
    mockAdmin(owner, {
      '/admin/orders/7/': {
        ...order,
        status: 'cancelled',
        allowed_statuses: [],
        cancellation_reason: 'customer_absent',
        events: [
          ...order.events,
          {
            id: 2,
            kind: 'courier',
            status: '',
            courier_name: 'Youssef',
            actor_name: '',
            actor_role: 'system',
            created_at: '2026-11-22T18:05:00Z',
          },
          {
            ...step,
            id: 3,
            kind: 'status',
            status: 'cancelled',
            created_at: '2026-11-22T18:40:00Z',
          },
        ],
      },
    })
    renderRoutes(routes, '/admin/orders/7')

    const title = await screen.findByRole('heading', { name: 'Historique' })
    const section = title.closest('section') as HTMLElement
    const steps = within(section).getAllByRole('listitem')
    expect(steps.map((item) => item.textContent)).toEqual([
      expect.stringMatching(/^Commande reçue.*Client, Sara$/),
      expect.stringMatching(/^Affectée à Youssef.*Automatique$/),
      expect.stringMatching(/^Annulée.*Livreur, YoussefClient absent$/),
    ])
  })

  it('prints a kitchen ticket with the dishes to prepare', async () => {
    const user = userEvent.setup()
    mockAdmin(owner)
    const print = vi.fn()
    vi.stubGlobal('print', print)
    const { container } = renderRoutes(routes, '/admin/orders/7')

    await user.click(await screen.findByRole('button', { name: 'Imprimer le ticket cuisine' }))

    expect(print).toHaveBeenCalledOnce()
    // The ticket is print-only (hidden from assistive technology on screen).
    const ticket = container.querySelector('article[aria-hidden]') as HTMLElement
    expect(within(ticket).getByText('RF-2026-0007')).toBeInTheDocument()
    expect(within(ticket).getByText('LIVRAISON')).toBeInTheDocument()
    expect(within(ticket).getByText('2× Tacos Poulet')).toBeInTheDocument()
    expect(within(ticket).getByText('L')).toBeInTheDocument()
  })

  it('asks before cancelling', async () => {
    const user = userEvent.setup()
    const calls = mockAdmin(owner)
    vi.stubGlobal(
      'confirm',
      vi.fn(() => false),
    )
    renderRoutes(routes, '/admin/orders/7')

    await user.click(await screen.findByRole('button', { name: 'Annuler la commande' }))

    expect(window.confirm).toHaveBeenCalledWith('Annuler la commande RF-2026-0007 ?')
    expect(calls).toHaveLength(0)
  })
})

describe('products', () => {
  it('creates a product with translations, prices and add-ons', async () => {
    const user = userEvent.setup()
    const calls = mockAdmin(owner, { '/admin/products/42/': { id: 42, name_fr: 'Burger' } })
    renderRoutes(routes, '/admin/products/new')

    await screen.findByRole('option', { name: 'Burgers' })
    await user.selectOptions(screen.getByRole('combobox', { name: 'Catégorie' }), '1')
    await user.type(screen.getByLabelText('Nom (Français)'), 'Burger végétarien')
    await user.type(screen.getByLabelText('Nom (Arabe)'), 'برغر نباتي')
    await user.type(screen.getByLabelText('Prix', { selector: 'input[required]' }), '48')
    await user.click(screen.getByRole('checkbox', { name: 'Fromage' }))
    await user.click(screen.getByRole('button', { name: 'Créer' }))

    await waitFor(() => expect(calls.some((call) => call.method === 'POST')).toBe(true))
    expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
      category: 1,
      name_fr: 'Burger végétarien',
      name_ar: 'برغر نباتي',
      price: '48',
      sale_price: null,
      addons: [5],
      is_active: true,
    })
  })
})

describe('offers', () => {
  it('creates an offer with its rules: dishes to pick in each group', async () => {
    const user = userEvent.setup()
    const offerCalls: MockRequest[] = []
    mockAdmin(owner, {
      '/admin/products/': page([
        { id: 10, category: 1, name_fr: 'Double Cheese', is_active: true },
        { id: 11, category: 1, name_fr: 'Chicken Crispy', is_active: true },
      ]),
      '/admin/offers/': (request: MockRequest) => {
        offerCalls.push(request)
        return request.method === 'POST' ? { id: 3, ...(request.body as object) } : []
      },
      '/admin/offers/3/': { id: 3, name_fr: 'Offre Famille', groups: [], updated_at: 'x' },
    })
    renderRoutes(routes, '/admin/offers/new')

    await screen.findByRole('checkbox', { name: 'Double Cheese' })
    await user.type(screen.getByLabelText('Nom (Français)'), 'Offre Famille')
    await user.type(screen.getByLabelText(/Prix de l’offre/), '500')
    await user.type(screen.getByLabelText('Nom du groupe (Français)'), 'Plats')
    const quantity = screen.getByLabelText(/Nombre de plats à choisir/)
    await user.clear(quantity)
    await user.type(quantity, '3')

    // A group without dishes is refused before anything is sent
    await user.click(screen.getByRole('button', { name: 'Créer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('au moins un plat coché')
    expect(offerCalls.filter((call) => call.method === 'POST')).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Tout cocher : Burgers' }))
    await user.click(screen.getByRole('button', { name: 'Créer' }))

    await waitFor(() =>
      expect(offerCalls.find((call) => call.method === 'POST')?.body).toMatchObject({
        name_fr: 'Offre Famille',
        price: '500',
        starts_on: null,
        ends_on: null,
        is_active: true,
        groups: [{ name_fr: 'Plats', quantity: 3, products: [10, 11], display_order: 0 }],
      }),
    )
  })

  it('lists offers with their rules and period', async () => {
    mockAdmin(manager, {
      '/admin/offers/': [
        {
          id: 3,
          name_fr: 'Offre Famille',
          price: '500.00',
          image: null,
          is_active: true,
          starts_on: null,
          ends_on: '2026-12-31',
          groups: [
            { name_fr: 'Plats', quantity: 3, products: [10] },
            { name_fr: 'Desserts', quantity: 3, products: [12] },
          ],
        },
      ],
    })
    renderRoutes(routes, '/admin/offers')

    expect(await screen.findByRole('link', { name: /Offre Famille/ })).toHaveAttribute(
      'href',
      '/admin/offers/3',
    )
    expect(screen.getByText('3 × Plats · 3 × Desserts')).toBeInTheDocument()
    expect(screen.getByText('Jusqu’au 2026-12-31')).toBeInTheDocument()
  })
})

const settings: AdminSettings = {
  name: 'RestoFlow',
  logo: null,
  description_fr: '',
  description_ar: '',
  description_en: '',
  address: '',
  city: 'Casablanca',
  phone: '',
  whatsapp_number: '212600000000',
  email: '',
  currency: 'MAD',
  facebook_url: '',
  instagram_url: '',
  tiktok_url: '',
  google_maps_url: '',
  is_accepting_orders: true,
  delivery_enabled: true,
  pickup_enabled: true,
  auto_assign_couriers: false,
  minimum_order_amount: '0.00',
  free_delivery_threshold: null,
  delivery_time_minutes: null,
  tagline_fr: '',
  tagline_ar: '',
  tagline_en: '',
  primary_color: '#2340D8',
  secondary_color: '#FFC21A',
  accent_color: '#E0362C',
  favicon: null,
  announcement_fr: '',
  announcement_ar: '',
  announcement_en: '',
  hero_title_fr: '',
  hero_title_ar: '',
  hero_title_en: '',
  hero_subtitle_fr: '',
  hero_subtitle_ar: '',
  hero_subtitle_en: '',
  hero_image: null,
  hero_image_mobile: null,
  meta_description_fr: '',
  meta_description_ar: '',
  meta_description_en: '',
  share_image: 'https://example.com/media/restaurant/share.jpg',
}

describe('settings', () => {
  it('is reserved to the owner', async () => {
    mockAdmin(manager)
    renderRoutes(routes, '/admin/settings')

    expect(
      await screen.findByText('Seul le propriétaire peut modifier ces réglages.'),
    ).toBeInTheDocument()
  })

  it('saves the colours, the home page text and clears an image', async () => {
    const user = userEvent.setup()
    const calls: MockRequest[] = []
    mockAdmin(owner, {
      '/admin/settings/': (request: MockRequest) => {
        calls.push(request)
        return settings
      },
      '/admin/settings/hours/': [],
    })
    renderRoutes(routes, '/admin/settings')

    const primary = await screen.findByRole('textbox', {
      name: 'Couleur principale : code #RRGGBB',
    })
    await user.clear(primary)
    await user.type(primary, '#B5121B')
    await user.type(screen.getByLabelText('Grand titre (Français)'), 'Le smash du quartier')
    // The only image already uploaded is the sharing image.
    await user.click(screen.getByRole('button', { name: 'Retirer l’image' }))
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() => expect(calls.filter((call) => call.method === 'PATCH')).toHaveLength(2))
    const [update, clear] = calls.filter((call) => call.method === 'PATCH') as [
      MockRequest,
      MockRequest,
    ]
    expect(update.body).toMatchObject({
      primary_color: '#B5121B',
      hero_title_fr: 'Le smash du quartier',
    })
    expect(update.body).not.toHaveProperty('share_image')
    expect(clear.body).toEqual({ share_image: null })
  })
})

describe('coupons', () => {
  it('lists the codes with their state and creates one', async () => {
    const user = userEvent.setup()
    const calls: MockRequest[] = []
    mockAdmin(owner, {
      '/admin/coupons/': (request: MockRequest) => {
        calls.push(request)
        if (request.method === 'POST') return { id: 2, times_used: 0, ...(request.body as object) }
        return [
          {
            id: 1,
            code: 'BIENVENUE',
            description: '',
            discount_type: 'percent',
            value: '10.00',
            minimum_order_amount: '0.00',
            starts_at: null,
            expires_at: null,
            usage_limit: 50,
            times_used: 50,
            is_active: true,
          },
        ]
      },
    })
    renderRoutes(routes, '/admin/coupons')

    const row = (await screen.findByText('BIENVENUE')).closest('tr') as HTMLElement
    expect(within(row).getByText('10 %')).toBeInTheDocument()
    expect(within(row).getByText('50 / 50')).toBeInTheDocument()
    expect(within(row).getByText('Épuisé')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Nouveau code' }))
    await user.type(screen.getByLabelText('Code'), 'resto20')
    await user.selectOptions(screen.getByLabelText('Type de réduction'), 'fixed')
    await user.type(screen.getByLabelText('Montant (MAD)'), '20')
    await user.clear(screen.getByLabelText('Commande minimum'))
    await user.type(screen.getByLabelText('Commande minimum'), '150')
    await user.type(screen.getByLabelText(/Valable jusqu’au/), '2026-12-31')
    await user.click(screen.getByRole('button', { name: 'Créer' }))

    await waitFor(() => expect(calls.some((call) => call.method === 'POST')).toBe(true))
    expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
      code: 'RESTO20',
      description: '',
      discount_type: 'fixed',
      value: '20',
      minimum_order_amount: '150',
      starts_at: null,
      expires_at: '2026-12-31T23:59:59',
      usage_limit: null,
      is_active: true,
    })
  })
})

describe('menu QR code', () => {
  it('makes a code for the menu address, in PNG and SVG, and a table card', async () => {
    const user = userEvent.setup()
    mockAdmin(owner)
    renderRoutes(routes, '/admin/qr')

    const menuUrl = `${window.location.origin}/carte`
    const code = await screen.findByRole('img', { name: `QR code vers ${menuUrl}` })
    expect(code.getAttribute('src')).toMatch(/^data:image\/svg\+xml/)
    // The table card speaks the three languages of the site.
    const card = screen.getByRole('article', { name: 'Carte de table à imprimer' })
    expect(within(card).getByText('Scannez pour voir le menu et commander')).toBeInTheDocument()
    expect(within(card).getByText('امسح الرمز لتصفح القائمة والطلب')).toBeInTheDocument()
    expect(within(card).getByText('Scan to see the menu and order')).toBeInTheDocument()

    const clicked: HTMLAnchorElement[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this)
    })
    await user.click(screen.getByRole('button', { name: 'Télécharger en PNG' }))
    expect(clicked[0]?.download).toMatch(/^qr-.+\.png$/)
    expect(clicked[0]?.href).toMatch(/^data:image\/png;base64,/)
    click.mockRestore()

    // A bad address disables the downloads instead of encoding nonsense.
    const address = screen.getByLabelText('Adresse ouverte par le QR code')
    await user.clear(address)
    await user.type(address, 'menu')
    expect(
      screen.getByText('Saisissez une adresse complète qui commence par https://'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Télécharger en PNG' })).toBeDisabled()
  })
})

describe('menu import', () => {
  const report = (overrides: Partial<ImportReport> = {}): ImportReport => ({
    committed: false,
    update_existing: false,
    columns: ['category', 'name_fr', 'price'],
    ignored_columns: [],
    summary: { total: 2, create: 1, update: 0, skip: 1, error: 0, new_categories: ['Tacos'] },
    rows: [
      {
        line: 2,
        action: 'skip',
        category: 'Burgers',
        name_fr: 'Burger classique',
        price: '55.00',
        sale_price: null,
        new_category: false,
        existing_id: 3,
        errors: [],
      },
      {
        line: 3,
        action: 'create',
        category: 'Tacos',
        name_fr: 'Tacos poulet',
        price: '45.00',
        sale_price: null,
        new_category: true,
        existing_id: null,
        errors: [],
      },
    ],
    ...overrides,
  })

  it('previews the file, then imports only after confirmation', async () => {
    const user = userEvent.setup()
    const calls: MockRequest[] = []
    mockAdmin(owner, {
      '/admin/products/import/': (request: MockRequest) => {
        calls.push(request)
        const commit = (request.body as FormData).get('commit') === 'true'
        return report({ committed: commit })
      },
    })
    const { router } = renderRoutes(routes, '/admin/products/import')

    const file = new File(['categorie;nom;prix\n'], 'menu.csv', { type: 'text/csv' })
    await user.upload(await screen.findByLabelText('Fichier .xlsx ou .csv'), file)
    await user.click(screen.getByRole('button', { name: 'Vérifier le fichier' }))

    const preview = await screen.findByRole('region', { name: 'Aperçu de l’import' })
    expect(within(preview).getByText('Catégories qui seront créées : Tacos')).toBeInTheDocument()
    expect(within(preview).getByText('Ignoré')).toBeInTheDocument()
    expect(within(preview).getByText('Nouveau')).toBeInTheDocument()
    expect(calls).toHaveLength(1)
    expect((calls[0]?.body as FormData).get('commit')).toBe('false')
    expect((calls[0]?.body as FormData).get('file')).toBeInstanceOf(File)

    await user.click(within(preview).getByRole('button', { name: 'Importer' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/products'))
    expect((calls[1]?.body as FormData).get('commit')).toBe('true')
    expect((calls[1]?.body as FormData).get('update_existing')).toBe('false')
  })

  it('blocks the import while rows have errors and explains them', async () => {
    const user = userEvent.setup()
    mockAdmin(owner, {
      '/admin/products/import/': report({
        summary: { total: 1, create: 0, update: 0, skip: 0, error: 1, new_categories: [] },
        rows: [
          {
            line: 2,
            action: 'error',
            category: 'Tacos',
            name_fr: 'Tacos poulet',
            price: null,
            sale_price: null,
            new_category: true,
            existing_id: null,
            errors: [{ field: 'price', code: 'invalid_price' }],
          },
        ],
      }),
    })
    renderRoutes(routes, '/admin/products/import')

    const file = new File(['x'], 'menu.csv', { type: 'text/csv' })
    await user.upload(await screen.findByLabelText('Fichier .xlsx ou .csv'), file)
    await user.click(screen.getByRole('button', { name: 'Vérifier le fichier' }))

    expect(await screen.findByText('Prix : montant invalide (ex. 45 ou 45,50)')).toBeInTheDocument()
    expect(
      screen.getByText('1 ligne à corriger dans le fichier avant d’importer.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Importer' })).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Télécharger le rapport d’erreurs' }),
    ).toBeInTheDocument()
  })

  it('names the missing columns of an unusable file', async () => {
    const user = userEvent.setup()
    mockAdmin(owner, {
      '/admin/products/import/': () =>
        apiError(400, 'import_missing_columns', { columns: ['category', 'price'] }),
    })
    renderRoutes(routes, '/admin/products/import')

    await user.upload(
      await screen.findByLabelText('Fichier .xlsx ou .csv'),
      new File(['x'], 'menu.csv', { type: 'text/csv' }),
    )
    await user.click(screen.getByRole('button', { name: 'Vérifier le fichier' }))

    expect(
      await screen.findByText('Colonnes obligatoires manquantes : Catégorie, Prix.'),
    ).toBeInTheDocument()
  })
})
