# Setting RestoFlow up for a new restaurant

RestoFlow is one codebase, deployed once per restaurant. A new client needs
no code change: their identity, menu and rules are entered in the
administration. This guide is the hand-over checklist, in the order that
works best. It takes about half a day with a menu in a spreadsheet.

Everything here happens on **the client's own deployment and database**.
Never use the demo database for a client, and never load demo content on a
client's site.

## 1. Collect from the client

| Item | Format | Used for |
| --- | --- | --- |
| Restaurant name, tagline, short description | text, in French (Arabic and English if available) | header, home page, Google |
| WhatsApp number that receives orders | international, e.g. `212612345678` | the order hand-off |
| Address, city, phone, email, Google Maps link, Instagram / Facebook / TikTok | text, URLs | footer, contact |
| Opening hours | per day, one or more time slots | "open now", checkout |
| Logo | SVG or PNG, transparent background, wide format preferred | header, footer, QR card |
| Icon (favicon) | square PNG, 512 px | browser tab, phone home screen |
| Three colours | `#RRGGBB`: main brand colour, call-to-action colour, promotion colour | the whole site |
| Home photo (and an optional portrait version for phones), share image | JPG/PNG/WebP, max 4 MB each, 1200 px wide is enough | home page, link previews |
| Menu | spreadsheet (template below) | the menu |
| Dish photos | one per dish, square or 4:3 | menu, dish pages |
| Delivery zones | name, fee, minimum order | checkout |
| Domain name | e.g. `chez-fatima.ma` | the site address |

Only use photos the client owns or has the right to use.

## 2. Deploy

Follow [deployment.md](deployment.md) (Docker on a server, or Vercel and
Supabase). For a client, the settings that matter:

| Variable | Value for a client |
| --- | --- |
| `RESTOFLOW_MODE` | `production`: indexed by Google, real WhatsApp hand-off, **no demo content** |
| `INITIAL_OWNER_EMAIL`, `INITIAL_OWNER_PASSWORD` | the client's owner account; a long unique password, changed at the first login |
| `VITE_SITE_NAME` | the restaurant's name, shown in the tab title and in WhatsApp / social link previews |
| `PUBLIC_SITE_URL`, `DJANGO_ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS` | the client's domain |
| `ORDER_REFERENCE_PREFIX` | optional: two or three letters for order numbers, e.g. `CF` gives `CF-2026-0001` |

On first start the database receives only the owner account. The site is
empty until the steps below are done.

## 3. Identity (Admin → Réglages, owner account)

1. **Restaurant**: name, tagline, description, address, city, phone,
   email, WhatsApp number, social links, Google Maps link.
2. **Logo and icon**: upload both. The logo gets a white background
   automatically where the page is dark (footer, dark mode).
3. **Colours**: main, call-to-action and promotion. The preview shows a
   header and a button as you type. Text colours on top are picked
   automatically for contrast, and a pale brand colour is darkened for
   links, so any colour the client chooses stays readable.
4. **Home page**: title and subtitle in each language, home photo (and a
   phone version), share image, announcement bar (for example a promo code
   or "closed on Monday").
5. **Search**: the description Google shows, in each language.
6. **Ordering**: delivery and pickup switches, minimum order, free delivery
   threshold, delivery time shown to customers, automatic courier
   assignment.
7. **Opening hours**: each day, one or more slots (e.g. 12:00–15:00 and
   19:00–23:30).

## 4. Menu

### Import from a spreadsheet (Admin → Produits → Importer un menu)

Download the template from the import page, or use these column names
(French or English headers both work; accents and capitals do not matter):

| Column | Required | Accepted headers | Notes |
| --- | --- | --- | --- |
| Category | yes | `categorie`, `category`, `rubrique` | missing categories are created |
| Name (French) | yes | `nom`, `name_fr`, `plat`, `produit` | |
| Price | yes | `prix`, `price` | `45`, `45,00` or `45.00` |
| Sale price | no | `prix_promo`, `sale_price`, `promo` | must be below the price |
| Description | no | `description`, `description_fr` | |
| Arabic / English names and descriptions | no | `nom_ar`, `nom_en`, `description_ar`, `description_en` | |
| Available | no | `disponible`, `available` | `oui` / `non`, `1` / `0`, `x` |
| Featured | no | `vedette`, `mis_en_avant`, `featured` | shown first on the home page |

Excel (`.xlsx`, first sheet) or CSV (comma, semicolon or tab; UTF-8 or
Windows encoding) up to 2 MB and 500 rows. The preview shows each row as
create, update, skip or error, and an error report can be downloaded and
sent back to the client. A dish is matched by category and French name:
with **Mettre à jour les plats déjà au menu** ticked, filled cells overwrite it and empty
cells keep the current value. Nothing is saved until you confirm, and if any
row has an error nothing is saved at all.

### Finish in the product editor

The import covers names, prices and descriptions. Then, per dish:

- photo (and gallery);
- sizes (e.g. M / L / XL with their extra price);
- add-ons (Admin → Produits → Suppléments first, then tick them on the
  dish);
- category order and category images (Admin → Catégories).

### Offers and promo codes

- **Offres**: fixed-price packs with groups ("pick 2 drinks among…") and
  optional dates.
- **Codes promo**: percent or fixed amount, minimum order, dates, usage
  limit. A launch code such as `BIENVENUE` (10 %) works well.

## 5. Delivery

1. **Livraison**: one zone per neighbourhood, with its fee and minimum
   order.
2. **Livreurs**: one account per courier (email, phone, zones served).
   Couriers sign in at `/livreur` on their phone.

## 6. QR codes and launch

1. **QR code menu**: check the address (the client's domain followed by
   `/carte`, the menu made for phones at the table), download the PNG for
   social media or the SVG for a printer, and print the A6 table cards (one
   per table). Codes already printed with `/menu` keep working.
   If customers scan from the restaurant's own Wi-Fi they share one public
   address: raise `THROTTLE_ANON` (120 requests a minute by default, about 5
   per scan) for a busy room.
2. Test a full order on a phone: menu, dish, cart, a promo code, checkout,
   WhatsApp. Check that the message reaches the client's WhatsApp, then
   confirm the order in Admin → Commandes and cancel it.
3. Give the client the owner login and ask them to change the password.
   Create **manager** accounts for staff who do not need the settings.

## 7. Wording and languages (optional, code change)

The interface text lives in `frontend/src/locales/{fr,ar,en}/*.json`. The
footer line "Commande en ligne avec RestoFlow" is `footer.poweredBy` in
`common.json`; keep it, or remove it if the client paid for an unbranded
site. Any change here needs a rebuild of the web image.

## What not to do

- Do not run `seed_demo` or `seed_demo_orders` on a client's database (they
  refuse in production mode anyway).
- Do not share an owner login publicly, not even on a demo site: use a
  manager account for prospects.
- Do not put secrets in `VITE_*` variables: they are visible in the browser.
