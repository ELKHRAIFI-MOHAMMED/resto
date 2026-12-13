"""Restaurant branding, homepage content and the demo/production switch."""

import pytest
from django.db import IntegrityError, transaction
from django.test import override_settings

from apps.core.colors import contrast_ratio, is_hex_color
from apps.restaurant.models import Restaurant

from .conftest import make_image

pytestmark = pytest.mark.django_db


def test_public_profile_exposes_translated_branding(api_client, restaurant):
    restaurant.hero_title_fr = "Le smash du quartier"
    restaurant.hero_title_ar = "سماش الحي"
    restaurant.announcement_fr = "Livraison offerte dès 150 MAD"
    restaurant.tagline_fr = "Street food"
    restaurant.save()

    data = api_client.get("/api/restaurant/", HTTP_ACCEPT_LANGUAGE="ar").json()
    assert data["hero_title"] == "سماش الحي"
    # Empty translations fall back to French.
    assert data["announcement"] == "Livraison offerte dès 150 MAD"
    assert data["primary_color"] == "#2340D8"
    assert data["secondary_color"] == "#FFC21A"
    assert data["demo_mode"] is False
    assert "hero_title_fr" not in data  # the public API only serves the active language


def test_owner_updates_branding_and_colours_are_normalised(owner_client, restaurant):
    response = owner_client.patch(
        "/api/admin/settings/",
        {
            "primary_color": "#1a2b3c",
            "hero_title_fr": "Nouveau titre",
            "hero_subtitle_en": "New subtitle",
            "delivery_time_minutes": 35,
        },
        format="json",
    )
    assert response.status_code == 200, response.json()
    restaurant.refresh_from_db()
    assert restaurant.primary_color == "#1A2B3C"
    assert restaurant.hero_title_fr == "Nouveau titre"
    assert restaurant.delivery_time_minutes == 35


@pytest.mark.parametrize(
    "value",
    ["red", "#12345", "#1234567", "#12G456", "#fff", "#000000;background:url(x)", ""],
)
def test_unsafe_or_malformed_colours_are_rejected(owner_client, restaurant, value):
    response = owner_client.patch("/api/admin/settings/", {"accent_color": value}, format="json")
    assert response.status_code == 400
    assert "accent_color" in response.json()["error"]["details"]


def test_database_rejects_malformed_colours(restaurant):
    with pytest.raises(IntegrityError), transaction.atomic():
        Restaurant.objects.filter(pk=restaurant.pk).update(primary_color="blue")


def test_hero_images_upload_and_clear(owner_client, restaurant):
    response = owner_client.patch(
        "/api/admin/settings/",
        {"hero_image": make_image("hero.png"), "favicon": make_image("icon.png")},
        format="multipart",
    )
    assert response.status_code == 200, response.json()
    restaurant.refresh_from_db()
    assert restaurant.hero_image.name.startswith("restaurant/")
    assert restaurant.favicon

    response = owner_client.patch("/api/admin/settings/", {"hero_image": None}, format="json")
    assert response.status_code == 200
    restaurant.refresh_from_db()
    assert not restaurant.hero_image
    assert restaurant.favicon  # untouched


def test_branding_is_owner_only(manager_client, restaurant):
    response = manager_client.patch(
        "/api/admin/settings/", {"hero_title_fr": "Piraté"}, format="json"
    )
    assert response.status_code == 403


def test_hex_helpers():
    assert is_hex_color("#2340D8")
    assert not is_hex_color("2340D8")
    assert contrast_ratio("#000000", "#FFFFFF") == pytest.approx(21, rel=1e-3)


@override_settings(DEMO_MODE=True)
def test_demo_mode_is_announced_and_never_indexed(api_client, restaurant):
    assert api_client.get("/api/restaurant/").json()["demo_mode"] is True
    robots = api_client.get("/robots.txt").content.decode()
    assert robots == "User-agent: *\nDisallow: /\n"


def test_production_robots_keep_the_public_menu_indexable(api_client, restaurant):
    robots = api_client.get("/robots.txt").content.decode()
    assert "Disallow: /admin" in robots
    assert "Disallow: /\n" not in robots
