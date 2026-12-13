#!/bin/sh
# Prepare the database, then start the given command (Gunicorn by default).
set -e
python manage.py migrate --noinput
python manage.py createcachetable
# A brand-new database gets its first owner (and, in demo mode only, the fictional
# demo restaurant). No-op afterwards.
python manage.py load_initial_data
exec "$@"
