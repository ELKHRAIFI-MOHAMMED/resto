# RestoFlow V2: audit of the V1 codebase

State audited: `main` at `e711f2f`, the starting point of the
`feat/restoflow-v2` branch. Screens of that state are in
[screenshots/before](screenshots/before). This file records the findings
that shaped V2; the fixes are listed in [FINAL_REPORT.md](FINAL_REPORT.md).

## Goal of the audit

V2 turns RestoFlow into a **commercial demonstration product**: one polished
restaurant app shown to prospects, then customised and deployed per client
from the same codebase. The audit asked three questions: what must be kept,
what stops it from being sold, and what could hurt a client.

## Keep: solid foundations

| Area | Finding |
| --- | --- |
| Pricing | The server recomputes every amount (`orders/pricing.py`); the client sends only IDs, options and quantities. A quote endpoint shows the same totals before ordering. |
| Orders | Snapshots of names and prices, idempotent creation (`client_token`), references from a locked yearly sequence, database `CHECK` constraints on money and totals. |
| WhatsApp hand-off | The order is saved before WhatsApp opens; it is never confirmed automatically. |
| Security | Session auth with CSRF (login included), deny-by-default permissions, owner / manager / courier roles, rate limits in a shared cache, strict upload validation, hardened production settings. |
| Restaurant singleton | One row with `UNIQUE` + `CHECK` constraints: the right model for one restaurant per deployment. |
| i18n | Per-language columns with French fallback; Arabic RTL throughout; translated error codes. |
| Quality | 225 backend and 135 frontend tests, axe-core checks, strict TypeScript, Ruff, ESLint, Prettier. |
| Deployment | Docker (Postgres, Gunicorn, nginx) and Vercel + Supabase, both documented. |

None of this needed redesign. V2 builds on it and changes no business rule.

## Blocks the sale

| # | Finding | Effect |
| --- | --- | --- |
| A1 | Brand colours, fonts and look were hard-coded (black and brass Art Deco, Italiana display face). | Every client would need a code change and a rebuild to get their own colours. |
| A2 | The fine-dining identity did not fit the target clients (snacks, burgers, tacos, street food), and the thin display serif was hard to read on phones at small sizes. | The demo would not convince the restaurants most likely to buy. |
| A3 | No promo codes, no QR code for tables, no way to load a menu other than dish by dish. | Missing the three features restaurant owners ask for first. |
| A4 | Dashboard headline figures (orders, revenue) were all-time totals; only the chart followed the selected period. There was no "today" view, average basket or delivery / pickup split. | The numbers a manager checks daily were not there. |
| A5 | Restaurant settings covered the name, logo, contact and ordering only: no favicon, colours, hero photo, share image, home page text, announcement bar or search description. | A client's site could not look like their brand or be shared nicely. |
| A6 | The demo content was a generic "RestoFlow" restaurant mixing pizzas, salads and burgers, with no logo or coherent brand. | A weak demonstration; nothing a prospect could picture as their own. |

## Could hurt a client

| # | Finding | Risk |
| --- | --- | --- |
| R1 | On Vercel and Docker, a brand-new **production** database was filled with the fictional demo menu (`load_initial_data` called `seed_demo --force`). | A client's live site could open with fictional dishes and prices: misleading customers, or orders for dishes that do not exist. |
| R2 | `seed_demo --force` could load demo content into any database, production included. | Fictional content in a real restaurant's data by mistake. |
| R3 | No separation between a demo site and a real one (indexing, WhatsApp). | A public demo indexed by Google, or a demo order sent to a real number. |
| R4 | `index.html` hard-coded the name "RestoFlow" (tab title, `og:site_name`), and the default colours showed before the restaurant's loaded. | Link previews on WhatsApp showing the wrong name; a flash of another brand on every visit. (Found during V2 QA; fixed.) |

## Technical notes

- Frontend chunks were already split (admin and courier apps lazy-loaded);
  no performance problem was measured on the public pages.
- The `Modal` focus effect in the admin re-ran on every render, moving
  focus back to the first field while typing (found when building promo
  codes; fixed).
- Tailwind's `dark:` variant followed the OS setting, not the theme chosen
  in the app (found in V2 QA; fixed).
- `pip-audit` and `npm audit` were clean; no dependency needed upgrading.

## Decisions taken from the audit

1. Keep the stack, the business logic and the singleton; no multi-tenant
   layer, no SaaS features.
2. New design system built around three runtime brand colours (A1, A2).
3. Branding, home page and SEO fields on the restaurant (A5).
4. Promo codes, QR code and menu import (A3); dashboard periods applied to
   every figure (A4).
5. `RESTOFLOW_MODE=production|demo`; demo content only in demo mode; a
   fictional, clearly labelled demo brand, Derb Smash (A6, R1–R3).

The order of work is in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).
