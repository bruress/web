#!/bin/sh
set -eu

case "${APP_ENV:-}" in
    dev|test|prod) ;;
    *) echo 'APP_ENV must be dev, test or prod' >&2; exit 1 ;;
esac
case "${APP_KEY:-}" in
    *[!0-9a-fA-F]*) echo 'APP_KEY must be hexadecimal' >&2; exit 1 ;;
esac
if [ "${#APP_KEY}" -ne 64 ]; then
    echo 'APP_KEY must contain 64 hexadecimal characters' >&2
    exit 1
fi

printf 'export APP_ENV=%s\nexport APP_KEY=%s\n' "$APP_ENV" "$APP_KEY" > /run/kanban-cron.env
chmod 0600 /run/kanban-cron.env

# The first setup writes this ignored file after Composer dependencies are installed.
while [ ! -f /var/www/html/config/local.php ]; do
    sleep 2
done

exec cron -f
