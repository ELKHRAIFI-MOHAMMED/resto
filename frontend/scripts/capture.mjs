/**
 * Screenshots of the running app, for visual QA and marketing.
 *
 *   node scripts/capture.mjs <output dir> [--base http://127.0.0.1:5180] [--only name,name]
 *
 * Staff screens need a local account: set QA_OWNER_EMAIL / QA_OWNER_PASSWORD and
 * QA_COURIER_EMAIL / QA_COURIER_PASSWORD. Uses the installed Edge (no download).
 * Prints, for each screen, whether the page overflows horizontally.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

import { chromium } from 'playwright'

const args = process.argv.slice(2)
const outDir = args.find((arg) => !arg.startsWith('--')) ?? 'screenshots'
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`)
  return index === -1 ? fallback : args[index + 1]
}
const BASE = option('base', 'http://127.0.0.1:5180').replace(/\/$/, '')
const ONLY = option('only', '').split(',').filter(Boolean)
const FULL = args.includes('--full')

const VIEWPORTS = {
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  small: { width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  tablet: { width: 768, height: 1024, deviceScaleFactor: 1 },
  laptop: { width: 1280, height: 800, deviceScaleFactor: 1 },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
}

async function api(path) {
  const response = await fetch(`${BASE}/api${path}`)
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return response.json()
}

/** A cart with a few one-tap dishes, built from the live menu. */
async function cartState() {
  const { results } = await api('/products/?page_size=100')
  const simple = results.filter((p) => !p.has_options && p.is_available).slice(0, 3)
  const lines = simple.map((product, index) => ({
    key: `${product.id}|||`,
    productId: product.id,
    slug: product.slug,
    name: product.name,
    image: product.image,
    variantId: null,
    variantName: '',
    addonIds: [],
    addonNames: [],
    unitPriceCents: Math.round(Number(product.effective_price) * 100),
    quantity: index === 0 ? 2 : 1,
    specialInstructions: '',
  }))
  return JSON.stringify({ state: { lines }, version: 1 })
}

async function login(page, email, password) {
  if (!email || !password) return false
  await page.goto(`${BASE}/`)
  return page.evaluate(
    async ({ email, password }) => {
      await fetch('/api/auth/csrf/', { credentials: 'include' })
      const token = document.cookie.match(/csrftoken=([^;]+)/)?.[1] ?? ''
      const response = await fetch('/api/auth/login/', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': token },
        body: JSON.stringify({ email, password }),
      })
      return response.ok
    },
    { email, password },
  )
}

async function main() {
  mkdirSync(outDir, { recursive: true })
  const products = (await api('/products/?page_size=100')).results
  const offers = await api('/offers/')
  const withOptions = products.find((p) => p.has_options && p.image) ?? products[0]
  const offer = offers[0]
  const cart = await cartState()

  const shots = [
    { name: 'home-desktop', path: '/', viewport: 'desktop' },
    { name: 'home-mobile', path: '/', viewport: 'mobile' },
    { name: 'home-ar-mobile', path: '/?lang=ar', viewport: 'mobile' },
    { name: 'home-tablet', path: '/', viewport: 'tablet' },
    { name: 'home-laptop', path: '/', viewport: 'laptop' },
    { name: 'home-en-desktop', path: '/?lang=en', viewport: 'desktop' },
    { name: 'home-ar-desktop', path: '/?lang=ar', viewport: 'desktop' },
    { name: 'home-small', path: '/', viewport: 'small' },
    { name: 'home-dark-mobile', path: '/', viewport: 'mobile', dark: true },
    { name: 'menu-dark-desktop', path: '/menu', viewport: 'laptop', dark: true },
    {
      name: 'admin-dark-dashboard',
      path: '/admin/dashboard',
      viewport: 'laptop',
      role: 'owner',
      dark: true,
    },
    { name: 'menu-desktop', path: '/menu', viewport: 'desktop' },
    { name: 'menu-mobile', path: '/menu', viewport: 'mobile' },
    { name: 'menu-ar-mobile', path: '/menu?lang=ar', viewport: 'mobile' },
    { name: 'menu-small', path: '/menu', viewport: 'small' },
    { name: 'scan-mobile', path: '/carte', viewport: 'mobile' },
    { name: 'scan-ar-mobile', path: '/carte?lang=ar', viewport: 'mobile' },
    {
      name: 'scan-dish-mobile',
      path: `/carte?plat=${withOptions.slug}`,
      viewport: 'mobile',
    },
    { name: 'menu-tablet', path: '/menu', viewport: 'tablet' },
    { name: 'product-desktop', path: `/menu/${withOptions.slug}`, viewport: 'desktop' },
    { name: 'product-mobile', path: `/menu/${withOptions.slug}`, viewport: 'mobile' },
    offer && { name: 'offer-desktop', path: `/offres/${offer.slug}`, viewport: 'desktop' },
    offer && { name: 'offer-mobile', path: `/offres/${offer.slug}`, viewport: 'mobile' },
    { name: 'cart-mobile', path: '/cart', viewport: 'mobile', cart: true },
    { name: 'cart-desktop', path: '/cart', viewport: 'laptop', cart: true },
    { name: 'checkout-mobile', path: '/checkout', viewport: 'mobile', cart: true },
    { name: 'checkout-desktop', path: '/checkout', viewport: 'laptop', cart: true },
    { name: 'checkout-ar-mobile', path: '/checkout?lang=ar', viewport: 'mobile', cart: true },
    {
      name: 'order-mobile',
      path: '/checkout',
      viewport: 'mobile',
      cart: true,
      // Demo sites simulate WhatsApp: placing the order shows the order page.
      act: async (page) => {
        await page.getByLabel('Nom complet').fill('Salma (démo)')
        await page.getByLabel('Téléphone').fill('06 00 00 00 01')
        await page.getByText('À emporter', { exact: true }).click()
        await page.getByRole('button', { name: /Valider/ }).click()
        await page.waitForURL(/\/order\//)
        await page.waitForLoadState('networkidle')
      },
    },
    {
      name: 'checkout-coupon-mobile',
      path: '/checkout',
      viewport: 'mobile',
      cart: true,
      // Needs an active code named in QA_COUPON (BIENVENUE by default).
      act: async (page) => {
        await page.getByRole('button', { name: 'Vous avez un code promo ?' }).click()
        await page.getByLabel('Code promo').fill(process.env.QA_COUPON ?? 'BIENVENUE')
        await page.getByRole('button', { name: 'Appliquer' }).click()
        await page.getByRole('status').filter({ hasText: 'appliqué' }).waitFor()
        await page.getByRole('region', { name: 'Votre commande' }).scrollIntoViewIfNeeded()
      },
    },
    { name: 'admin-dashboard', path: '/admin/dashboard', viewport: 'desktop', role: 'owner' },
    { name: 'admin-orders', path: '/admin/orders', viewport: 'desktop', role: 'owner' },
    { name: 'admin-orders-mobile', path: '/admin/orders', viewport: 'mobile', role: 'owner' },
    // The order detail shots open order 1 unless ORDER_ID names another.
    {
      name: 'admin-order',
      path: `/admin/orders/${process.env.ORDER_ID ?? '1'}`,
      viewport: 'desktop',
      role: 'owner',
    },
    {
      name: 'admin-order-mobile',
      path: `/admin/orders/${process.env.ORDER_ID ?? '1'}`,
      viewport: 'mobile',
      role: 'owner',
    },
    { name: 'admin-products', path: '/admin/products', viewport: 'desktop', role: 'owner' },
    { name: 'admin-settings', path: '/admin/settings', viewport: 'desktop', role: 'owner' },
    { name: 'admin-coupons', path: '/admin/coupons', viewport: 'desktop', role: 'owner' },
    { name: 'admin-offers', path: '/admin/offers', viewport: 'desktop', role: 'owner' },
    { name: 'admin-categories', path: '/admin/categories', viewport: 'desktop', role: 'owner' },
    { name: 'admin-delivery', path: '/admin/delivery', viewport: 'desktop', role: 'owner' },
    { name: 'admin-couriers', path: '/admin/couriers', viewport: 'desktop', role: 'owner' },
    { name: 'admin-products-mobile', path: '/admin/products', viewport: 'mobile', role: 'owner' },
    { name: 'admin-settings-mobile', path: '/admin/settings', viewport: 'mobile', role: 'owner' },
    {
      name: 'admin-import',
      path: '/admin/products/import',
      viewport: 'desktop',
      role: 'owner',
      // A sample file with a new category, a dish already on the menu and one bad price.
      act: async (page) => {
        const menu = await api('/products/?page_size=1')
        const existing = menu.results[0]
        const rows = [
          'categorie;nom;nom_ar;prix;prix_promo;disponible',
          `${existing.category.name};${existing.name};;${existing.effective_price};;oui`,
          'Tacos;Tacos poulet;طاكوس دجاج;45;;oui',
          'Tacos;Tacos mixte;;52;48;oui',
          'Tacos;Tacos géant;;cinquante;;oui',
        ]
        await page.getByLabel('Fichier .xlsx ou .csv').setInputFiles({
          name: 'menu.csv',
          mimeType: 'text/csv',
          buffer: Buffer.from(`\ufeff${rows.join('\n')}\n`, 'utf8'),
        })
        await page.getByRole('button', { name: 'Vérifier le fichier' }).click()
        await page.getByRole('region', { name: 'Aperçu de l’import' }).waitFor()
      },
    },
    { name: 'admin-qr', path: '/admin/qr', viewport: 'desktop', role: 'owner' },
    { name: 'admin-qr-mobile', path: '/admin/qr', viewport: 'mobile', role: 'owner' },
    { name: 'admin-dashboard-mobile', path: '/admin/dashboard', viewport: 'mobile', role: 'owner' },
    {
      name: 'admin-ar-dashboard',
      path: '/admin/dashboard?lang=ar',
      viewport: 'laptop',
      role: 'owner',
    },
    { name: 'courier-mobile', path: '/livreur', viewport: 'mobile', role: 'courier' },
  ]
    .filter(Boolean)
    .filter((shot) => !ONLY.length || ONLY.includes(shot.name))

  const browser = await chromium.launch({ channel: 'msedge' })
  const report = []
  try {
    for (const shot of shots) {
      const { width, height, ...device } = VIEWPORTS[shot.viewport]
      const context = await browser.newContext({
        viewport: { width, height },
        ...device,
        locale: 'fr-MA',
        reducedMotion: 'reduce',
      })
      // Every screen starts in French unless the URL says otherwise.
      await context.addInitScript(() => {
        if (!new URLSearchParams(location.search).get('lang')) {
          localStorage.setItem('restoflow.language', 'fr')
        }
      })
      if (shot.dark) {
        await context.addInitScript(() => localStorage.setItem('restoflow.theme', 'dark'))
      }
      if (shot.cart) {
        await context.addInitScript((value) => {
          localStorage.setItem('restoflow.cart', value)
        }, cart)
      }
      const page = await context.newPage()
      if (shot.role === 'owner') {
        await login(page, process.env.QA_OWNER_EMAIL, process.env.QA_OWNER_PASSWORD)
      } else if (shot.role === 'courier') {
        await login(page, process.env.QA_COURIER_EMAIL, process.env.QA_COURIER_PASSWORD)
      }
      await page.goto(`${BASE}${shot.path}`, { waitUntil: 'networkidle' })
      // Lazy images load as they scroll into view.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y)
          await new Promise((resolve) => setTimeout(resolve, 60))
        }
        window.scrollTo(0, 0)
      })
      await page.waitForLoadState('networkidle')
      if (shot.act) await shot.act(page)
      await page.waitForTimeout(600)
      const overflow = await page.evaluate(() => {
        const width = document.documentElement.clientWidth
        const wide = [...document.querySelectorAll('body *')]
          .filter((element) => element.getBoundingClientRect().right > width + 1)
          .slice(0, 3)
          .map(
            (element) =>
              `${element.tagName.toLowerCase()}.${String(element.className).slice(0, 50)}`,
          )
        return { scroll: document.documentElement.scrollWidth - width, wide }
      })
      const file = join(outDir, `${shot.name}.png`)
      await page.screenshot({ path: file, fullPage: FULL })
      report.push({ name: shot.name, overflow: overflow.scroll, wide: overflow.wide })
      await context.close()
    }
  } finally {
    await browser.close()
  }
  for (const row of report) {
    const flag = row.overflow > 0 ? `OVERFLOW ${row.overflow}px ${row.wide.join(' | ')}` : 'ok'
    console.log(`${row.name.padEnd(26)} ${flag}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
