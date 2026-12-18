"""Settings used by the pytest suite (still runs against PostgreSQL)."""

import os
import tempfile
from pathlib import Path

# Allow the suite to run in CI without a .env file.
os.environ.setdefault("DJANGO_SECRET_KEY", "test-only-insecure-secret-key")

from .base import *  # noqa: F403

DEBUG = False

# Fast hashing keeps auth tests quick; never use this outside tests.
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

# Uploaded files from tests never touch the real media folder.
MEDIA_ROOT = Path(tempfile.mkdtemp(prefix="restoflow-test-media-"))
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}

EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"

# Throttling stores its counters in the cache. A dummy cache keeps rate limits
# from leaking between tests; throttle tests switch to a real cache explicitly.
CACHES = {"default": {"BACKEND": "django.core.cache.backends.dummy.DummyCache"}}
