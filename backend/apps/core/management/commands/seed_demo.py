"""
Load the DEMO restaurant "Derb Smash": brand, menu, combos, delivery zones,
opening hours, promo codes and stock photos.

Derb Smash is a FICTIONAL restaurant invented to demonstrate the product.
Its address, phone and WhatsApp number are placeholders, its dishes and
prices are examples. Photos are stock photos from Unsplash (see
backend/demo/images/CREDITS.md); the logo is drawn for the demo
(frontend/scripts/brand-assets.mjs).

Runs only with RESTOFLOW_MODE=demo or DEBUG on: a production site never
receives fictional content.
"""

from datetime import time
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.accounts.models import User
from apps.categories.models import Category
from apps.coupons.models import Coupon, DiscountType
from apps.delivery.models import Courier, DeliveryZone
from apps.offers.models import Offer, OfferGroup
from apps.products.models import Addon, Product, ProductImage, ProductVariant
from apps.restaurant.models import OpeningHour, Restaurant

D = Decimal

DEMO_WHATSAPP_NUMBER = "212600000000"  # placeholder, not a real line
DEMO_DIR = Path(settings.BASE_DIR) / "demo"
DEMO_IMAGES_DIR = DEMO_DIR / "images"
DEMO_BRAND_DIR = DEMO_DIR / "brand"

RESTAURANT = {
    "name": "Derb Smash",
    "tagline_fr": "Smash burgers et tacos du quartier",
    "tagline_ar": "سماش برغر وتاكوس الحومة",
    "tagline_en": "Neighbourhood smash burgers and tacos",
    "description_fr": (
        "Restaurant fictif de démonstration. Burgers smashés à la plancha, tacos gratinés "
        "et frites maison, à emporter ou livrés à Casablanca."
    ),
    "description_ar": (
        "مطعم وهمي للعرض التجريبي. برغر سماش على البلانشا، تاكوس بالجبن وبطاطس منزلية، "
        "للأخذ أو التوصيل في الدار البيضاء."
    ),
    "description_en": (
        "Fictional demo restaurant. Smashed burgers off the griddle, cheesy tacos and "
        "homemade fries, to take away or delivered in Casablanca."
    ),
    "address": "Adresse fictive de démonstration, Maârif",
    "city": "Casablanca",
    "phone": "0522000000",
    "whatsapp_number": DEMO_WHATSAPP_NUMBER,
    "email": "contact@derbsmash.example",
    "instagram_url": "https://www.instagram.com/",
    "facebook_url": "",
    "tiktok_url": "",
    "google_maps_url": "https://maps.google.com/?q=Maarif+Casablanca",
    "minimum_order_amount": D("50.00"),
    "free_delivery_threshold": D("250.00"),
    "delivery_time_minutes": 35,
    # Zellige teal, mustard, harissa red.
    "primary_color": "#0E6B5C",
    "secondary_color": "#F4B400",
    "accent_color": "#D63A2F",
    "announcement_fr": "Code BIENVENUE : 10 % sur votre première commande.",
    "announcement_ar": "رمز BIENVENUE: تخفيض 10% على طلبك الأول.",
    "announcement_en": "Code BIENVENUE: 10% off your first order.",
    "hero_title_fr": "Le smash du derb, croustillant sur les bords.",
    "hero_title_ar": "سماش الدرب، مقرمش من الأطراف.",
    "hero_title_en": "The derb's smash burger, crispy at the edges.",
    "hero_subtitle_fr": (
        "Steaks écrasés à la plancha, tacos gratinés, frites coupées chaque matin. "
        "Commandez en deux minutes, confirmez sur WhatsApp."
    ),
    "hero_subtitle_ar": (
        "لحم مضغوط على البلانشا، تاكوس بالجبن، بطاطس مقطّعة كل صباح. "
        "اطلب في دقيقتين وأكّد عبر واتساب."
    ),
    "hero_subtitle_en": (
        "Patties smashed on the griddle, cheesy tacos, fries cut every morning. "
        "Order in two minutes, confirm on WhatsApp."
    ),
    "meta_description_fr": (
        "Derb Smash, restaurant fictif de démonstration : smash burgers, tacos et frites "
        "maison à Casablanca. Commande en ligne, confirmation WhatsApp."
    ),
    "meta_description_ar": (
        "ديرب سماش، مطعم وهمي للعرض: سماش برغر وتاكوس وبطاطس منزلية في الدار البيضاء. "
        "طلب عبر الإنترنت وتأكيد على واتساب."
    ),
    "meta_description_en": (
        "Derb Smash, a fictional demo restaurant: smash burgers, tacos and homemade fries "
        "in Casablanca. Order online, confirm on WhatsApp."
    ),
}

# Restaurant images: field -> file (brand files from demo/brand, photos from demo/images).
RESTAURANT_IMAGES = {
    "logo": DEMO_BRAND_DIR / "derb-smash-logo.png",
    "favicon": DEMO_BRAND_DIR / "derb-smash-icon.png",
    "hero_image": DEMO_IMAGES_DIR / "double-cheese-burger.webp",
    "share_image": DEMO_IMAGES_DIR / "double-cheese-burger.webp",
}

ADDONS = {
    "cheese": ("Cheddar en plus", "شيدر إضافي", "Extra cheddar", D("8.00")),
    "bacon": ("Bacon de bœuf", "بيكون البقر", "Beef bacon", D("12.00")),
    "egg": ("Œuf au plat", "بيضة مقلية", "Fried egg", D("5.00")),
    "jalapenos": ("Jalapeños", "هالابينو", "Jalapeños", D("5.00")),
    "harissa": ("Mayo harissa", "مايونيز بالهريسة", "Harissa mayo", D("3.00")),
    "algerian": ("Sauce algérienne", "الصلصة الجزائرية", "Algerian sauce", D("3.00")),
    "samurai": ("Sauce samouraï", "صلصة ساموراي", "Samurai sauce", D("3.00")),
}

# slug: ((name fr, ar, en), (description fr, ar, en), display order)
CATEGORIES = {
    "burgers": (
        ("Smash burgers", "سماش برغر", "Smash burgers"),
        (
            "Boulettes de bœuf écrasées à la plancha, pain brioché toasté.",
            "كرات لحم بقري مضغوطة على البلانشا، خبز بريوش محمّص.",
            "Beef balls smashed on the griddle, toasted brioche bun.",
        ),
        1,
    ),
    "tacos": (
        ("Tacos", "تاكوس", "Tacos"),
        (
            "Galette grillée, frites et sauce fromagère gratinée.",
            "تورتيا مشوية، بطاطس وصلصة جبن محمّرة.",
            "Grilled wrap, fries and toasted cheese sauce.",
        ),
        2,
    ),
    "frites": (
        ("Frites et à-côtés", "بطاطس ومقبلات", "Fries and sides"),
        (
            "Pommes de terre coupées chaque matin, double cuisson.",
            "بطاطس تُقطّع كل صباح، مقلية مرتين.",
            "Potatoes cut every morning, fried twice.",
        ),
        3,
    ),
    "boissons": (
        ("Boissons", "مشروبات", "Drinks"),
        (
            "Bien fraîches, ou le thé à la menthe.",
            "باردة جدًا، أو أتاي بالنعناع.",
            "Ice cold, or mint tea.",
        ),
        4,
    ),
    "desserts": (
        ("Desserts", "حلويات", "Desserts"),
        ("Faits maison chaque jour.", "محضّرة في المطبخ كل يوم.", "Made in house every day."),
        5,
    ),
}

# Combos and family packs: (names, descriptions, price, image, groups)
# group: ((name fr, ar, en), quantity, category slugs whose products can be chosen)
OFFERS = [
    (
        ("Combo Smash", "كومبو سماش", "Smash combo"),
        (
            "Un smash burger, une portion de frites et une boisson au choix.",
            "سماش برغر، حصة بطاطس ومشروب من اختيارك.",
            "One smash burger, one portion of fries and a drink of your choice.",
        ),
        D("79.00"),
        "classic-burger",
        [
            (("Burger", "البرغر", "Burger"), 1, ["burgers"]),
            (("Frites", "البطاطس", "Fries"), 1, ["frites"]),
            (("Boisson", "المشروب", "Drink"), 1, ["boissons"]),
        ],
    ),
    (
        ("Combo Tacos", "كومبو تاكوس", "Tacos combo"),
        (
            "Un tacos et une boisson au choix.",
            "تاكوس ومشروب من اختيارك.",
            "One tacos and a drink of your choice.",
        ),
        D("55.00"),
        "tacos-poulet",
        [
            (("Tacos", "التاكوس", "Tacos"), 1, ["tacos"]),
            (("Boisson", "المشروب", "Drink"), 1, ["boissons"]),
        ],
    ),
    (
        ("Pack Famille", "باك العائلة", "Family pack"),
        (
            "Quatre burgers ou tacos, deux grandes frites, quatre boissons et deux desserts.",
            "أربعة برغر أو تاكوس، حصتان كبيرتان من البطاطس، أربعة مشروبات وحلويتان.",
            "Four burgers or tacos, two large fries, four drinks and two desserts.",
        ),
        D("299.00"),
        "double-cheese-burger",
        [
            (("Plats", "الأطباق", "Mains"), 4, ["burgers", "tacos"]),
            (("Frites", "البطاطس", "Fries"), 2, ["frites"]),
            (("Boissons", "المشروبات", "Drinks"), 4, ["boissons"]),
            (("Desserts", "الحلويات", "Desserts"), 2, ["desserts"]),
        ],
    ),
]

SIZES_TACOS = [("M", "M", "M", D("0")), ("L", "L", "L", D("12")), ("XL", "XL", "XL", D("25"))]
SIZES_DRINK = [("33 cl", "33 cl", "33 cl", D("0")), ("1 L", "1 L", "1 L", D("10"))]
SIZES_FRIES = [("Normale", "عادية", "Regular", D("0")), ("Grande", "كبيرة", "Large", D("8"))]


def product(names, descriptions, price, *, sale=None, featured=False, variants=(), addons=(),
            images=()):  # fmt: skip
    return {
        "names": names,
        "descriptions": descriptions,
        "price": D(price),
        "sale": D(sale) if sale else None,
        "featured": featured,
        "variants": list(variants),
        "addons": list(addons),
        "images": list(images),
    }


SAUCES = ["harissa", "algerian", "samurai"]
BURGER_ADDONS = ["cheese", "bacon", "egg", "jalapenos", *SAUCES]

# Images live in backend/demo/images. The first is the main image, the
# others go to the product gallery. Dishes without a matching photo keep
# none: the site shows its designed placeholder instead of a misleading photo.
# fmt: off
PRODUCTS = {
    "burgers": [
        product(("Derb Classic", "ديرب كلاسيك", "Derb Classic"),
                ("Un steak smashé, cheddar fondu, oignons grillés, pickles, sauce Derb.",
                 "قطعة لحم سماش، شيدر ذائب، بصل مشوي، مخلل، صلصة ديرب.",
                 "One smashed patty, melted cheddar, grilled onions, pickles, Derb sauce."),
                "49", addons=BURGER_ADDONS, images=["classic-burger"]),
        product(("Double Smash", "دبل سماش", "Double Smash"),
                ("Deux steaks smashés, double cheddar, oignons, pickles, sauce Derb.",
                 "قطعتا لحم سماش، شيدر مضاعف، بصل، مخلل، صلصة ديرب.",
                 "Two smashed patties, double cheddar, onions, pickles, Derb sauce."),
                "69", sale="59", featured=True, addons=BURGER_ADDONS,
                images=["double-cheese-burger"]),
        product(("Crispy Derb", "كريسبي ديرب", "Crispy Derb"),
                ("Poulet pané croustillant, chou rouge, mayo harissa.",
                 "دجاج مقرمش، ملفوف أحمر، مايونيز بالهريسة.",
                 "Crispy breaded chicken, red cabbage, harissa mayo."),
                "55", featured=True, addons=["cheese", "jalapenos", *SAUCES],
                images=["chicken-crispy"]),
        product(("Smash Harissa", "سماش هريسة", "Harissa Smash"),
                ("Deux steaks, cheddar, jalapeños, mayo harissa bien relevée.",
                 "قطعتا لحم، شيدر، هالابينو، مايونيز بالهريسة الحارة.",
                 "Two patties, cheddar, jalapeños, fiery harissa mayo."),
                "72", addons=BURGER_ADDONS),
    ],
    "tacos": [
        product(("Tacos Poulet Fromager", "تاكوس دجاج بالجبن", "Cheesy Chicken Tacos"),
                ("Poulet mariné, frites, sauce fromagère gratinée.",
                 "دجاج متبّل، بطاطس، صلصة جبن محمّرة.",
                 "Marinated chicken, fries, toasted cheese sauce."),
                "45", featured=True, variants=SIZES_TACOS, addons=["cheese", *SAUCES],
                images=["tacos-poulet"]),
        product(("Tacos Kefta", "تاكوس كفتة", "Kefta Tacos"),
                ("Kefta épicée, frites, sauce fromagère, oignons.",
                 "كفتة متبّلة، بطاطس، صلصة جبن، بصل.",
                 "Spiced kefta, fries, cheese sauce, onions."),
                "50", variants=SIZES_TACOS, addons=["cheese", *SAUCES]),
        product(("Tacos Mixte", "تاكوس مختلط", "Mixed Tacos"),
                ("Poulet et kefta, frites, double sauce fromagère.",
                 "دجاج وكفتة، بطاطس، صلصة جبن مضاعفة.",
                 "Chicken and kefta, fries, double cheese sauce."),
                "58", variants=SIZES_TACOS, addons=["cheese", *SAUCES]),
    ],
    "frites": [
        product(("Frites maison", "بطاطس منزلية", "Homemade fries"),
                ("Coupées chaque matin, sel fin.", "تُقطّع كل صباح، ملح ناعم.",
                 "Cut every morning, fine salt."),
                "15", variants=SIZES_FRIES),
        product(("Frites cheddar et oignons", "بطاطس بالشيدر والبصل", "Cheddar and onion fries"),
                ("Sauce cheddar chaude, oignons frits croustillants.",
                 "صلصة شيدر ساخنة، بصل مقلي مقرمش.",
                 "Hot cheddar sauce, crispy fried onions."),
                "29"),
        product(("Tenders x5", "تندرز 5 قطع", "Tenders x5"),
                ("Cinq aiguillettes de poulet panées, sauce au choix.",
                 "خمس قطع دجاج مقرمشة، صلصة من اختيارك.",
                 "Five breaded chicken strips, sauce of your choice."),
                "39", addons=SAUCES),
    ],
    "boissons": [
        product(("Coca-Cola", "كوكا كولا", "Coca-Cola"),
                ("Bien frais, avec glaçons.", "بارد مع مكعبات الثلج.", "Ice cold, with ice."),
                "10", variants=SIZES_DRINK, images=["coca-cola"]),
        product(("Jus d'orange pressé", "عصير برتقال طبيعي", "Fresh orange juice"),
                ("Oranges pressées à la commande.", "برتقال يُعصر عند الطلب.",
                 "Oranges squeezed to order."),
                "20", images=["jus-orange"]),
        product(("Thé à la menthe", "أتاي بالنعناع", "Mint tea"),
                ("Thé vert, menthe fraîche, servi à la marocaine.",
                 "شاي أخضر بالنعناع الطازج، على الطريقة المغربية.",
                 "Green tea and fresh mint, served the Moroccan way."),
                "15", images=["the-menthe", "the-menthe-2"]),
        product(("Citronnade maison", "ليموناضة منزلية", "Homemade lemonade"),
                ("Citrons pressés, menthe, peu sucrée.", "ليمون معصور، نعناع، قليلة السكر.",
                 "Squeezed lemons, mint, lightly sweet."),
                "18"),
    ],
    "desserts": [
        product(("Tiramisu maison", "تيراميسو منزلي", "Homemade tiramisu"),
                ("Mascarpone, café, cacao.", "ماسكاربوني، قهوة، كاكاو.",
                 "Mascarpone, coffee, cocoa."),
                "35", images=["tiramisu", "tiramisu-2"]),
        product(("Pâtisseries marocaines", "حلويات مغربية", "Moroccan pastries"),
                ("Assortiment du jour aux amandes et au miel.",
                 "تشكيلة اليوم باللوز والعسل.",
                 "Today's selection with almonds and honey."),
                "32", images=["patisseries-marocaines", "patisseries-marocaines-2"]),
        product(("Cookie géant", "كوكي كبير", "Giant cookie"),
                ("Tiède, pépites de chocolat noir.", "دافئ، برقائق الشوكولاتة الداكنة.",
                 "Warm, dark chocolate chips."),
                "22"),
    ],
}
# fmt: on

# (fr, ar, en, fee, minimum)
ZONES = [
    ("Maârif", "المعاريف", "Maarif", D("10"), D("50")),
    ("Gauthier", "غوتييه", "Gauthier", D("15"), D("50")),
    ("Bourgogne", "بورغون", "Bourgogne", D("15"), D("60")),
    ("Anfa", "أنفا", "Anfa", D("20"), D("80")),
    ("Aïn Diab", "عين الذياب", "Ain Diab", D("25"), D("100")),
]

# (code, description, type, value, minimum, usage limit)
COUPONS = [
    ("BIENVENUE", "Démo : 10 % sur la première commande", DiscountType.PERCENT, D("10"),
     D("0"), None),
    ("DERB20", "Démo : 20 MAD dès 150 MAD", DiscountType.FIXED, D("20"), D("150"), 200),
]  # fmt: skip

# Demo courier accounts (local testing only): (email, first, last, phone, zones)
DEMO_COURIER_PASSWORD = "Demo-Livreur-2026"  # noqa: S105 - demo data, never loaded in production
COURIERS = [
    ("livreur1@restoflow.local", "Youssef", "Amrani", "0611111111", ["Maârif", "Gauthier"]),
    ("livreur2@restoflow.local", "Karim", "Bennani", "0622222222",
     ["Bourgogne", "Anfa", "Aïn Diab"]),
]  # fmt: skip

LUNCH = (time(12, 0), time(15, 30))
EVENING = (time(18, 30), time(23, 59))
LATE = (time(18, 30), time(1, 30))  # past midnight on weekends


def demo_allowed() -> bool:
    return bool(settings.DEBUG or getattr(settings, "DEMO_MODE", False))


class Command(BaseCommand):
    help = "Load the fictional demo restaurant Derb Smash (demo mode or DEBUG only; idempotent)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--no-images", action="store_true", help="Do not attach the photos and logo."
        )
        parser.add_argument(
            "--no-couriers",
            action="store_true",
            help="Do not create the demo courier accounts (their password is public).",
        )

    @transaction.atomic
    def handle(self, *args, no_images: bool = False, no_couriers: bool = False, **options):
        if not demo_allowed():
            raise CommandError(
                "Demo content only loads with RESTOFLOW_MODE=demo (or DEBUG on). "
                "A production site never receives fictional data."
            )

        restaurant = Restaurant.load()
        for field, value in RESTAURANT.items():
            setattr(restaurant, field, value)
        restaurant.save()
        if not no_images:
            for field, path in RESTAURANT_IMAGES.items():
                if not getattr(restaurant, field):
                    with path.open("rb") as handle:
                        getattr(restaurant, field).save(path.name, File(handle), save=False)
            restaurant.save()

        restaurant.opening_hours.all().delete()
        slots = []
        for weekday in range(7):
            evening = LATE if weekday in (4, 5) else EVENING  # Friday, Saturday
            for opens, closes in (LUNCH, evening):
                slots.append(
                    OpeningHour(
                        restaurant=restaurant, weekday=weekday, opens_at=opens, closes_at=closes
                    )
                )
        OpeningHour.objects.bulk_create(slots)

        addons = {}
        for order, (key, (fr, ar, en, price)) in enumerate(ADDONS.items()):
            addons[key], _ = Addon.objects.update_or_create(
                name_fr=fr,
                defaults={"name_ar": ar, "name_en": en, "price": price, "display_order": order},
            )

        product_count = 0
        for slug, ((fr, ar, en), (d_fr, d_ar, d_en), order) in CATEGORIES.items():
            category, _ = Category.objects.update_or_create(
                slug=slug,
                defaults={
                    "name_fr": fr,
                    "name_ar": ar,
                    "name_en": en,
                    "description_fr": d_fr,
                    "description_ar": d_ar,
                    "description_en": d_en,
                    "display_order": order,
                    "is_active": True,
                },
            )
            for position, data in enumerate(PRODUCTS[slug]):
                self._upsert_product(category, position, data, addons, with_images=not no_images)
                product_count += 1

        for order, (fr, ar, en, fee, minimum) in enumerate(ZONES):
            DeliveryZone.objects.update_or_create(
                name_fr=fr,
                defaults={
                    "name_ar": ar,
                    "name_en": en,
                    "delivery_fee": fee,
                    "minimum_order_amount": minimum,
                    "display_order": order,
                    "is_active": True,
                },
            )

        for order, offer_data in enumerate(OFFERS):
            self._upsert_offer(order, *offer_data, with_images=not no_images)

        for code, description, kind, value, minimum, limit in COUPONS:
            Coupon.objects.update_or_create(
                code=code,
                defaults={
                    "description": description,
                    "discount_type": kind,
                    "value": value,
                    "minimum_order_amount": minimum,
                    "usage_limit": limit,
                    "is_active": True,
                },
            )

        couriers = [] if no_couriers else COURIERS
        for email, first, last, phone, zone_names in couriers:
            user = User.objects.filter(email=email).first()
            if user is None:
                user = User.objects.create_user(
                    email=email,
                    password=DEMO_COURIER_PASSWORD,
                    first_name=first,
                    last_name=last,
                    role=User.Role.COURIER,
                    is_staff=False,
                )
            courier, _ = Courier.objects.update_or_create(
                user=user, defaults={"phone": phone, "is_on_duty": True}
            )
            courier.zones.set(DeliveryZone.objects.filter(name_fr__in=zone_names))

        self.stdout.write(
            self.style.SUCCESS(
                f"Derb Smash demo loaded: {len(CATEGORIES)} categories, {product_count} dishes, "
                f"{len(ADDONS)} add-ons, {len(OFFERS)} combos, {len(ZONES)} delivery zones, "
                f"{len(COUPONS)} promo codes, {len(slots)} opening slots, "
                + (
                    f"{len(couriers)} couriers (password {DEMO_COURIER_PASSWORD})."
                    if couriers
                    else "no courier accounts."
                )
            )
        )
        self.stdout.write(
            self.style.WARNING(
                "Fictional restaurant: the WhatsApp number "
                f"{DEMO_WHATSAPP_NUMBER} is a placeholder."
            )
        )

    @staticmethod
    def _upsert_offer(order, names, descriptions, price, image, groups, *, with_images: bool):
        (fr, ar, en), (d_fr, d_ar, d_en) = names, descriptions
        offer, _ = Offer.objects.update_or_create(
            name_fr=fr,
            defaults={
                "name_ar": ar,
                "name_en": en,
                "description_fr": d_fr,
                "description_ar": d_ar,
                "description_en": d_en,
                "price": price,
                "is_active": True,
                "display_order": order,
            },
        )
        offer.groups.all().delete()
        for position, ((g_fr, g_ar, g_en), quantity, category_slugs) in enumerate(groups):
            group = OfferGroup.objects.create(
                offer=offer,
                name_fr=g_fr,
                name_ar=g_ar,
                name_en=g_en,
                quantity=quantity,
                display_order=position,
            )
            group.products.set(Product.objects.filter(category__slug__in=category_slugs))
        if with_images and not offer.image:
            with (DEMO_IMAGES_DIR / f"{image}.webp").open("rb") as handle:
                offer.image.save(f"{image}.webp", File(handle), save=True)

    def _upsert_product(self, category, position, data, addons, *, with_images: bool) -> None:
        (fr, ar, en), (d_fr, d_ar, d_en) = data["names"], data["descriptions"]
        item, _ = Product.objects.update_or_create(
            category=category,
            name_fr=fr,
            defaults={
                "name_ar": ar,
                "name_en": en,
                "description_fr": d_fr,
                "description_ar": d_ar,
                "description_en": d_en,
                "price": data["price"],
                "sale_price": data["sale"],
                "is_featured": data["featured"],
                "is_active": True,
                "is_available": True,
                "display_order": position,
            },
        )
        item.addons.set([addons[key] for key in data["addons"]])
        for order, (v_fr, v_ar, v_en, delta) in enumerate(data["variants"]):
            ProductVariant.objects.update_or_create(
                product=item,
                name_fr=v_fr,
                defaults={
                    "name_ar": v_ar,
                    "name_en": v_en,
                    "price_delta": delta,
                    "display_order": order,
                },
            )
        if with_images:
            self._attach_images(item, data["images"])

    @staticmethod
    def _attach_images(product: Product, names: list[str]) -> None:
        """Main image + gallery, only when the product has none yet (keeps reruns cheap)."""
        if not names:
            return
        if not product.image:
            with (DEMO_IMAGES_DIR / f"{names[0]}.webp").open("rb") as handle:
                product.image.save(f"{names[0]}.webp", File(handle), save=True)
        if not product.images.exists():
            for position, name in enumerate(names[1:], start=1):
                with (DEMO_IMAGES_DIR / f"{name}.webp").open("rb") as handle:
                    gallery = ProductImage(product=product, display_order=position)
                    gallery.image.save(f"{name}.webp", File(handle), save=True)
