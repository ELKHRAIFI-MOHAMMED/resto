# RestoFlow V2: final report

Branch `feat/restoflow-v2` (from `main` at `e711f2f`). All work is
committed locally. **Nothing has been pushed, merged or deployed.**

## Outcome

RestoFlow is now a commercial demonstration product: one restaurant app,
shown to prospects as the fictional **Derb Smash** and set up for each client
from the same codebase, with no code change per client. The stack, the
business rules and the restaurant singleton are unchanged. V2 adds:

- a new design system and storefront, with the client's colours applied at
  runtime;
- branding, home page and SEO settings;
- promo codes, a menu QR code and menu import from Excel or CSV;
- a reworked dashboard;
- a fictional demo brand;
- a strict split between demo and production sites.

The audit is in [CODE_AUDIT.md](CODE_AUDIT.md), the phases in
[IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), the before/after feature
list in [FEATURE_MATRIX.md](FEATURE_MATRIX.md).

## Delivered

| Area | What | Where |
| --- | --- | --- |
| Design system | Tokens, runtime brand colours with automatic contrast, Archivo and Arabic faces, light and dark themes | `frontend/src/index.css`, `src/lib/brand.ts`, [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| Storefront | Home, menu, dish, offer builder, cart, checkout, order page | `frontend/src/pages`, `src/features` |
| Branding and SEO | Logo, favicon, colours, hero and share images, texts, announcement, search descriptions; site name in the built HTML (`VITE_SITE_NAME`) | `apps/restaurant`, admin Settings, `vite.config.ts` |
| Admin | Dashboard (today, periods, average basket, delivery split, revenue chart), orders by stage, kitchen ticket | `apps/orders/dashboard.py`, `features/admin` |
| Courier app | Restyled duty card, delivery cards, action bar | `features/courier` |
| Promo codes | Percent or fixed, minimum, dates, usage limit; server-priced, counted under a row lock | `apps/coupons`, `orders/pricing.py`, admin Codes promo, checkout |
| QR code | PNG, SVG, printable A6 table card in three languages | admin QR code menu |
| Menu import | `.xlsx` or CSV, preview, row errors, duplicates, error report, all-or-nothing | `apps/products/importer.py`, admin Importer un menu |
| Demo / production | `RESTOFLOW_MODE`; Derb Smash demo (17 dishes, 3 combos, 5 zones, 2 codes) and 30 days of fictional orders; production starts empty | `seed_demo`, `seed_demo_orders`, `apps/core/bootstrap.py` |
| QA fixes | Admin modal focus, `dark:` variant bound to the app theme, admin logo alignment, logo chip in dark mode, no brand flash on load | see commits |
| Marketing kit | Screenshots, recordings, copy, Darija scripts, storyboard, AI prompts | [marketing/](../../marketing/README.md) |
| Documentation | Client customization guide, deployment (modes), database, architecture, README, PRESENTATION | `docs/`, root |

### Migrations

| Migration | Content |
| --- | --- |
| `restaurant/0003_branding_and_homepage` | Brand colours (with `#RRGGBB` constraints), favicon, hero and share images, tagline, announcement, hero texts, search descriptions, delivery time |
| `coupons/0001_initial` | `Coupon` with code format, value and percent constraints |
| `orders/0005_order_coupon_and_discount` | `discount_amount`, `coupon`, `coupon_code`; `total = subtotal + delivery_fee − discount_amount`; discount ≤ subtotal |

All are additive. Existing rows get defaults: no discount, the default
colours, empty texts. New dependencies: `openpyxl` (backend, menu import) and
`qrcode` (frontend). Both are free and open source.

### Commits

```
c841637 Restaurant branding, homepage and SEO fields; demo mode setting
6e545a1 V2 audit: before screenshots and the screenshot capture script
2cfafc9 Storefront redesign: new identity, menu, product, offer builder, checkout
5805cc3 Admin: dashboard with today's figures, date ranges and delivery split; orders by stage; kitchen ticket
70d80ef Admin settings: tagline, colours with live preview, home page text and photos, SEO, delivery time
600b765 Courier app: brand header, duty card, delivery cards and a fixed action bar
4edc019 Promo codes: percent or fixed discounts checked and calculated by the server
0eacceb Menu QR code: PNG and SVG downloads and a printable A6 table card in three languages
a54559a Menu import from Excel or CSV: preview, row validation, duplicates, error report
d4a9dfa Derb Smash demo brand; production sites start without fictional data
14d91af QA fixes: dark variant follows the app theme, admin logo alignment, courier demo runs
ccc0710 First paint uses the restaurant's own colours; no fallback name while loading
89d5d1f After screenshots (47 screens, FR/AR/EN, light/dark) and demo screen recordings
8fc34fb Restaurant name in the built page with VITE_SITE_NAME
5a9a7db Docs for V2: Derb Smash demo, production and demo modes, promo codes, import, QR, design system
```

plus the commit that adds this report and the marketing documents.

## Verification (run on 14 December 2026)

| Check | Result |
| --- | --- |
| Backend `pytest`, full suite | **332 passed** (V1: 225) |
| Backend `ruff check`, `ruff format --check` | clean |
| `manage.py check --deploy`, production settings | only W021 (HSTS preload, opt-in by design) |
| `manage.py check --deploy`, Vercel settings | W008 (HTTPS redirect done by Vercel's edge) and W021, both expected |
| Frontend `vitest run` | **154 passed** in 20 files (V1: 135) |
| `tsc -b`, `eslint`, `prettier --check` | clean |
| `npm run build` | succeeds; site name substitution checked with an HTML-escaped value |
| Secret scan of the repository and of `dist/` | no password, secret key or service key |
| Visual QA | 47 screens at 360, 390, 768, 1280 and 1440 px in French, Arabic and English, light and dark; no horizontal overflow; reviewed one by one |

The tests that check the deployment settings ran earlier in Phase 6; the
settings have not changed since. Vitest must run with no Vite dev server
running on the machine. Otherwise every suite fails with "failed to find the
current suite", which is a tooling conflict, not a test failure.

Every check ran against local databases only: the test database, and a
separate `restoflow_demo` database for the screenshots and recordings. The
local development database was not modified.

## Security review

| Topic | Status |
| --- | --- |
| Promo code amounts | Computed by the server from the code; the client sends the code only. Row lock and `F()` increment stop a limited code from being over-used by concurrent orders. Constraints keep the discount within the subtotal and the total consistent. |
| Promo code probing | A visitor can test whether a code exists through the quote endpoint. It is rate limited (anonymous throttle), and codes are meant to be shared. Low risk; accepted. |
| Menu import | Staff only, CSRF protected, 2 MB and 500 rows maximum, read-only workbook, all-or-nothing. `openpyxl` parses XML without `defusedxml`; the risk is limited to authenticated staff uploading a hostile file. Adding `defusedxml` is a cheap hardening step if wanted. |
| Error report download | CSV cells starting with `=`, `+`, `-` or `@` are escaped (no formula injection in Excel). |
| Brand colours | Strict `#RRGGBB` in the API, the database and the browser (including the pre-paint cache, where only known variable names are accepted). |
| Demo content | `seed_demo` and `seed_demo_orders` refuse to run outside `DEBUG` or demo mode; a production start creates no fictional data and no default credentials. |
| Demo site | `robots.txt` blocks all crawlers, a banner marks the restaurant as fictional, WhatsApp is simulated. A public demo should give prospects a **manager** account, never the owner account. |
| Secrets | None in the repository, the build or the documentation; the QA account used for captures exists only in the local demo database. |

## Known limitations

- HSTS preload is off by default (W021); turn it on only once the domain is
  ready for the preload list.
- The dashboard's "today" card is empty right after midnight until the first
  order of the day (expected behaviour, worth knowing before a live demo).
- The current `customer.mp4` was recorded at night: the checkout shows
  "restaurant fermé" for about two seconds. Record again during the demo's
  opening hours, or cut it in editing.
- Eight demo dishes have no photo and show the placeholder (fries, cheddar
  fries, tenders, kefta and mixed tacos, harissa smash, lemonade, cookie).
  No suitable free photo was added; a client always brings their own.
- Full-page screenshots show images below the fold as placeholders, and the
  admin sidebar background ending at the viewport height. These come from
  the capture method (lazy loading, sticky layout), not from the app.
- `VITE_SITE_NAME` is a build-time value: changing the restaurant's name in
  the settings does not change the link-preview name until the next build.

## Needs your decision

These steps were not taken, because they publish, deploy or spend:

1. Push `feat/restoflow-v2` and open a pull request to `main`.
2. Deploy a public demo (separate database, `RESTOFLOW_MODE=demo`, a manager
   account for prospects).
3. Record the customer video again at lunchtime, then edit the three videos
   from the storyboard.
