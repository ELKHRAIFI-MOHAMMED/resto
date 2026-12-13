/**
 * Builds the logo files of the fictional demo brand "Derb Smash".
 *
 *   node scripts/brand-assets.mjs
 *
 * Writes SVG (font embedded, so it renders the same everywhere) and PNG
 * versions to backend/demo/brand/, where the demo seed picks them up.
 * Derb Smash is invented for the demonstration: it is not a real restaurant.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const OUT = join(ROOT, 'backend', 'demo', 'brand')
const FONT = readFileSync(
  join(
    ROOT,
    'frontend/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2',
  ),
).toString('base64')

// Zellige teal, mustard and harissa red: the demo palette (see the seed).
const TEAL = '#0E6B5C'
const MUSTARD = '#F4B400'
const CREAM = '#FFF8E7'

const style = `<style>
  @font-face { font-family: 'Archivo DS'; src: url(data:font/woff2;base64,${FONT}) format('woff2');
    font-weight: 100 900; font-stretch: 62% 125%; }
  text { font-family: 'Archivo DS', sans-serif; font-weight: 900; font-stretch: 125%; }
</style>`

/**
 * The badge: a smashed patty seen from above (mustard disc with a crisp,
 * irregular edge) on a teal round, with the initials knocked out.
 */
function badge(cx, cy, r) {
  const points = []
  const spikes = 28
  for (let index = 0; index < spikes * 2; index += 1) {
    const angle = (Math.PI * index) / spikes
    // Alternate radii with a little irregularity: the lacy edge of a smash patty.
    const wobble = [1, 0.93, 0.98, 0.9, 1, 0.95][index % 6]
    const radius = r * 0.78 * (index % 2 === 0 ? 1 : 0.9) * wobble
    points.push(
      `${(cx + Math.cos(angle) * radius).toFixed(2)},${(cy + Math.sin(angle) * radius).toFixed(2)}`,
    )
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${TEAL}"/>
  <polygon points="${points.join(' ')}" fill="${MUSTARD}"/>
  <text x="${cx}" y="${cy + r * 0.2}" font-size="${r * 0.62}" text-anchor="middle" fill="${TEAL}" letter-spacing="-${r * 0.02}">DS</text>`
}

const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 446 144" width="446" height="144">
${style}
${badge(72, 72, 64)}
<text x="156" y="70" font-size="58" fill="${TEAL}" letter-spacing="-1">DERB</text>
<text x="156" y="126" font-size="58" fill="${TEAL}" letter-spacing="-1">SMASH</text>
</svg>
`

const logoLight = logo.replaceAll(
  `fill="${TEAL}" letter-spacing="-1"`,
  `fill="${CREAM}" letter-spacing="-1"`,
)

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
${style}
${badge(256, 256, 256)}
</svg>
`

async function main() {
  mkdirSync(OUT, { recursive: true })
  const files = {
    'derb-smash-logo.svg': logo,
    'derb-smash-logo-light.svg': logoLight,
    'derb-smash-icon.svg': icon,
  }
  for (const [name, svg] of Object.entries(files)) writeFileSync(join(OUT, name), svg)

  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    const page = await browser.newPage({ deviceScaleFactor: 2 })
    const render = async (svg, width, height, file) => {
      await page.setViewportSize({ width, height })
      await page.setContent(
        `<html><body style="margin:0;background:transparent">${svg.replace(/width="\d+" height="\d+"/, `width="${width}" height="${height}"`)}</body></html>`,
      )
      await page.evaluate(() => document.fonts.ready)
      await page.locator('svg').screenshot({ path: join(OUT, file), omitBackground: true })
    }
    await render(logo, 446, 144, 'derb-smash-logo.png')
    await render(icon, 256, 256, 'derb-smash-icon.png')
  } finally {
    await browser.close()
  }
  console.log(`Brand files written to ${OUT}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
