# RestoFlow V2: implementation plan

Branch `feat/restoflow-v2`, from `main` at `e711f2f`. Each phase ends with
tests, lint and a local commit. Nothing is pushed or deployed without the
owner's approval.

**Scope.** One polished restaurant ordering app, sold as a demonstration
and customised per client. **Out of scope:** multi-tenant SaaS, a theme
studio, a CRM, online payment, integrating a video generation platform.

**Constraints.** Keep the stack (React 19, TypeScript, Vite, Tailwind v4,
TanStack Query, Zustand, i18next; Django 5.2, DRF, PostgreSQL), the business
rules and the restaurant singleton. No paid service. No real WhatsApp
message in automated tests. Never touch production data.

| Phase | Content | Audit items | Commits |
| --- | --- | --- | --- |
| 0. Audit | Read the codebase, capture the V1 screens at phone, tablet and desktop sizes, in French and Arabic | — | `6e545a1` |
| 1. Design system | Tokens for three runtime brand colours, Archivo at three widths and Arabic faces, light and dark themes; branding, home page and SEO fields on the restaurant; `RESTOFLOW_MODE` setting | A1, A2, A5, R3 | `c841637` |
| 2. Storefront | Home, menu, dish page, offer builder, cart and checkout on the new system, mobile first, RTL | A2 | `2cfafc9` |
| 3. Admin and courier | Dashboard with today and period figures, orders by stage, kitchen ticket; settings with colour preview, photos and texts; courier app restyle | A4, A5 | `5805cc3`, `70d80ef`, `600b765` |
| 4. Client features | Promo codes (server-priced); menu QR code and A6 table card; menu import from Excel or CSV | A3 | `4edc019`, `0eacceb`, `a54559a` |
| 5. Demo brand | Derb Smash (fictional): logo, colours, 17 dishes, 3 combos, zones, codes, 30 days of fictional orders; production databases start without fictional data | A6, R1, R2 | `d4a9dfa` |
| 6. QA | 47 screens at 360, 390, 768, 1280 and 1440 px in FR, AR and EN, light and dark; security review; full test runs; fixes | R4 | `14d91af`, `ccc0710`, `8fc34fb` |
| 7. Delivery kit | After screenshots, screen recordings, product copy, Darija video scripts, storyboard, AI video prompts, client customization guide, deployment docs, final report | — | `89d5d1f` and the documentation commits |

## Approach per feature

- **Promo codes**: a `coupons` app; validation and the discount live in the
  pricing service so the quote and the order agree; the coupon row is locked
  and its use counted in the order transaction; the order stores the
  discount and a code snapshot.
- **QR code**: generated in the browser (`qrcode` library) from the menu
  address; no server work, nothing stored.
- **Import**: a pure service (`products/importer.py`) that reads, validates
  and previews; the same call with `commit=true` applies it in one
  transaction. Limits on size and rows; staff only.
- **Demo / production**: one setting read by the start-up bootstrap and the
  seed commands; demo mode also disables indexing and real WhatsApp.

## Verification

- Backend: `pytest` (full suite), `ruff check`, `ruff format --check`,
  `manage.py check --deploy` with production settings.
- Frontend: `vitest run`, `tsc -b`, `eslint`, `prettier --check`,
  `npm run build`, a scan of the build for secrets.
- Visual: `scripts/capture.mjs` against a local demo database, reviewed
  screen by screen.
