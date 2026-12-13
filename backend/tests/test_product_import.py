"""Menu import: preview first, explicit apply, no silent overwrite."""

import io
from decimal import Decimal as D

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from openpyxl import Workbook

from apps.categories.models import Category
from apps.products.models import Product

URL = reverse("admin-product-import")

HEADER = "categorie;nom;nom_ar;description;prix;prix_promo;disponible\n"


def _csv(body: str, header: str = HEADER, encoding: str = "utf-8-sig") -> SimpleUploadedFile:
    return SimpleUploadedFile("menu.csv", (header + body).encode(encoding), "text/csv")


def _post(client, upload, **options):
    return client.post(URL, {"file": upload, **options}, format="multipart")


def test_preview_reports_each_row_and_writes_nothing(owner_client, burger):
    upload = _csv(
        "Burgers;Burger classique;;;55;;oui\n"
        "Burgers;Burger double;برغر مزدوج;Deux steaks;72,50;65;oui\n"
        "Tacos;Tacos poulet;;;45 MAD;;non\n"
    )
    response = _post(owner_client, upload)

    assert response.status_code == 200
    report = response.json()
    assert report["committed"] is False
    assert report["summary"] == {
        "total": 3,
        "create": 2,
        "update": 0,
        "skip": 1,
        "error": 0,
        "new_categories": ["Tacos"],
    }
    lines = {row["name_fr"]: row for row in report["rows"]}
    assert lines["Burger classique"]["action"] == "skip"  # already on the menu
    assert lines["Burger classique"]["existing_id"] == burger.pk
    assert lines["Burger double"] == {
        "line": 3,
        "action": "create",
        "category": "Burgers",
        "name_fr": "Burger double",
        "price": "72.50",
        "sale_price": "65.00",
        "new_category": False,
        "existing_id": None,
        "errors": [],
    }
    assert lines["Tacos poulet"]["new_category"] is True
    assert Product.objects.count() == 1
    assert not Category.objects.filter(name_fr="Tacos").exists()


def test_apply_creates_products_and_missing_categories(owner_client, burger):
    upload = _csv(
        "Burgers;Burger classique;;;55;;oui\n"
        "Burgers;Burger double;برغر مزدوج;Deux steaks;72,50;65;oui\n"
        "Tacos;Tacos poulet;;;45;;non\n"
    )
    response = _post(owner_client, upload, commit="true")

    assert response.status_code == 200
    assert response.json()["committed"] is True
    double = Product.objects.get(name_fr="Burger double")
    assert double.category == burger.category
    assert double.name_ar == "برغر مزدوج"
    assert double.description_fr == "Deux steaks"
    assert (double.price, double.sale_price) == (D("72.50"), D("65.00"))
    assert double.display_order > burger.display_order
    tacos = Product.objects.get(name_fr="Tacos poulet")
    assert tacos.category.name_fr == "Tacos"
    assert tacos.is_available is False
    # The existing dish was left untouched.
    burger.refresh_from_db()
    assert burger.price == D("50.00")


def test_update_existing_is_explicit_and_keeps_empty_cells(owner_client, burger):
    upload = _csv("burgers;BURGER CLASSIQUE;;;55;;\n")
    report = _post(owner_client, upload, update_existing="true").json()
    assert report["rows"][0]["action"] == "update"

    response = _post(
        owner_client,
        _csv("burgers;BURGER CLASSIQUE;;;55;;\n"),
        update_existing="true",
        commit="true",
    )

    assert response.status_code == 200
    burger.refresh_from_db()
    assert burger.price == D("55.00")
    assert burger.name_fr == "Burger classique"  # matching ignores case, keeps the name
    assert burger.name_ar == "برغر كلاسيكي"  # empty cell: current value kept
    assert Product.objects.count() == 1


@pytest.mark.parametrize(
    ("row", "field", "code"),
    [
        (";Sans catégorie;;;30;;\n", "category", "required"),
        ("Burgers;;;;30;;\n", "name_fr", "required"),
        ("Burgers;Gratuit;;;0;;\n", "price", "invalid_price"),
        ("Burgers;Prix texte;;;trente;;\n", "price", "invalid_price"),
        ("Burgers;Trop précis;;;30.555;;\n", "price", "invalid_price"),
        ("Burgers;Promo trop haute;;;30;35;\n", "sale_price", "sale_not_below_price"),
        ("Burgers;Dispo bizarre;;;30;;peut-être\n", "is_available", "invalid_boolean"),
        (f"Burgers;{'x' * 161};;;30;;\n", "name_fr", "too_long"),
    ],
)
def test_invalid_rows_are_reported_with_their_line(owner_client, db, row, field, code):
    report = _post(owner_client, _csv("Burgers;Correct;;;30;;\n" + row)).json()

    assert report["summary"]["error"] == 1
    bad = report["rows"][1]
    assert bad["line"] == 3
    assert bad["action"] == "error"
    assert {"field": field, "code": code} in bad["errors"]


def test_duplicates_inside_the_file_are_errors(owner_client, db):
    report = _post(owner_client, _csv("Tacos;Tacos poulet;;;45;;\nTACOS;tacos  poulet;;;46;;\n"))

    assert report.json()["rows"][1]["errors"] == [{"field": "name_fr", "code": "duplicate_in_file"}]


def test_apply_refuses_a_file_with_errors_and_writes_nothing(owner_client, db):
    upload = _csv("Tacos;Tacos poulet;;;45;;\nTacos;Tacos viande;;;abc;;\n")
    response = _post(owner_client, upload, commit="true")

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "import_has_errors"
    assert not Product.objects.exists()
    assert not Category.objects.exists()


def test_reads_excel_files(owner_client, db):
    workbook = Workbook()
    sheet = workbook.active
    sheet.append(["Category", "Name_FR", "Name_EN", "Price", "Featured"])
    sheet.append(["Boissons", "Thé à la menthe", "Mint tea", 15, "yes"])
    sheet.append([None, None, None, None, None])  # blank rows are ignored
    sheet.append(["Boissons", "Jus d'orange", "Orange juice", 18.5, None])
    buffer = io.BytesIO()
    workbook.save(buffer)
    upload = SimpleUploadedFile("menu.xlsx", buffer.getvalue())

    response = _post(owner_client, upload, commit="true")

    assert response.status_code == 200, response.json()
    tea = Product.objects.get(name_fr="Thé à la menthe")
    assert (tea.name_en, tea.price, tea.is_featured) == ("Mint tea", D("15.00"), True)
    assert Product.objects.get(name_fr="Jus d'orange").price == D("18.50")


def test_reads_windows_excel_csv_with_commas(owner_client, db):
    upload = _csv(
        "Desserts,Crème brûlée,,,32,,\n", header=HEADER.replace(";", ","), encoding="cp1252"
    )
    report = _post(owner_client, upload).json()

    assert report["rows"][0]["name_fr"] == "Crème brûlée"
    assert report["rows"][0]["action"] == "create"


@pytest.mark.parametrize(
    ("upload", "code"),
    [
        (SimpleUploadedFile("menu.pdf", b"%PDF-1.4"), "import_file_type"),
        (SimpleUploadedFile("menu.xlsx", b"not a zip"), "import_unreadable"),
        (SimpleUploadedFile("menu.csv", b"nom;prix\nTacos;45\n"), "import_missing_columns"),
        (SimpleUploadedFile("menu.csv", HEADER.encode()), "import_file_empty"),
        (
            SimpleUploadedFile("menu.csv", (HEADER + "Tacos;T{n};;;45;;\n" * 501).encode()),
            "import_too_many_rows",
        ),
    ],
)
def test_unusable_files_are_refused(owner_client, db, upload, code):
    response = _post(owner_client, upload)

    assert response.status_code == 400
    assert response.json()["error"]["code"] == code


def test_missing_columns_are_named(owner_client, db):
    response = _post(owner_client, SimpleUploadedFile("menu.csv", b"nom;prix\nTacos;45\n"))

    assert response.json()["error"]["details"] == {"columns": ["category"]}


def test_import_requires_staff(api_client, db):
    response = _post(api_client, _csv("Tacos;Tacos poulet;;;45;;\n"))

    assert response.status_code in (401, 403)
