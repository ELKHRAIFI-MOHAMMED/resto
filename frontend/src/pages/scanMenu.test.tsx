import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'

import { routes } from '@/router'
import { useCartStore } from '@/store/cart'
import {
  burger,
  burgerDetail,
  categories,
  familyOffer,
  hours,
  page,
  products,
  restaurant,
} from '@/test/fixtures'
import { mockApi, renderRoutesReady } from '@/test/utils'

function mockMenu(overrides: Partial<typeof restaurant> = {}) {
  return mockApi({
    '/restaurant/': { ...restaurant, ...overrides },
    '/restaurant/hours/': hours,
    '/categories/': categories,
    '/products/': page(products),
    [`/products/${burger.slug}/`]: burgerDetail,
    '/offers/': [familyOffer],
  })
}

beforeAll(async () => {
  await import('@/pages/ScanMenuPage')
})

describe('scan menu (/carte)', () => {
  it('opens on the restaurant, its sections and its dishes, without the site header', async () => {
    mockMenu()
    await renderRoutesReady(routes, '/carte')

    expect(await screen.findByRole('heading', { level: 1, name: 'Test Resto' })).toBeInTheDocument()
    const burgers = await screen.findByRole('region', { name: 'Burgers' })
    expect(within(burgers).getByText('65 MAD')).toBeInTheDocument()
    expect(within(burgers).getByText('Indisponible')).toBeInTheDocument()

    const tabs = screen.getByRole('navigation', { name: 'Rubriques de la carte' })
    expect(within(tabs).getByRole('link', { name: 'Boissons' })).toHaveAttribute(
      'href',
      '#boissons',
    )
    expect(screen.queryByRole('navigation', { name: 'Navigation principale' })).toBeNull()
  })

  it('offers the three languages by name', async () => {
    const user = userEvent.setup()
    mockMenu()
    await renderRoutesReady(routes, '/carte')

    await user.click(screen.getByRole('button', { name: 'العربية' }))

    expect(document.documentElement.dir).toBe('rtl')
  })

  it('adds a simple dish in one tap and shows the cart bar', async () => {
    const user = userEvent.setup()
    mockMenu()
    await renderRoutesReady(routes, '/carte')

    await user.click(
      await screen.findByRole('button', { name: 'Ajouter Thé à la menthe au panier' }),
    )

    expect(useCartStore.getState().lines).toMatchObject([{ quantity: 1, unitPriceCents: 1500 }])
    const links = await screen.findAllByRole('link', { name: /Voir le panier/ })
    expect(links.some((link) => link.textContent?.includes('1 article'))).toBe(true)
  })

  it('opens a dish over the menu, adds it with its options and goes back to the menu', async () => {
    const user = userEvent.setup()
    mockMenu()
    const { router } = await renderRoutesReady(routes, '/carte')

    await user.click(await screen.findByRole('link', { name: 'Double Cheese' }))
    expect(router.state.location.search).toBe('?plat=double-cheese')
    const sheet = await screen.findByRole('dialog', { name: 'Double Cheese' })
    await user.click(within(sheet).getByRole('radio', { name: /XL/ }))
    await user.click(within(sheet).getByRole('button', { name: /Ajouter au panier/ }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location).toMatchObject({ pathname: '/carte', search: '' })
    expect(useCartStore.getState().lines).toMatchObject([{ variantName: 'XL', quantity: 1 }])
  })

  it('closes a dish opened from a shared link', async () => {
    const user = userEvent.setup()
    mockMenu()
    const { router } = await renderRoutesReady(routes, '/carte?plat=double-cheese')

    const sheet = await screen.findByRole('dialog', { name: 'Double Cheese' })
    await user.click(within(sheet).getByRole('button', { name: 'Fermer' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location).toMatchObject({ pathname: '/carte', search: '' })
  })

  it('is read-only when the restaurant takes no orders', async () => {
    mockMenu({ is_accepting_orders: false })
    await renderRoutesReady(routes, '/carte')

    await screen.findByRole('region', { name: 'Boissons' })
    expect(screen.queryByRole('button', { name: /Ajouter/ })).toBeNull()
    expect(screen.queryByRole('link', { name: /Choisir les options/ })).toBeNull()
  })
})
