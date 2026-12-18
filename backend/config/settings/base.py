"""
Base settings shared by every environment.

All environment-specific values are read from environment variables (or the
repository-level `.env` file in development). Nothing secret is hardcoded here.
"""

import os
from pathlib import Path

import environ
from django.utils.translation import gettext_lazy as _

from config.database_url import database_from_url

# backend/
BASE_DIR = Path(__file__).resolve().parent.parent.parent
# Repository root (holds the shared .env file)
ROOT_DIR = BASE_DIR.parent

env = environ.Env()
_env_file = Path(os.environ.get("DJANGO_ENV_FILE") or ROOT_DIR / ".env")
if not _env_file.is_absolute():
    _env_file = ROOT_DIR / _env_file
if _env_file.exists():
    # Real environment variables always take precedence over the file.
    environ.Env.read_env(_env_file)

# ---------------------------------------------------------------------------
# Core
# ---------------------------------------------------------------------------
SECRET_KEY = env.str("DJANGO_SECRET_KEY")
DEBUG = env.bool("DJANGO_DEBUG", default=False)
ALLOWED_HOSTS = env.list("DJANGO_ALLOWED_HOSTS", default=["localhost", "127.0.0.1"])

DJANGO_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
]
THIRD_PARTY_APPS = [
    "corsheaders",
    "rest_framework",
    "django_filters",
    "drf_spectacular",
]
LOCAL_APPS = [
    "apps.core",
    "apps.accounts",
    "apps.restaurant",
    "apps.categories",
    "apps.products",
    "apps.delivery",
    "apps.offers",
    "apps.coupons",
    "apps.orders",
]
INSTALLED_APPS = DJANGO_APPS + THIRD_PARTY_APPS + LOCAL_APPS

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.locale.LocaleMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# Public address of the site (used for absolute URLs in sitemap.xml and robots.txt).
PUBLIC_SITE_URL = env.str("PUBLIC_SITE_URL", default="http://localhost:5173")

# Django's own admin lives under a configurable path so that /admin/* stays
# free for the React administration dashboard.
DJANGO_ADMIN_URL = env.str("DJANGO_ADMIN_URL", default="django-admin/")

# First owner account, created with the initial data on a brand-new database
# (see apps/core/bootstrap.py). Leave empty to create it by hand instead.
INITIAL_OWNER_EMAIL = env.str("INITIAL_OWNER_EMAIL", default="")
INITIAL_OWNER_PASSWORD = env.str("INITIAL_OWNER_PASSWORD", default="")

# ---------------------------------------------------------------------------
# Database (PostgreSQL)
# ---------------------------------------------------------------------------
# Share the same URL parser locally and on Vercel: Supabase URLs may contain
# client-only query parameters which psycopg must not receive.
_database_url = env.str("DATABASE_URL", default="") or env.str("POSTGRES_URL", default="")
if _database_url:
    DATABASES = {"default": database_from_url(_database_url)}
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": env.str("POSTGRES_DB", default="restoflow"),
            "USER": env.str("POSTGRES_USER", default="restoflow"),
            "PASSWORD": env.str("POSTGRES_PASSWORD", default=""),
            # 127.0.0.1 rather than "localhost": on Windows the latter resolves to
            # ::1 first, which stalls when Docker only publishes on IPv4.
            "HOST": env.str("POSTGRES_HOST", default="127.0.0.1"),
            "PORT": env.str("POSTGRES_PORT", default="5432"),
        }
    }
DATABASES["default"]["CONN_MAX_AGE"] = env.int("DB_CONN_MAX_AGE", default=60)
DATABASES["default"]["CONN_HEALTH_CHECKS"] = True
DATABASES["default"].setdefault("OPTIONS", {})["connect_timeout"] = 5

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ---------------------------------------------------------------------------
# Authentication
# ---------------------------------------------------------------------------
AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 10},
    },
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# ---------------------------------------------------------------------------
# Internationalization
# ---------------------------------------------------------------------------
LANGUAGE_CODE = "fr"
LANGUAGES = [
    ("fr", _("French")),
    ("ar", _("Arabic")),
    ("en", _("English")),
]
TIME_ZONE = "Africa/Casablanca"
USE_I18N = True
USE_TZ = True

# ---------------------------------------------------------------------------
# Demo or production
# ---------------------------------------------------------------------------
# "production": a real restaurant. "demo": the fictional showcase used to
# present RestoFlow: the site says so, search engines are kept out, and
# orders are never handed off to a real WhatsApp line.
RESTOFLOW_MODE = env.str("RESTOFLOW_MODE", default="production").strip().lower()
if RESTOFLOW_MODE not in ("production", "demo"):
    from django.core.exceptions import ImproperlyConfigured

    raise ImproperlyConfigured("RESTOFLOW_MODE must be 'production' or 'demo'.")
DEMO_MODE = RESTOFLOW_MODE == "demo"

# ---------------------------------------------------------------------------
# Ordering
# ---------------------------------------------------------------------------
ORDER_REFERENCE_PREFIX = env.str("ORDER_REFERENCE_PREFIX", default="RF")
ORDER_MAX_LINES = 50  # distinct cart lines per order
ORDER_MAX_ITEM_QUANTITY = 50  # units per cart line

# ---------------------------------------------------------------------------
# Static & media files
# ---------------------------------------------------------------------------
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = Path(env.str("DJANGO_MEDIA_ROOT", default=str(BASE_DIR / "media")))

# The database stores media paths, so local access to a hosted database must
# resolve those paths through the same storage backend as the deployed app.
SUPABASE_URL = env.str("SUPABASE_URL", default="")
SUPABASE_SERVICE_KEY = env.str("SUPABASE_SERVICE_ROLE_KEY", default="") or env.str(
    "SUPABASE_SECRET_KEY", default=""
)
SUPABASE_STORAGE_BUCKET = env.str("SUPABASE_STORAGE_BUCKET", default="media")
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}
if SUPABASE_URL and SUPABASE_SERVICE_KEY:
    STORAGES["default"] = {"BACKEND": "apps.core.storage.SupabaseStorage"}

# Upload limits (image validation itself lives with the models in Phase 2).
MAX_IMAGE_UPLOAD_SIZE = env.int("MAX_IMAGE_UPLOAD_SIZE", default=4 * 1024 * 1024)
DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024

# ---------------------------------------------------------------------------
# Security (hardened further in production.py)
# ---------------------------------------------------------------------------
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_AGE = 60 * 60 * 12  # 12 hours
# The SPA must read the CSRF cookie to send it back in the X-CSRFToken header.
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SAMESITE = "Lax"
CSRF_TRUSTED_ORIGINS = env.list("CSRF_TRUSTED_ORIGINS", default=[])
X_FRAME_OPTIONS = "DENY"
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"

# CORS is only needed when the frontend is served from another origin.
# In development the Vite proxy keeps everything same-origin.
CORS_ALLOWED_ORIGINS = env.list("CORS_ALLOWED_ORIGINS", default=[])
CORS_ALLOW_CREDENTIALS = True
CORS_URLS_REGEX = r"^/api/.*$"

# ---------------------------------------------------------------------------
# Django REST Framework
# ---------------------------------------------------------------------------
REST_FRAMEWORK = {
    # Session auth (HttpOnly cookie + CSRF) for the admin SPA: no token is
    # ever stored in JavaScript-accessible storage.
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
    ],
    # Deny by default; public endpoints opt in explicitly with AllowAny.
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],
    "DEFAULT_PARSER_CLASSES": [
        "rest_framework.parsers.JSONParser",
        "rest_framework.parsers.MultiPartParser",
        "rest_framework.parsers.FormParser",
    ],
    "DEFAULT_PAGINATION_CLASS": "apps.core.pagination.StandardPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "apps.core.exceptions.api_exception_handler",
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": env.str("THROTTLE_ANON", default="120/minute"),
        "user": env.str("THROTTLE_USER", default="1000/minute"),
        # Scoped rates used by sensitive endpoints (Phase 2).
        "orders": env.str("THROTTLE_ORDERS", default="10/minute"),
        "login": env.str("THROTTLE_LOGIN", default="5/minute"),
    },
    "TEST_REQUEST_DEFAULT_FORMAT": "json",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "RestoFlow API",
    "DESCRIPTION": (
        "REST API for the RestoFlow restaurant ordering platform: public catalog, "
        "order creation with WhatsApp hand-off, and the administration dashboard."
    ),
    "VERSION": "0.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "SCHEMA_PATH_PREFIX": r"/api/",
}

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "simple": {"format": "{asctime} {levelname} {name}: {message}", "style": "{"},
    },
    "handlers": {
        "console": {"class": "logging.StreamHandler", "formatter": "simple"},
    },
    "root": {"handlers": ["console"], "level": env.str("DJANGO_LOG_LEVEL", default="INFO")},
    "loggers": {
        "django.db.backends": {"level": "WARNING"},
    },
}
