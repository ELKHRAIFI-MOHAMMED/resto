# RestoFlow marketing kit

Material for selling RestoFlow to restaurants: screenshots, screen
recordings, product copy and video scripts. Every screen shows **Derb
Smash**, a fictional demo restaurant. Its name, dishes, prices, customers and
orders are invented. Keep the "démo / restaurant fictif" mention visible
wherever the material is published.

| File | What it is |
| --- | --- |
| [screenshots/](screenshots) | 16 selected screens (phone and desktop, French, Arabic, dark mode, admin). All 47 are in [docs/v2/screenshots/after](../docs/v2/screenshots/after). |
| [recordings/customer.mp4](recordings/customer.mp4) | 28 s, phone (390 × 844): home, menu, dish, size, cart, checkout, promo code, order and WhatsApp message |
| [recordings/admin.mp4](recordings/admin.mp4) | 23 s, desktop (1440 × 900): dashboard, revenue chart, an order confirmed, promo codes, QR code, settings |
| [PRODUCT_DESCRIPTION.md](PRODUCT_DESCRIPTION.md) | Product copy in French, Darija, Arabic and English: long, short, WhatsApp message, post |
| [VIDEO_SCRIPTS_DARIJA.md](VIDEO_SCRIPTS_DARIJA.md) | Three scripts in Darija: 30 s ad, 45 s customer demo, 60 s admin demo |
| [STORYBOARD.md](STORYBOARD.md) | Shot list for the three videos, mapped to the recordings and screenshots |
| [AI_VIDEO_PROMPTS.md](AI_VIDEO_PROMPTS.md) | Prompts for the few shots that are not screen captures (kitchen, phone in hand, delivery) |

## Recording again

The recordings come from `frontend/scripts/record.mjs`, run against a local
**demo** site (`RESTOFLOW_MODE=demo`, its own database). It needs a staff
account for the admin flow, given through `QA_OWNER_EMAIL` and
`QA_OWNER_PASSWORD` in the environment (never in a file), and `FFMPEG`
pointing at ffmpeg for the MP4 copies:

```bash
cd frontend
node scripts/record.mjs ../marketing/recordings --base http://127.0.0.1:5181
```

**Record during the demo's opening hours** (12:00–15:30 or 18:30–23:59,
Casablanca time). The current `customer.mp4` was recorded at night, so the
checkout shows "Le restaurant est fermé pour le moment" for about two
seconds (around 0:16): cut it in editing, or record again at lunchtime.

The customer flow places a fictional order on the demo site; run
`python manage.py seed_demo_orders --replace` on the demo database to reset
the orders afterwards.

## Rules for every publication

- Say it is a demo: "Démo, restaurant fictif" on screen or in the caption.
- No fake reviews, testimonials, client logos or order counts. The figures
  in the dashboard are fictional and must not be presented as results.
- No real restaurant's name, logo or photos without written permission.
- The demo photos are Unsplash stock photos (credits in
  `backend/demo/images/CREDITS.md`); they do not show a real restaurant's
  dishes.
- Never show a password, a real owner email or a real phone number. (The
  screens show placeholder addresses ending in `@restoflow.local`.)
