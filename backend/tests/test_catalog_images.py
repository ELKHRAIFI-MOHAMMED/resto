from io import BytesIO

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from apps.core.uploads import optimize_catalog_image
from apps.offers.serializers import AdminOfferSerializer
from apps.products.serializers import AdminProductImageSerializer, AdminProductSerializer
from tests.conftest import make_image


@pytest.mark.parametrize(
    "serializer", [AdminProductSerializer, AdminProductImageSerializer, AdminOfferSerializer]
)
def test_dashboard_compresses_catalog_photos(serializer):
    original = make_image(size=(1600, 800))
    form = serializer(data={"image": original}, partial=True)
    assert form.is_valid(), form.errors
    result = form.validated_data["image"]
    assert result.size < original.size
    assert result.content_type == "image/webp"
    assert result.name.endswith(".webp")
    with Image.open(result) as photo:
        assert photo.format == "WEBP"
        assert photo.size == (1024, 512)


@pytest.mark.parametrize("serializer", [AdminProductSerializer, AdminOfferSerializer])
def test_dashboard_can_still_clear_image(serializer):
    form = serializer(data={"image": None}, partial=True)
    assert form.is_valid(), form.errors
    assert form.validated_data["image"] == ""


def test_preserves_transparency_and_applies_camera_rotation():
    buffer = BytesIO()
    exif = Image.Exif()
    exif[274] = 6
    Image.new("RGBA", (1200, 600), (32, 45, 91, 128)).save(buffer, "PNG", exif=exif)
    result = optimize_catalog_image(SimpleUploadedFile("photo.png", buffer.getvalue()))
    with Image.open(result) as photo:
        assert photo.size == (512, 1024)
        assert photo.getpixel((0, 0))[3] == 128


def test_small_webp_is_returned_unchanged_and_rewound():
    original = make_image("photo.webp", fmt="WEBP")
    data = original.read()
    result = optimize_catalog_image(original)
    assert result is original
    assert result.read() == data
