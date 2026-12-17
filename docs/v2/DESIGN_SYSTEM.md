# RestoFlow V2: design system

The storefront, the admin and the courier app share one token set
(`frontend/src/index.css`). Components use the semantic names below, never
raw colours, so each client's brand is three colour values in the settings,
not a code change.

## Direction

Moroccan street food: a painted sign above a snack in the derb. Headlines are
condensed and very heavy, blocks of brand colour stack like the layers of a
burger, and food photography carries the page.

The signature is the **crisp edge** of a smashed patty. It cuts
the bottom of colour blocks, the round hero photo, price
stickers and the QR table card. It is used for those and nothing else.

## Colour tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `brand` (+ `on-brand`) | client colour, default `#2340d8` | same | hero, colour blocks, footer, QR card |
| `cta` (+ `on-cta`) | client colour, default `#ffc21a` | same | the one main action (Add, Order, Confirm), the category board |
| `promo` (+ `on-promo`) | client colour, default `#e0362c` | same | sale prices and discounts only |
| `background`, `surface`, `surface-raised`, `border` | light greys tinted with 5-18 % of the brand | dark greys tinted with the brand | page, cards and inputs, chips, hairlines |
| `foreground` / `muted` | ink / grey tinted with the brand | near white / light grey | text |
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

The demo restaurant: aubergine `#4B1140` (the manganese purple of
zellige), cheddar `#FFB21A`, harissa red `#D4321F`.

## Type

One variable family, **Archivo**, at three widths, plus two Arabic faces.

| Role | Latin | Arabic |
| --- | --- | --- |
| Display (headlines) | Archivo 900 at 68 % width | Lalezar (signage face) |
| Wordmark without a logo | Archivo 800 at 125 % width | same |
| Text and UI | Archivo, normal width | Readex Pro, line height 1.75 |
| Prices | Archivo condensed (75 %) with tabular figures | same |

Scale (rem): 0.8125, 0.875, 1, 1.125, 1.3125, 1.5, 1.875, 2.25, 3, 3.75,
4.5, 6, with tighter line heights as sizes grow. The wordmark keeps its Latin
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
| DishGroup, DishTile, DishRow | `features/menu/Dish.tsx` | one section of dishes: photos as tiles (one lead dish when the count is odd), dishes without a photo as lines of a menu board. Used by the home page, `/menu` and `/carte` |
| `.crisp-edge`, `.crisp-under`, `.crisp-top`, `.crisp-disc` | `index.css` | the crisp edge: bottom of a block, the block below it, top of the footer, rounds |
| DishSheet | `features/scan/DishSheet.tsx` | a dish over the scan menu (native dialog) |
| QuantityStepper, CartBar, CartLink | `components/` | sticky cart bar on phones, counter bump |
| Modal, CrudPage, table helpers | `features/admin/ui.tsx`, `CrudPage.tsx` | admin dialogs with focus trap; one generic table and form page |

## The orders screen (`/admin/orders`)

Made for the person who confirms orders, often with a phone in the other hand.
It opens on the orders to confirm, the longest wait first. Each open order is
a ticket (`OrderTicket.tsx`): what to check above the tear line (dishes with
their photo, quantities above one and special requests highlighted, address),
what to do below it (WhatsApp, call, the one next step, cancel). After
15 minutes without an answer the clock stands out. A handled ticket stays in
place, stamped, for a moment, so a second click never lands on the next order.

Every ticket has the same height, so the buttons are always at the same place.
The dishes adapt to the room left (`TicketContents.tsx`): one dish fills it,
several get the largest photos that fit, and when even the smallest do not, a
button says how many dishes are still below.

Each status has one fixed colour and icon on every admin screen
(`status.ts`, `--color-status-*`): pending amber, confirmed blue, preparing
violet, ready green, on the way orange, delivered teal, completed grey,
cancelled red. The courier app uses the same ones. They do not follow the client's brand, the status is always written as well,
and the text on them is at least 5.4:1.

Once confirmed, a delivery belongs to its courier: the ticket offers no status
button, only "Choose a courier" (`CourierPicker.tsx`, one press) when nobody has
it. It comes back under "To complete" when the courier has delivered it.

Finished orders are a history by day (`OrderHistory.tsx`). A search looks
through every stage. The order page shows the same dishes (`OrderDishes.tsx`)
with their prices, and everything that happened to the order
(`OrderTimeline.tsx`): what, when and by whom.

## The scan menu (`/carte`)

What the table QR code opens, made for a phone held in one hand. No site
header: the restaurant's name, the three languages by name, then the sections.
Each section has its own ground (cta, brand, page, in turn), and the tabs at
the top follow the reading. A dish opens in a sheet over the menu and the
phone's back button closes it. Dishes go to the same cart as the rest of the
site. When the restaurant takes no orders, the add buttons disappear and the
menu is read-only. The page is `noindex`: search engines keep `/menu`.

## Layout

- Mobile first: 360 px is the smallest supported width, checked with no
  horizontal overflow at 360, 390, 768, 1280 and 1440 px.
- Storefront: sticky header (logo, language, theme, cart), a full-bleed
  brand-colour hero with the dish photo, category chips that scroll
  sideways, dishes in two columns on phones and four on desktop.
- Admin: a sidebar from 1024 px; below that, a sticky header with a row of
  navigation chips that scrolls sideways. Orders are tickets, as many
  per row as fit; tables scroll sideways inside their panel.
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
