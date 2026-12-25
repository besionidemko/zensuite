#!/bin/sh
# Fills in the addresses that differ between environments, then starts nginx.
set -eu
: "${STORAGE_ORIGIN:?Set it to the origin of STORAGE_PUBLIC_URL, such as https://files.example.com}"
envsubst '$API_ADDRESS' < /etc/nginx/nginx.conf.template > /tmp/nginx.conf
envsubst '$STORAGE_ORIGIN' < /etc/nginx/security-headers.conf.template > /tmp/security-headers.conf
exec nginx -e /dev/stderr -c /tmp/nginx.conf
