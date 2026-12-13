"""
Menu import from a CSV or Excel (.xlsx) file.

Two steps, same code path: a preview reports what each row would do, then an
explicit apply writes everything in one transaction, or nothing when a row
still has an error. Existing dishes (same name in the same category) are
skipped unless the owner asks to update them, and even then an empty cell
keeps the current value: nothing is overwritten silently.
"""

from __future__ import annotations

import csv
import io
import re
from dataclasses import dataclass, field
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Max
from django.utils.translation import gettext as _

from apps.categories.models import Category
from apps.core.exceptions import BusinessRuleError
from apps.core.money import quantize

from .models import Product

MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_ROWS = 500
MAX_PRICE = Decimal("99999.99")

# Accepted headers (compared without case, accents or spaces) → field.
HEADER_ALIASES = {
    "category": ["category", "categorie", "categorie_fr", "rubrique"],
    "name_fr": ["name_fr", "name", "nom", "nom_fr", "produit", "plat"],
    "name_ar": ["name_ar", "nom_ar"],
    "name_en": ["name_en", "nom_en"],
    "description_fr": ["description_fr", "description"],
    "description_ar": ["description_ar"],
    "description_en": ["description_en"],
    "price": ["price", "prix"],
    "sale_price": ["sale_price", "prix_promo", "promo"],
    "is_available": ["is_available", "available", "disponible"],
    "is_featured": ["is_featured", "featured", "vedette", "mis_en_avant"],
}
REQUIRED_COLUMNS = ["category", "name_fr", "price"]
MAX_LENGTHS = {
    "category": 120,
    "name_fr": 160,
    "name_ar": 160,
    "name_en": 160,
    "description_fr": 2000,
    "description_ar": 2000,
    "description_en": 2000,
}
TEXT_FIELDS = ["name_ar", "name_en", "description_fr", "description_ar", "description_en"]
TRUE_WORDS = {"1", "true", "yes", "y", "oui", "o", "vrai", "x", "نعم"}
FALSE_WORDS = {"0", "false", "no", "n", "non", "faux", "لا"}

_ACCENTS = str.maketrans("àâäéèêëîïôöùûüç", "aaaeeeeiioouuuc")


def _header_key(value) -> str:
    text = str(value or "").strip().lower().translate(_ACCENTS)
    return re.sub(r"[\s\-]+", "_", text)


def _clean(value) -> str:
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    return re.sub(r"\s+", " ", str(value)).strip()


def _key(category: str, name: str) -> tuple[str, str]:
    return (category.casefold(), name.casefold())


@dataclass
class Row:
    line: int
    values: dict[str, str]
    action: str = "create"
    errors: list[dict] = field(default_factory=list)
    price: Decimal | None = None
    sale_price: Decimal | None = None
    is_available: bool | None = None
    is_featured: bool | None = None
    existing: Product | None = None
    new_category: bool = False

    def error(self, field_name: str, code: str):
        self.errors.append({"field": field_name, "code": code})
        self.action = "error"

    def as_dict(self) -> dict:
        def money(value):
            return f"{value:.2f}" if value is not None else None

        return {
            "line": self.line,
            "action": self.action,
            "category": self.values.get("category", ""),
            "name_fr": self.values.get("name_fr", ""),
            "price": money(self.price),
            "sale_price": money(self.sale_price),
            "new_category": self.new_category,
            "existing_id": self.existing.pk if self.existing else None,
            "errors": self.errors,
        }


# --- Reading -------------------------------------------------------------------


def _read_csv(data: bytes) -> list[list]:
    for encoding in ("utf-8-sig", "cp1252"):
        try:
            text = data.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:  # pragma: no cover - cp1252 decodes nearly anything
        raise BusinessRuleError("import_unreadable", _("The file could not be read."))
    try:
        dialect = csv.Sniffer().sniff(text[:4096], delimiters=";,\t")
    except csv.Error:
        dialect = csv.excel
    return list(csv.reader(io.StringIO(text), dialect))


def _read_xlsx(data: bytes) -> list[list]:
    from openpyxl import load_workbook

    try:
        workbook = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    except Exception as error:  # corrupt or not really an xlsx
        raise BusinessRuleError("import_unreadable", _("The file could not be read.")) from error
    try:
        sheet = workbook.worksheets[0]
        rows = []
        for row in sheet.iter_rows(values_only=True):
            rows.append(list(row))
            if len(rows) > MAX_ROWS + 1:
                break
        return rows
    finally:
        workbook.close()


def read_table(filename: str, data: bytes) -> list[list]:
    if not data:
        raise BusinessRuleError("import_file_empty", _("The file is empty."))
    if len(data) > MAX_FILE_BYTES:
        raise BusinessRuleError(
            "import_file_too_large",
            _("The file is too large."),
            {"max_bytes": MAX_FILE_BYTES},
        )
    name = filename.lower()
    if name.endswith(".csv"):
        return _read_csv(data)
    if name.endswith(".xlsx"):
        return _read_xlsx(data)
    raise BusinessRuleError("import_file_type", _("Use a .csv or .xlsx file."))


# --- Validation ------------------------------------------------------------------


def _parse_money(raw: str) -> Decimal | None:
    text = re.sub(r"(?i)(mad|dhs?|د\.م\.?|\s|\u00a0)", "", raw).replace(",", ".")
    try:
        value = Decimal(text)
    except InvalidOperation:
        return None
    if not value.is_finite() or value.as_tuple().exponent < -2:
        return None
    return quantize(value)


def _parse_bool(raw: str) -> bool | None:
    word = raw.casefold()
    if word in TRUE_WORDS:
        return True
    if word in FALSE_WORDS:
        return False
    return None


def _map_columns(header: list) -> tuple[dict[str, int], list[str]]:
    lookup = {alias: name for name, aliases in HEADER_ALIASES.items() for alias in aliases}
    columns: dict[str, int] = {}
    ignored = []
    for index, cell in enumerate(header):
        key = _header_key(cell)
        if not key:
            continue
        name = lookup.get(key)
        if name and name not in columns:
            columns[name] = index
        else:
            ignored.append(_clean(cell))
    return columns, ignored


def _validate(row: Row, update_existing: bool, categories: dict, products: dict, seen: set):
    values = row.values
    for name in REQUIRED_COLUMNS:
        if not values.get(name):
            row.error(name, "required")
    for name, limit in MAX_LENGTHS.items():
        if len(values.get(name, "")) > limit:
            row.error(name, "too_long")

    if values.get("price"):
        row.price = _parse_money(values["price"])
        if row.price is None or row.price <= 0 or row.price > MAX_PRICE:
            row.price = None
            row.error("price", "invalid_price")
    if values.get("sale_price"):
        row.sale_price = _parse_money(values["sale_price"])
        if row.sale_price is None or row.sale_price < 0:
            row.sale_price = None
            row.error("sale_price", "invalid_price")
        elif row.price is not None and row.sale_price >= row.price:
            row.error("sale_price", "sale_not_below_price")
    for name in ("is_available", "is_featured"):
        if values.get(name):
            parsed = _parse_bool(values[name])
            if parsed is None:
                row.error(name, "invalid_boolean")
            setattr(row, name, parsed)

    category, name = values.get("category", ""), values.get("name_fr", "")
    if not (category and name):
        return
    key = _key(category, name)
    if key in seen:
        row.error("name_fr", "duplicate_in_file")
        return
    seen.add(key)
    row.new_category = category.casefold() not in categories
    row.existing = products.get(key)
    if row.errors:
        return
    if row.existing:
        row.action = "update" if update_existing else "skip"


def analyse(filename: str, data: bytes, *, update_existing: bool = False) -> dict:
    table = read_table(filename, data)
    rows_in = [row for row in table if any(_clean(cell) for cell in row)]
    if not rows_in:
        raise BusinessRuleError("import_file_empty", _("The file is empty."))
    columns, ignored = _map_columns(rows_in[0])
    missing = [name for name in REQUIRED_COLUMNS if name not in columns]
    if missing:
        raise BusinessRuleError(
            "import_missing_columns",
            _("Some required columns are missing."),
            {"columns": missing},
        )
    body = rows_in[1:]
    if not body:
        raise BusinessRuleError("import_file_empty", _("The file is empty."))
    if len(body) > MAX_ROWS:
        raise BusinessRuleError(
            "import_too_many_rows", _("The file has too many rows."), {"max_rows": MAX_ROWS}
        )

    categories = {category.name_fr.casefold(): category for category in Category.objects.all()}
    products = {
        _key(product.category.name_fr, product.name_fr): product
        for product in Product.objects.select_related("category")
    }
    seen: set = set()
    rows: list[Row] = []
    # Line numbers as in a spreadsheet: the header is line 1.
    line_of = {id(row): index + 1 for index, row in enumerate(table)}
    for raw in body:
        values = {
            name: _clean(raw[index]) if index < len(raw) else "" for name, index in columns.items()
        }
        row = Row(line=line_of[id(raw)], values=values)
        _validate(row, update_existing, categories, products, seen)
        rows.append(row)

    counts = dict.fromkeys(("create", "update", "skip", "error"), 0)
    for row in rows:
        counts[row.action] += 1
    new_categories = sorted(
        {row.values["category"] for row in rows if row.new_category and row.action != "error"},
        key=str.casefold,
    )
    return {
        "columns": list(columns),
        "ignored_columns": ignored,
        "update_existing": update_existing,
        "summary": {"total": len(rows), **counts, "new_categories": new_categories},
        "rows": [row.as_dict() for row in rows],
        "_rows": rows,
    }


# --- Applying ----------------------------------------------------------------------


def apply_import(filename: str, data: bytes, *, update_existing: bool = False) -> dict:
    report = analyse(filename, data, update_existing=update_existing)
    rows: list[Row] = report.pop("_rows")
    if report["summary"]["error"]:
        raise BusinessRuleError(
            "import_has_errors",
            _("Fix the rows with errors before importing."),
            {"errors": report["summary"]["error"]},
        )

    with transaction.atomic():
        categories = {
            category.name_fr.casefold(): category
            for category in Category.objects.select_for_update()
        }
        next_category_order = (Category.objects.aggregate(top=Max("display_order"))["top"] or 0) + 1
        next_order: dict[int, int] = {}
        for row in rows:
            if row.action == "skip":
                continue
            values = row.values
            category = categories.get(values["category"].casefold())
            if category is None:
                category = Category.objects.create(
                    name_fr=values["category"], display_order=next_category_order
                )
                next_category_order += 1
                categories[category.name_fr.casefold()] = category

            if row.action == "update":
                product = Product.objects.select_for_update().get(pk=row.existing.pk)
                product.price = row.price
                if row.sale_price is not None:
                    product.sale_price = row.sale_price
                if product.sale_price is not None and product.sale_price >= product.price:
                    product.sale_price = None  # an old promotion above the new price ends
                for name in TEXT_FIELDS:
                    if values.get(name):
                        setattr(product, name, values[name])
                for name in ("is_available", "is_featured"):
                    if getattr(row, name) is not None:
                        setattr(product, name, getattr(row, name))
                product.save()
                continue

            if category.pk not in next_order:
                top = category.products.aggregate(top=Max("display_order"))["top"]
                next_order[category.pk] = (top or 0) + 1
            Product.objects.create(
                category=category,
                name_fr=values["name_fr"],
                price=row.price,
                sale_price=row.sale_price,
                is_available=True if row.is_available is None else row.is_available,
                is_featured=bool(row.is_featured),
                display_order=next_order[category.pk],
                **{name: values.get(name, "") for name in TEXT_FIELDS},
            )
            next_order[category.pk] += 1

    report["committed"] = True
    return report


def preview_import(filename: str, data: bytes, *, update_existing: bool = False) -> dict:
    report = analyse(filename, data, update_existing=update_existing)
    report.pop("_rows")
    report["committed"] = False
    return report
