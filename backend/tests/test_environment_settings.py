"""Database and media configuration without contacting PostgreSQL or Storage."""

import json
import os
import subprocess
import sys
from pathlib import Path

import pytest


def read_settings(module="development", **overrides):
    env = {
        **os.environ,
        "DJANGO_SECRET_KEY": "test-settings-only-" + "x" * 64,
        "DJANGO_ALLOWED_HOSTS": "localhost,127.0.0.1",
        "DJANGO_ADMIN_URL": "django-admin/",
        "DJANGO_ENV_FILE": str(Path(__file__).parent / "nonexistent-test.env"),
        "DATABASE_URL": "",
        "POSTGRES_URL": "",
        "SUPABASE_URL": "",
        "SUPABASE_SERVICE_ROLE_KEY": "",
        "SUPABASE_SECRET_KEY": "",
        "SUPABASE_STORAGE_BUCKET": "media",
        "DB_CONN_MAX_AGE": "0",
        **overrides,
    }
    script = f"""
import importlib, json
settings = importlib.import_module('config.settings.{module}')
database = settings.DATABASES['default']
print(json.dumps({{
    'host': database['HOST'],
    'options': database['OPTIONS'],
    'no_cursors': database.get('DISABLE_SERVER_SIDE_CURSORS', False),
    'storage': settings.STORAGES['default']['BACKEND'],
}}))
"""
    result = subprocess.run(
        [sys.executable, "-c", script], env=env, capture_output=True, text=True, check=True
    )
    return json.loads(result.stdout)


def test_local_settings_accept_supabase_integration_url():
    result = read_settings(
        POSTGRES_URL="postgres://test:fake@pooler.example:6543/postgres"
        "?sslmode=require&supa=base-pooler.x&pgbouncer=true"
    )
    assert result["host"] == "pooler.example"
    assert result["options"] == {"sslmode": "require", "connect_timeout": 5}
    assert result["no_cursors"] is True


def test_explicit_database_url_wins_over_integration_url():
    result = read_settings(
        DATABASE_URL="postgres://test:fake@explicit.example:5432/postgres?sslmode=require",
        POSTGRES_URL="postgres://test:fake@ignored.example:6543/postgres",
    )
    assert result["host"] == "explicit.example"
    assert result["no_cursors"] is False


@pytest.mark.parametrize("module", ["development", "production", "vercel"])
def test_hosted_media_resolves_consistently_in_every_environment(module):
    result = read_settings(
        module,
        POSTGRES_URL="postgres://test:fake@pooler.example:6543/postgres",
        SUPABASE_URL="https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY="fake-test-key",
    )
    assert result["storage"] == "apps.core.storage.SupabaseStorage"


def test_media_stays_local_without_a_service_key():
    result = read_settings(SUPABASE_URL="https://example.supabase.co")
    assert result["storage"] == "django.core.files.storage.FileSystemStorage"


def test_suite_never_uses_the_real_storage_bucket():
    result = read_settings(
        "test",
        SUPABASE_URL="https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY="fake-test-key",
    )
    assert result["storage"] == "django.core.files.storage.FileSystemStorage"


def test_explicit_env_file_is_loaded_and_process_values_take_precedence(tmp_path):
    env_file = tmp_path / "selected.env"
    env_file.write_text(
        "POSTGRES_HOST=from-file.example\nPOSTGRES_DB=example\n", encoding="utf-8"
    )
    # The inherited local POSTGRES_HOST is removed for the file-only case.
    saved = os.environ.pop("POSTGRES_HOST", None)
    try:
        result = read_settings(DJANGO_ENV_FILE=str(env_file))
        assert result["host"] == "from-file.example"
        result = read_settings(DJANGO_ENV_FILE=str(env_file), POSTGRES_HOST="from-process.example")
        assert result["host"] == "from-process.example"
    finally:
        if saved is not None:
            os.environ["POSTGRES_HOST"] = saved
