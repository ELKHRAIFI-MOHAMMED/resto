# RestoFlow V2: design system

The storefront, the admin and the courier app share one token set
(`frontend/src/index.css`). Components use the semantic names below, never
raw colours, so each client's brand is three colour values in the settings,
not a code change.

## Direction

Moroccan street food: a shop sign above a snack in the derb. The headlines
are wide and loud like painted signage, prices are condensed like a menu
board, and food photography carries the page. Everything else stays quiet:
chalk-grey ground, white cards and one call-to-action colour.

## Colour tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#f3f4f8` | `#0e1122` | page |
| `surface` / `surface-raised` | `#ffffff` / `#e9ebf2` | `#161a31` / `#1f2441` | cards, inputs, chips |
| `border` | `#dcdfe9` | `#2b3152` | hairlines |
| `foreground` / `muted` | `#15172a` / `#555b70` | `#f1f2f8` / `#a5aac4` | text (AA on every surface) |
| `brand` (+ `on-brand`) | client colour, default `#2340d8` | same | header accents, footer, announcement bar, QR card |
| `cta` (+ `on-cta`) | client colour, default `#ffc21a` | same | the one main action per screen (Add, Order, Confirm) |
| `promo` (+ `on-promo`) | client colour, default `#e0362c` | same | sale prices, discount badges |
| `accent` / `accent-strong` | brand darkened to 4.5:1 | brand lightened | links, active tabs, focus |
| `open` | `#12744f` | `#4cc48f` | open now, success, discounts in totals |
| `danger` | `#c4261c` | `#ff8a7e` | errors, cancel |
| `chart-1` / `chart-2` | `#2340d8` / `#c27c00` | `#7d8ff0` / `#c9870f` | dashboard series; fixed and checked for colour-vision deficiency, not tied to the brand |

**Runtime branding** (`src/lib/brand.ts`). The restaurant's three colours
become CSS variables. The `on-*` text colour is ink or white, whichever
contrasts more. The text tint of the brand is darkened until it reaches
4.5:1 on white, so a pale brand colour cannot make links unreadable. Only
strict `#RRGGBB` values are applied (the API and a database constraint check
them too). The last brand is cached in `localStorage` and re-applied by
`public/theme-init.js` before the first paint, so returning visitors never
see the default colours flash.

Derb Smash, the demo brand: zellige teal `#0E6B5C`, mustard `#F4B400`,
harissa red `#D63A2F`.

## Type

One variable family, **Archivo**, at three widths, plus two Arabic faces.

| Role | Latin | Arabic |
| --- | --- | --- |
| Display (headlines, wordmark) | Archivo 800 at 125 % width, -0.02em | Lalezar (signage face) |
| Text and UI | Archivo, normal width | Readex Pro, line height 1.75 |
| Prices | Archivo condensed (75 %) with tabular figures | same |

Scale (rem): 0.8125, 0.875, 1, 1.125, 1.3125, 1.5, 1.875, 2.25, 3, 3.75,
4.5, with tighter line heights as sizes grow. The wordmark keeps its Latin
letterforms in Arabic. Fonts are self-hosted (Fontsource), split by script.

## Shape, depth and motion

- Radii: `card` 1.125 rem for product cards and fields, `panel` 1.75 rem for
  large sections and sheets, full rounding for buttons, chips and pills.
- One shadow, `shadow-float`, kept for things that float: the cart bar,
  sheets, toasts.
- Motion: one hero entrance (photo and text), a sheet slide-in, a toast and
  a bump on the cart counter when an item is added. `prefers-reduced-motion`
  turns them off.

## Components

| Component | File | Notes |
| --- | --- | --- |
| Button, ButtonLink | `components/ui/Button.tsx` | `primary` (cta), `brand`, `secondary` (outlined), `ghost`, `danger` |
| Field, Select, Textarea | `components/ui/Field.tsx` | label, hint and error wired with `aria-describedby` |
| StateMessage | `components/ui/StateMessage.tsx` | empty, error and loading states with one action |
| Logo | `components/Logo.tsx` | uploaded logo or wordmark; white chip on dark backgrounds; blank while loading |
| Price | `components/Price.tsx` | condensed figures; sale price in `promo` with the old price struck through |
| ProductImage | `components/ProductImage.tsx` | lazy photo with an icon placeholder |
| QuantityStepper, CartBar, CartLink | `components/` | sticky cart bar on phones, counter bump |
| Modal, CrudPage, table helpers | `features/admin/ui.tsx`, `CrudPage.tsx` | admin dialogs with focus trap; one generic table and form page |

## Layout

- Mobile first: 360 px is the smallest supported width, checked with no
  horizontal overflow at 360, 390, 768, 1280 and 1440 px.
- Storefront: sticky header (logo, language, theme, cart), a full-bleed
  brand-colour hero with the dish photo, category chips that scroll
  sideways, product cards in one column on phones and up to four on desktop.
- Admin: a sidebar from 1024 px; below that, a sticky header with a row of
  navigation chips that scrolls sideways. The orders list turns into cards
  below 768 px; the other tables scroll sideways inside their panel.
- RTL: logical properties throughout (`ms-`, `pe-`, `start-`), so the Arabic
  layout is a mirror, not a separate stylesheet.

## Themes

Light is the default; dark is one tap away and remembered
(`localStorage['restoflow.theme']`, applied before first paint by
`public/theme-init.js`). Tailwind's `dark:` variant is bound to
`data-theme`, not to the OS preference, so the app theme always wins.

## Accessibility

Skip link, visible focus rings in `accent`, landmarks and labelled controls,
`aria-live` for toasts and cart changes, 44 px touch targets, contrast pairs
at WCAG AA in both themes, and axe-core checks in the test suite on key
pages in French and Arabic.
