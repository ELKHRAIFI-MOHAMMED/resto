"""
Load the DEMO restaurant "RestoFlow": brand, menu, combos, delivery zones,
opening hours, promo codes and stock photos.

It is a FICTIONAL restaurant invented to demonstrate the product.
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
    "name": "RestoFlow",
    "tagline_fr": "Burgers et tacos",
    "tagline_ar": "برغر وتاكوس",
    "tagline_en": "Burgers and tacos",
    "description_fr": "Restaurant fictif de démonstration. Burgers, tacos et frites à Casablanca.",
    "description_ar": "مطعم وهمي للعرض التجريبي. برغر وتاكوس وبطاطس في الدار البيضاء.",
    "description_en": "Fictional demo restaurant. Burgers, tacos and fries in Casablanca.",
    "address": "Adresse fictive de démonstration, Maârif",
    "city": "Casablanca",
    "phone": "0522000000",
    "whatsapp_number": DEMO_WHATSAPP_NUMBER,
    "email": "contact@restoflow.example",
    "instagram_url": "https://www.instagram.com/",
    "facebook_url": "",
    "tiktok_url": "",
    "google_maps_url": "https://maps.google.com/?q=Maarif+Casablanca",
    "minimum_order_amount": D("50.00"),
    "free_delivery_threshold": D("250.00"),
    "delivery_time_minutes": 35,
    # Aubergine (the manganese purple of zellige), cheddar, harissa red.
    "primary_color": "#4B1140",
    "secondary_color": "#FFB21A",
    "accent_color": "#D4321F",
    "announcement_fr": "Code BIENVENUE : 10 % sur votre première commande.",
    "announcement_ar": "رمز BIENVENUE: تخفيض 10% على طلبك الأول.",
    "announcement_en": "Code BIENVENUE: 10% off your first order.",
    "hero_title_fr": "Burgers et tacos à Casablanca.",
    "hero_title_ar": "برغر وتاكوس في الدار البيضاء.",
    "hero_title_en": "Burgers and tacos in Casablanca.",
    "hero_subtitle_fr": "Livraison ou à emporter. Commande sur WhatsApp.",
    "hero_subtitle_ar": "توصيل أو للأخذ. الطلب عبر واتساب.",
    "hero_subtitle_en": "Delivery or takeaway. Order on WhatsApp.",
    "meta_description_fr": (
        "RestoFlow, restaurant fictif de démonstration. Burgers, tacos et frites à Casablanca."
    ),
    "meta_description_ar": "RestoFlow، مطعم وهمي للعرض. برغر وتاكوس وبطاطس في الدار البيضاء.",
    "meta_description_en": (
        "RestoFlow, a fictional demo restaurant. Burgers, tacos and fries in Casablanca."
    ),
}

# Restaurant images: field -> file (brand files from demo/brand, photos from demo/images).
RESTAURANT_IMAGES = {
    "logo": DEMO_BRAND_DIR / "restoflow-logo.png",
    "favicon": DEMO_BRAND_DIR / "restoflow-icon.png",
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
        ("Burgers", "برغر", "Burgers"),
        (
            "Bœuf ou poulet, pain brioché.",
            "لحم بقري أو دجاج، خبز بريوش.",
            "Beef or chicken, brioche bun.",
        ),
        1,
    ),
    "tacos": (
        ("Tacos", "تاكوس", "Tacos"),
        (
            "Galette grillée, viande et frites.",
            "تورتيا مشوية، لحم وبطاطس.",
            "Grilled wrap, meat and fries.",
        ),
        2,
    ),
    "frites": (
        ("Frites et à-côtés", "بطاطس ومقبلات", "Fries and sides"),
        (
            "Frites et poulet pané.",
            "بطاطس ودجاج مقرمش.",
            "Fries and breaded chicken.",
        ),
        3,
    ),
    "boissons": (
        ("Boissons", "مشروبات", "Drinks"),
        (
            "Froides, ou thé à la menthe.",
            "باردة، أو أتاي بالنعناع.",
            "Cold drinks and mint tea.",
        ),
        4,
    ),
    "desserts": (
        ("Desserts", "حلويات", "Desserts"),
        ("Faits maison.", "محضّرة عندنا.", "Homemade."),
        5,
    ),
}

# Combos and family packs: (names, descriptions, price, image, groups)
# group: ((name fr, ar, en), quantity, category slugs whose products can be chosen)
OFFERS = [
    (
        ("Menu burger", "وجبة برغر", "Burger meal"),
        (
            "Un burger, des frites et une boisson.",
            "برغر وبطاطس ومشروب.",
            "A burger, fries and a drink.",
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
        ("Menu tacos", "وجبة تاكوس", "Tacos meal"),
        (
            "Un tacos et une boisson.",
            "تاكوس ومشروب.",
            "A tacos and a drink.",
        ),
        D("55.00"),
        "tacos-poulet-frites",
        [
            (("Tacos", "التاكوس", "Tacos"), 1, ["tacos"]),
            (("Boisson", "المشروب", "Drink"), 1, ["boissons"]),
        ],
    ),
    (
        ("Menu famille", "وجبة العائلة", "Family meal"),
        (
            "4 burgers ou tacos, 2 frites, 4 boissons, 2 desserts.",
            "4 برغر أو تاكوس، 2 بطاطس، 4 مشروبات، 2 حلويات.",
            "4 burgers or tacos, 2 fries, 4 drinks, 2 desserts.",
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
# others go to the product gallery. Every dish has a photo, and its text only
# names what the photo shows: change both together.
# fmt: off
PRODUCTS = {
    "burgers": [
        product(("Cheeseburger", "تشيز برغر", "Cheeseburger"),
                ("Steak, cheddar, salade, sauce maison.",
                 "لحم بقري، شيدر، خس، صلصة المطعم.",
                 "Beef patty, cheddar, lettuce, house sauce."),
                "49", addons=BURGER_ADDONS, images=["classic-burger"]),
        product(("Double cheeseburger", "دبل تشيز برغر", "Double cheeseburger"),
                ("Deux steaks, double cheddar, cornichons.",
                 "قطعتا لحم، شيدر مضاعف، مخلل.",
                 "Two beef patties, double cheddar, pickles."),
                "69", sale="59", featured=True, addons=BURGER_ADDONS,
                images=["double-cheese-burger"]),
        product(("Burger poulet", "برغر دجاج", "Chicken burger"),
                ("Poulet pané, chou rouge, mayo harissa.",
                 "دجاج مقرمش، كرنب أحمر، مايونيز بالهريسة.",
                 "Breaded chicken, red cabbage, harissa mayo."),
                "55", featured=True, addons=["cheese", "jalapenos", *SAUCES],
                images=["chicken-crispy"]),
        product(("Burger épicé", "برغر حار", "Spicy burger"),
                ("Deux steaks, cheddar, oignons, poivron rouge, mayo harissa.",
                 "قطعتا لحم، شيدر، بصل، فلفل أحمر، مايونيز بالهريسة.",
                 "Two beef patties, cheddar, onions, red pepper, harissa mayo."),
                "72", addons=BURGER_ADDONS,
                images=["burger-epice"]),
    ],
    "tacos": [
        product(("Tacos poulet", "تاكوس دجاج", "Chicken tacos"),
                ("Poulet, frites, cornichons, sauce fromagère.",
                 "دجاج، بطاطس، مخلل، صلصة جبن.",
                 "Chicken, fries, pickles, cheese sauce."),
                "45", featured=True, variants=SIZES_TACOS, addons=["cheese", *SAUCES],
                images=["tacos-poulet-frites"]),
        product(("Tacos kefta", "تاكوس كفتة", "Kefta tacos"),
                ("Kefta, sauce tomate, fromage, frites.",
                 "كفتة، صلصة طماطم، جبن، بطاطس.",
                 "Kefta, tomato sauce, cheese, fries."),
                "50", variants=SIZES_TACOS, addons=["cheese", *SAUCES],
                images=["tacos-kefta"]),
        product(("Tacos mixte", "تاكوس مختلط", "Mixed tacos"),
                ("Poulet, kefta, tomate, frites, sauce fromagère.",
                 "دجاج، كفتة، طماطم، بطاطس، صلصة جبن.",
                 "Chicken, kefta, tomato, fries, cheese sauce."),
                "58", variants=SIZES_TACOS, addons=["cheese", *SAUCES],
                images=["tacos-mixte"]),
    ],
    "frites": [
        product(("Frites", "بطاطس مقلية", "French fries"),
                ("Pommes de terre fraîches, sel.", "بطاطس طازجة وملح.",
                 "Fresh potatoes, salt."),
                "15", variants=SIZES_FRIES,
                images=["frites-maison"]),
        product(("Frites cheddar", "بطاطس بالشيدر", "Cheddar fries"),
                ("Sauce cheddar, oignons verts.",
                 "صلصة شيدر، بصل أخضر.",
                 "Cheddar sauce, spring onions."),
                "29",
                images=["frites-cheddar"]),
        product(("Tenders de poulet", "تندرز دجاج", "Chicken tenders"),
                ("5 morceaux de poulet pané. Sauce au choix.",
                 "5 قطع دجاج مقرمش. الصلصة حسب اختيارك.",
                 "5 pieces of breaded chicken. Choose your sauce."),
                "39", addons=SAUCES,
                images=["tenders"]),
    ],
    "boissons": [
        product(("Cola", "كولا", "Cola"),
                ("Servi avec des glaçons.", "يُقدّم مع الثلج.", "Served with ice."),
                "10", variants=SIZES_DRINK, images=["cola"]),
        product(("Jus d'orange", "عصير برتقال", "Orange juice"),
                ("Oranges pressées sur place.", "برتقال معصور عندنا.",
                 "Oranges squeezed here."),
                "20", images=["jus-orange"]),
        product(("Thé à la menthe", "أتاي بالنعناع", "Mint tea"),
                ("Thé vert et menthe fraîche.",
                 "شاي أخضر ونعناع طازج.",
                 "Green tea and fresh mint."),
                "15", images=["the-menthe", "the-menthe-2"]),
        product(("Citronnade", "ليموناضة", "Lemonade"),
                ("Citron, menthe, peu de sucre.", "ليمون، نعناع، سكر قليل.",
                 "Lemon, mint, a little sugar."),
                "18",
                images=["citronnade"]),
    ],
    "desserts": [
        product(("Tiramisu", "تيراميسو", "Tiramisu"),
                ("Mascarpone, café, cacao.", "ماسكاربوني، قهوة، كاكاو.",
                 "Mascarpone, coffee, cocoa."),
                "35", images=["tiramisu", "tiramisu-2"]),
        product(("Pâtisseries marocaines", "حلويات مغربية", "Moroccan pastries"),
                ("Gâteaux aux amandes et au miel.",
                 "حلويات باللوز والعسل.",
                 "Almond and honey pastries."),
                "32", images=["patisseries-marocaines"]),
        product(("Cookie", "كوكيز", "Cookie"),
                ("Pépites de chocolat.", "بقطع الشوكولاتة.",
                 "Chocolate chips."),
                "22",
                images=["cookies"]),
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
    ("RESTO20", "Démo : 20 MAD dès 150 MAD", DiscountType.FIXED, D("20"), D("150"), 200),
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
    help = "Load the fictional demo restaurant (demo mode or DEBUG only; idempotent)."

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
                f"RestoFlow demo loaded: {len(CATEGORIES)} categories, {product_count} dishes, "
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
