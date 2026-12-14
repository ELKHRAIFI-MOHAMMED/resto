/**
 * Screen recordings of the running demo, for marketing videos.
 *
 *   node scripts/record.mjs <output dir> [--base http://127.0.0.1:5181] [--only customer,admin]
 *
 * customer: phone-sized walk through the storefront (menu, dish, cart, promo
 * code, order). admin: desktop walk through the dashboard, an order and the
 * settings. Playwright writes WebM; with FFMPEG set to an ffmpeg executable,
 * MP4 copies are made too. Staff screens need QA_OWNER_EMAIL / QA_OWNER_PASSWORD.
 * Run it against a demo site only: the customer flow places a (simulated) order.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'

import { chromium } from 'playwright'

const args = process.argv.slice(2)
const outDir = args.find((arg) => !arg.startsWith('--')) ?? 'recordings'
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`)
  return index === -1 ? fallback : args[index + 1]
}
const BASE = option('base', 'http://127.0.0.1:5181').replace(/\/$/, '')
const ONLY = option('only', '').split(',').filter(Boolean)

const pause = (page, ms = 900) => page.waitForTimeout(ms)

/** Scrolls smoothly so the viewer can follow. */
async function glide(page, distance, steps = 12) {
  for (let step = 0; step < steps; step += 1) {
    await page.mouse.wheel(0, distance / steps)
    await page.waitForTimeout(60)
  }
}

async function customer(page) {
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
  await pause(page, 1600)
  await glide(page, 700)
  await pause(page)
  await page.getByRole('link', { name: 'Commander' }).first().click()
  await page.waitForLoadState('networkidle')
  await pause(page)
  await glide(page, 500)
  await pause(page)
  // A dish with options: open it, pick the large size, add it.
  await page.goto(`${BASE}/menu/tacos-poulet-fromager`, { waitUntil: 'networkidle' })
  await pause(page, 1200)
  // The radio is visually hidden: tap its label, like a customer would.
  const large = page.locator('label', { has: page.getByRole('radio', { name: /^L\b/ }) })
  if (await large.count()) await large.first().click()
  await pause(page, 700)
  await page.getByRole('button', { name: /Ajouter au panier/ }).click()
  await page.waitForFunction(() => (localStorage.getItem('restoflow.cart') ?? '').includes('lines'))
  await pause(page, 1200)
  await page.goto(`${BASE}/cart`, { waitUntil: 'networkidle' })
  await pause(page, 1400)
  await page.getByRole('link', { name: 'Passer la commande' }).click({ timeout: 15_000 })
  await page.waitForLoadState('networkidle')
  await page.getByLabel('Nom complet').pressSequentially('Salma (démo)', { delay: 60 })
  await page.getByLabel('Téléphone').pressSequentially('0600000001', { delay: 60 })
  await page.getByText('À emporter', { exact: true }).click()
  await pause(page, 600)
  await page.getByRole('button', { name: 'Vous avez un code promo ?' }).click()
  await page.getByLabel('Code promo').pressSequentially('BIENVENUE', { delay: 80 })
  await page.getByRole('button', { name: 'Appliquer' }).click()
  await page.getByRole('status').filter({ hasText: 'appliqué' }).waitFor()
  await page.getByRole('region', { name: 'Votre commande' }).scrollIntoViewIfNeeded()
  await pause(page, 2000)
  await page.getByRole('button', { name: /Valider/ }).click()
  await page.waitForURL(/\/order\//)
  await pause(page, 1800)
  await glide(page, 900, 20)
  await pause(page, 2000)
}

async function admin(page) {
  await page.goto(`${BASE}/admin/dashboard`, { waitUntil: 'networkidle' })
  await pause(page, 2000)
  await glide(page, 600)
  await pause(page)
  await page.getByRole('button', { name: 'Chiffre d’affaires' }).click()
  await pause(page, 1500)
  await glide(page, 500)
  await pause(page, 1500)
  await page.getByRole('link', { name: 'Commandes' }).first().click()
  await page.waitForLoadState('networkidle')
  await pause(page, 1500)
  // Open the first order waiting for confirmation and confirm it.
  await page.getByRole('link', { name: /RF-/ }).first().click()
  await page.waitForLoadState('networkidle')
  await pause(page, 1600)
  const confirm = page.getByRole('button', { name: /Confirmer/ }).first()
  if (await confirm.isVisible()) {
    await confirm.click()
    await pause(page, 1600)
  }
  await page.getByRole('link', { name: 'Codes promo' }).click()
  await page.waitForLoadState('networkidle')
  await pause(page, 1600)
  await page.getByRole('link', { name: 'QR code menu' }).click()
  await page.waitForLoadState('networkidle')
  await pause(page, 1800)
  await page.getByRole('link', { name: 'Réglages' }).click()
  await page.waitForLoadState('networkidle')
  await pause(page, 1200)
  await glide(page, 900, 18)
  await pause(page, 1500)
}

const FLOWS = {
  customer: {
    run: customer,
    context: {
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    },
  },
  admin: { run: admin, context: { viewport: { width: 1440, height: 900 } }, staff: true },
}

async function login(page) {
  await page.goto(`${BASE}/`)
  await page.evaluate(
    async ({ email, password }) => {
      await fetch('/api/auth/csrf/', { credentials: 'include' })
      const token = document.cookie.match(/csrftoken=([^;]+)/)?.[1] ?? ''
      await fetch('/api/auth/login/', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': token },
        body: JSON.stringify({ email, password }),
      })
    },
    { email: process.env.QA_OWNER_EMAIL, password: process.env.QA_OWNER_PASSWORD },
  )
}

async function main() {
  mkdirSync(outDir, { recursive: true })
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    for (const [name, flow] of Object.entries(FLOWS)) {
      if (ONLY.length && !ONLY.includes(name)) continue
      const size = flow.context.viewport
      const context = await browser.newContext({
        ...flow.context,
        locale: 'fr-MA',
        recordVideo: { dir: outDir, size },
      })
      await context.addInitScript(() => localStorage.setItem('restoflow.language', 'fr'))
      // A first, discarded page signs in and loads the site once, so the
      // recorded page opens on the cached brand and fonts, not a blank load.
      const warmup = await context.newPage()
      if (flow.staff) await login(warmup)
      await warmup.goto(`${BASE}/`, { waitUntil: 'networkidle' })
      const warmupVideo = warmup.video()
      await warmup.close()
      const page = await context.newPage()
      await flow.run(page)
      const video = page.video()
      await context.close()
      const webm = join(outDir, `${name}.webm`)
      renameSync(await video.path(), webm)
      rmSync(await warmupVideo.path(), { force: true })
      if (process.env.FFMPEG) {
        execFileSync(process.env.FFMPEG, [
          '-y', '-loglevel', 'error', '-i', webm,
          '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-crf', '23',
          join(outDir, `${name}.mp4`),
        ]) // prettier-ignore
      }
      console.log(`${name}: ${webm}`)
    }
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
