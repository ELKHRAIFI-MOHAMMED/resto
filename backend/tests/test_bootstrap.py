"""Automatic database preparation for deployments without a release step."""

import pytest
from django.core.management import call_command

from apps.accounts.models import User
from apps.categories.models import Category
from apps.core import bootstrap
from apps.delivery.models import Courier, DeliveryZone
from apps.offers.models import Offer
from apps.orders.models import Order
from apps.products.models import Product
from apps.restaurant.models import Restaurant

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def short_demo_history(monkeypatch):
    """Two days of fictional orders are enough here (a month takes a while)."""
    from apps.core.management.commands import seed_demo_orders

    monkeypatch.setattr(seed_demo_orders, "DEFAULT_DAYS", 2)


@pytest.fixture
def owner_settings(settings):
    settings.INITIAL_OWNER_EMAIL = "patron@example.com"
    settings.INITIAL_OWNER_PASSWORD = "a-long-initial-password"
    return settings


def test_production_site_starts_empty_with_its_owner(owner_settings):
    owner_settings.DEMO_MODE = False
    assert bootstrap.load_initial_data(images=False) is True

    # No fictional dish, zone, placeholder phone or demo account.
    assert not Category.objects.exists()
    assert not Product.objects.exists()
    assert not Offer.objects.exists()
    assert not DeliveryZone.objects.exists()
    assert not Order.objects.exists()
    assert Restaurant.load().whatsapp_number == ""
    owner = User.objects.get()
    assert (owner.email, owner.role, owner.is_superuser) == ("patron@example.com", "owner", True)
    assert owner.check_password("a-long-initial-password")


def test_production_site_without_owner_settings_loads_nothing(settings):
    settings.DEMO_MODE = False
    settings.INITIAL_OWNER_EMAIL = ""
    settings.INITIAL_OWNER_PASSWORD = ""

    assert bootstrap.load_initial_data(images=False) is False
    assert not User.objects.exists()
    assert not Product.objects.exists()


def test_demo_site_gets_the_fictional_restaurant(owner_settings):
    owner_settings.DEMO_MODE = True
    assert bootstrap.load_initial_data(images=False) is True

    assert Restaurant.load().name == "Derb Smash"
    assert Category.objects.count() == 5
    assert Product.objects.count() == 17
    assert Offer.objects.count() == 3
    assert DeliveryZone.objects.count() == 5
    assert Restaurant.load().opening_hours.count() == 14
    assert Order.objects.filter(customer_name__endswith="(démo)").exists()
    # Demo couriers have a public password: never created this way
    assert not Courier.objects.exists()
    assert User.objects.get().email == "patron@example.com"


def test_initial_data_is_never_loaded_twice(owner_settings):
    owner_settings.DEMO_MODE = True
    bootstrap.load_initial_data(images=False)
    Product.objects.all().delete()  # the restaurant emptied its menu on purpose

    assert bootstrap.load_initial_data(images=False) is False
    assert not Product.objects.exists()


def test_existing_accounts_or_menu_are_left_alone(category):
    assert bootstrap.database_is_untouched() is False
    assert bootstrap.load_initial_data(images=False) is False
    assert Product.objects.count() == 0


def test_demo_site_without_owner_settings_creates_no_account(settings):
    settings.DEMO_MODE = True
    settings.INITIAL_OWNER_EMAIL = ""
    settings.INITIAL_OWNER_PASSWORD = ""

    bootstrap.load_initial_data(images=False)

    assert not User.objects.exists()
    assert Product.objects.count() == 17


def test_bootstrap_on_a_migrated_untouched_database(owner_settings, tmp_path):
    owner_settings.DEMO_MODE = True
    owner_settings.MEDIA_ROOT = tmp_path  # the demo photos are copied here

    assert bootstrap.pending_migrations() == []
    assert bootstrap.bootstrap_database() == ["loaded the initial data"]
    assert Product.objects.exclude(image="").count() > 0

    # Next cold starts: nothing to do
    assert bootstrap.needs_bootstrap() is False
    assert bootstrap.bootstrap_database() == []


def test_a_failed_bootstrap_never_stops_the_app(monkeypatch, caplog):
    def broken(using="default"):
        raise RuntimeError("database unreachable")

    monkeypatch.setattr(bootstrap, "bootstrap_database", broken)

    bootstrap.bootstrap_on_startup()

    assert "Database bootstrap failed" in caplog.text


def test_serverless_app_bootstraps_when_enabled(settings, monkeypatch):
    from config import serverless

    calls = []
    monkeypatch.setattr(bootstrap, "bootstrap_on_startup", lambda: calls.append(1))

    settings.AUTO_BOOTSTRAP_DATABASE = False
    serverless.build_app()
    settings.AUTO_BOOTSTRAP_DATABASE = True
    serverless.build_app()

    assert calls == [1]


def test_load_initial_data_command(owner_settings, capsys):
    call_command("load_initial_data", "--no-images")
    call_command("load_initial_data", "--no-images")

    output = capsys.readouterr().out
    assert "Initial data loaded." in output
    assert "Nothing loaded" in output
