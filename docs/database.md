# RestoFlow — Database

PostgreSQL 17. All tables come from Django migrations (`backend/apps/*/migrations`).

## Conventions

- **Money:** `NUMERIC(10, 2)` (`DecimalField`), handled as `Decimal` in Python
  and serialised as strings in JSON. Floats are never used for prices.
- **Translations:** one column per language (`name_fr`, `name_ar`,
  `name_en`). French is required; Arabic and English fall back to French when
  empty. The API returns the value for the request's `Accept-Language`.
- **Timestamps:** `created_at` and `updated_at` on most tables, stored in UTC
  and displayed in `Africa/Casablanca`.
- **Deletion:** nothing in the catalog cascades into orders. Order lines
  reference products with `SET_NULL` and keep their own snapshots.
- **Integrity in the database:** business invariants are `CHECK`
  constraints, so they hold even for writes that bypass Django validation.

## Entity relationships

```mermaid
erDiagram
    RESTAURANT ||--o{ OPENING_HOUR : has
    CATEGORY ||--o{ PRODUCT : "contains (PROTECT)"
    PRODUCT ||--o{ PRODUCT_VARIANT : "has (CASCADE)"
    PRODUCT ||--o{ PRODUCT_IMAGE : "has (CASCADE)"
    PRODUCT }o--o{ ADDON : offers
    DELIVERY_ZONE |o--o{ ORDER : "delivered to (SET_NULL)"
    COUPON |o--o{ ORDER : "applied to (SET_NULL)"
    ORDER ||--|{ ORDER_ITEM : "contains (CASCADE)"
    ORDER_ITEM ||--o{ ORDER_ITEM_ADDON : "has (CASCADE)"
    PRODUCT |o--o{ ORDER_ITEM : "snapshot of (SET_NULL)"
    ADDON |o--o{ ORDER_ITEM_ADDON : "snapshot of (SET_NULL)"
```

## Tables

### accounts_user
Staff accounts. Customers never have accounts.

| Column | Type | Notes |
| --- | --- | --- |
| email | varchar, unique | login identifier, stored lower-case; plus a unique index on `LOWER(email)` |
| password | varchar | PBKDF2 hash (Django default) |
| role | `owner` / `manager` / `courier` | the owner (or a superuser) manages restaurant settings; couriers are not staff |
| is_staff, is_active, is_superuser | bool | only active staff can use the dashboard; couriers use the courier app |

### restaurant_restaurant (single row)
| Column | Notes |
| --- | --- |
| singleton | always 1; `UNIQUE` + `CHECK (singleton = 1)` guarantee a single row |
| name, logo, description_fr/ar/en | identity |
| address, city, phone, email | contact |
| whatsapp_number | international digits only, e.g. `212612345678` (validated and normalised) |
| currency | `MAD` |
| facebook_url, instagram_url, tiktok_url, google_maps_url | social links |
| is_accepting_orders, delivery_enabled, pickup_enabled | ordering switches |
| minimum_order_amount | minimum subtotal for **delivery** (≥ 0) |
| free_delivery_threshold | nullable; delivery is free at or above this subtotal |
| primary_color, secondary_color, accent_color | brand colours, `#RRGGBB` only (`CHECK` constraints); applied as CSS variables at runtime |
| favicon, hero_image, hero_image_mobile, share_image | brand images (share image: social previews) |
| tagline_*, announcement_*, hero_title_*, hero_subtitle_*, meta_description_* | home page text, announcement bar and search description, per language |
| delivery_time_minutes | nullable; the delivery time shown to customers |

### restaurant_openinghour
| Column | Notes |
| --- | --- |
| restaurant_id | FK, CASCADE |
| weekday | 0 = Monday … 6 = Sunday |
| opens_at, closes_at | nullable times; `closes_at < opens_at` means the slot runs past midnight |
| is_closed | when false, both times are required and must differ (`CHECK`) |

Several slots per day are allowed (lunch and dinner), with `UNIQUE (restaurant, weekday, opens_at)`.

### categories_category
`name_*`, `slug` (unique, generated from `name_fr`), `description_*`, `image`,
`display_order`, `is_active`. Index: `(is_active, display_order)`.

### products_product
| Column | Notes |
| --- | --- |
| category_id | FK, **PROTECT**: a category with products cannot be deleted |
| name_*, slug, description_* | translated content |
| price | `CHECK (price > 0)` |
| sale_price | nullable; `CHECK (sale_price >= 0 AND sale_price < price)` |
| image | main image |
| is_active | hidden from the menu when false |
| is_available | still shown, but marked unavailable (e.g. sold out) |
| is_featured, display_order | merchandising |

Indexes: `(category, is_active, display_order)`, `(is_active, is_featured)`.

### products_productvariant
Mutually exclusive option (such as a size): `name_*`, `price_delta ≥ 0`,
`display_order`, `is_active`, with `UNIQUE (product, name_fr)`. If a product has
active variants, the customer must choose exactly one.

### products_addon and products_product_addons
Optional extras shared between products: `name_*`, `price ≥ 0`, `is_active`.
The M2M table lists which add-ons each product offers.

### products_productimage
Gallery images (`product_id` CASCADE, `image`, `display_order`).

### delivery_deliveryzone
`name_*` (`name_fr` unique), `delivery_fee ≥ 0`, `minimum_order_amount ≥ 0`,
`display_order`, `is_active`.

### delivery_courier
`user_id` (one-to-one, cascade), `phone`, `zones` (many-to-many to delivery
zones), `is_on_duty`, `last_assigned_at` (fair dispatch tie-break).

### offers_offer and offers_offergroup
`offers_offer`: `name_*`, `slug` (unique), `description_*`, `price > 0`,
`image`, `is_active`, optional `starts_on` / `ends_on` (`ends_on ≥ starts_on`),
`display_order`. `offers_offergroup`: FK offer (cascade), `name_*`,
`quantity` (1–20, number of dishes to pick), `display_order`, and a
many-to-many to the products that can be picked.

### orders_order
| Column | Notes |
| --- | --- |
| reference | unique, `RF-<year>-<4-digit sequence>` |
| status | pickup: `pending` → `confirmed` → `preparing` → `ready` → `completed`; delivery: `pending` → `confirmed` → `out_for_delivery` → `delivered` → `completed`; or `cancelled` |
| order_type | `delivery` / `pickup` |
| customer_name, customer_phone | phone normalised to `+<digits>` |
| delivery_address, city | address is empty for pickup |
| delivery_zone_id | FK SET_NULL; `delivery_zone_name` keeps a snapshot |
| customer_notes, language | `language` is the customer's language (used for snapshots and the WhatsApp message) |
| subtotal, delivery_fee, discount_amount, total, currency | authoritative amounts |
| coupon_id, coupon_code | FK SET_NULL to `coupons_coupon`; `coupon_code` keeps a snapshot |
| whatsapp_number, whatsapp_message | exact hand-off data, so a retry sends the same message |
| confirmed_at | set the first time staff confirm the order |
| courier_id | FK SET_NULL to `delivery_courier` |
| assigned_at, picked_up_at, delivered_at | delivery timeline |
| cancellation_reason, cancellation_note | filled in when a courier cancels during the delivery |

Constraints: `total = subtotal + delivery_fee - discount_amount`;
`discount_amount ≤ subtotal`; amounts ≥ 0; pickup orders have
`delivery_fee = 0`. Indexes: `(status, created_at)`, `created_at`,
`customer_phone`.

### orders_orderevent
History of an order: FK order (cascade), `kind` (`status` / `courier`),
`status` (the new one), `courier_name` (snapshot, empty when unassigned),
`actor_id` (FK SET_NULL to the user), `actor_name` (snapshot), `actor_role`,
`created_at`. Rows are only ever added. Migration 0007 rebuilt the history of
older orders from their dates, without naming staff.

### coupons_coupon
`code` (unique, upper-case letters, digits, `-` and `_`, checked by a
constraint), `description` (internal note), `discount_type` (`percent` /
`fixed`), `value` (> 0; ≤ 100 for a percentage), `minimum_order_amount`
(items subtotal), optional `starts_at` / `expires_at`, optional
`usage_limit`, `times_used` (incremented with `F()` under a row lock in the
order transaction, so a limited code cannot be over-used), `is_active`. The
discount applies to the items only, never to the delivery fee, is rounded
half-up to the cent and capped at the subtotal.

### orders_orderitem
| Column | Notes |
| --- | --- |
| product_id | FK SET_NULL (informational only) |
| product_name, product_price | snapshot (effective price, i.e. the sale price if any) |
| variant_name, variant_price | snapshot |
| quantity | `CHECK (quantity >= 1)` |
| unit_price | product + variant + add-ons, for one unit |
| line_total | `CHECK (line_total = unit_price * quantity)` |
| special_instructions | free text (255) |

### orders_orderitemchoice
For offer lines (`orders_orderitem.offer_id` set, `product_id` null, name and
price of the offer as snapshots): one row per dish picked, with `group_name`,
`product_id` (SET_NULL), `product_name` (with the size served) and `quantity`
(per unit of the offer).

### orders_orderitemaddon
`order_item_id` (CASCADE), `addon_id` (SET_NULL), `addon_name` and
`addon_price` snapshots.

### orders_ordersequence
`year` (PK) and `last_value`. Reference generation locks the year's row
(`SELECT … FOR UPDATE`) inside the order transaction, so concurrent orders
never share a number.

## Demo data

`python manage.py seed_demo` loads the fictional demo restaurant
**RestoFlow** (burgers and tacos in Casablanca), in French, Arabic and
English:

- the restaurant profile, brand colours, logo (`backend/demo/brand`), home
  page text and opening hours;
- 5 categories and 17 dishes with sizes, add-ons and descriptions; stock
  photos from `backend/demo/images` (credits in `CREDITS.md`; skip them with
  `--no-images`);
- 3 combos (Menu burger 79 MAD, Menu tacos 55 MAD, Menu famille 299 MAD);
- 5 Casablanca delivery zones and 2 promo codes (`BIENVENUE`: 10 %,
  `RESTO20`: 20 MAD from 150 MAD);
- two demo couriers, on duty (`livreur1@restoflow.local`,
  `livreur2@restoflow.local`, password `Demo-Livreur-2026`); skip them with
  `--no-couriers`.

`python manage.py seed_demo_orders` adds 30 days of fictional orders
(customers named "… (démo)", phones `+2126000…`, a note saying the order is
fictional), so the dashboard has figures to show. `--days N` changes the
period; `--replace` deletes the previous fictional orders first.

Both commands are idempotent and **refuse to run** unless `DJANGO_DEBUG=True`
or `RESTOFLOW_MODE=demo`. The WhatsApp number is a placeholder
(`212600000000`). A production site never receives this content (see
[deployment.md](deployment.md#production-or-demo-site)).
