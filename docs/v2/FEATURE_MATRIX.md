# RestoFlow V2: feature matrix

✅ available · ➕ new or reworked in V2 · — not offered (by design)

## Customer site

| Feature | V1 | V2 | Notes |
| --- | --- | --- | --- |
| Home page with hero photo, offers, featured dishes, categories | ✅ | ➕ | Title, text, photos and announcement bar set in the admin |
| Menu with category chips and search | ✅ | ➕ | Cards with photo, price, sale price |
| Dish page: sizes, add-ons, notes, gallery | ✅ | ➕ | |
| Fixed-price offers built by the customer | ✅ | ➕ | |
| Cart with server-checked totals, editable lines | ✅ | ➕ | Sticky cart bar on phones |
| Checkout: delivery or pickup, zones, fees, minimum, free delivery | ✅ | ➕ | |
| Promo code at checkout | — | ➕ | Server-priced, clear refusal reasons |
| WhatsApp hand-off with saved order and retry | ✅ | ✅ | Simulated on a demo site |
| QR code entry from the table | — | ➕ | Admin generates and prints it |
| French, Arabic (RTL), English | ✅ | ✅ | |
| Light and dark themes | ✅ | ➕ | Light by default |
| Client's own colours, logo, favicon | logo only | ➕ | Runtime colours with automatic contrast, no flash on load |
| SEO: titles, descriptions, Open Graph, structured data, sitemap, robots | ✅ | ➕ | Per-language search description, share image, site name at build |
| Online payment, customer accounts, loyalty | — | — | Out of scope |

## Administration

| Feature | V1 | V2 | Notes |
| --- | --- | --- | --- |
| Staff login, owner and manager roles | ✅ | ✅ | |
| Dashboard | ✅ | ➕ | Today's figures; 7/30/90 days or custom dates; average basket; delivery vs pickup; orders or revenue chart |
| Orders: filters, search, status workflow, courier assignment | ✅ | ➕ | Grouped by stage; printable kitchen ticket; discount shown |
| Products, sizes, add-ons, photos, availability | ✅ | ➕ | |
| Menu import from Excel or CSV | — | ➕ | Preview, row errors, duplicates, error report, all-or-nothing |
| Offers | ✅ | ➕ | |
| Promo codes | — | ➕ | Percent or fixed, minimum, dates, usage limit |
| Menu QR code and A6 table card | — | ➕ | PNG, SVG, print |
| Categories, delivery zones, couriers | ✅ | ➕ | |
| Settings: identity, colours with preview, home page, SEO, hours | partial | ➕ | |
| Multi-restaurant, theme studio, CRM | — | — | Not a SaaS: one deployment per restaurant |

## Courier app

| Feature | V1 | V2 | Notes |
| --- | --- | --- | --- |
| On-duty switch, assigned deliveries, call / WhatsApp / directions | ✅ | ➕ | Restyled: duty card, delivery cards, fixed action bar |
| Pick-up and delivery steps, amount to collect | ✅ | ✅ | The amount to collect is the order total, discount included |

## Operations

| Feature | V1 | V2 | Notes |
| --- | --- | --- | --- |
| Docker stack, Vercel + Supabase | ✅ | ✅ | |
| Production / demo mode | — | ➕ | `RESTOFLOW_MODE`; production starts empty |
| Demo restaurant | generic | ➕ | Derb Smash, fictional, with 30 days of fictional orders |
| Screenshot and recording scripts | — | ➕ | `frontend/scripts/capture.mjs`, `record.mjs` |
| Tests | 225 + 135 | 332 + 154 | Backend + frontend, all passing |
