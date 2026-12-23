#!/bin/sh
set -eu

runtime=/run/divinedance/school
export DIVINEDANCE_MEDIA_DIR=/var/www-school
export DIVINEDANCE_SCHOOL_RUNTIME="$runtime"

node /opt/divinedance/school-runtime.mjs &
worker=$!
attempts=0
while [ ! -s "$runtime/current/school/index.html" ] || [ ! -s "$runtime/current/gallery/index.html" ] || [ ! -s "$runtime/current/rent/index.html" ]; do
    attempts=$((attempts + 1))
    if [ "$attempts" -ge 60 ] || ! kill -0 "$worker" 2>/dev/null; then
        printf '%s\n' 'Content pages could not be generated.' >&2
        exit 1
    fi
    sleep 0.2
done
