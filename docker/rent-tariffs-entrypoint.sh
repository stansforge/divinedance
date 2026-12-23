#!/bin/sh
set -eu

runtime=/run/divinedance
tariff_directory=/var/www-tariffs
tariff_file=$tariff_directory/rent_tariffs.json
tariff_signature=
mkdir -p "$runtime" "$tariff_directory"

write_tariffs() (
    fragment=$(mktemp "$runtime/tariffs.XXXXXX")
    trap 'rm -f "$fragment"' EXIT

    jq -ers -f /etc/divinedance/tariff-values.jq "$1" > "$fragment" || return 1
    chmod 644 "$fragment" && mv -f "$fragment" "$runtime/rent-tariffs-values.html"
)

refresh_tariffs() {
    current_tariffs=$(stat -Lc '%i %s %y %z' "$tariff_file" 2>/dev/null || :)
    [ "$current_tariffs" != "$tariff_signature" ] || return 0
    tariff_signature=$current_tariffs
    [ -n "$tariff_signature" ] || return 0

    if ! write_tariffs "$tariff_file" 2>/dev/null; then
        printf '%s\n' 'Invalid media/rent_tariffs.json; keeping previous tariffs.' >&2
    fi
}

watch_tariffs() {
    while :; do
        status=0
        inotifywait -qq -t 5 -e close_write,moved_to,moved_from,delete "$tariff_directory" || status=$?
        case "$status" in
            0) sleep 1 ;; # Group events from a batch of uploads.
            2) ;; # Timeout. Docker Desktop may not forward host file events.
            *) sleep 5 ;;
        esac

        refresh_tariffs
    done
}

write_tariffs /etc/divinedance/tariffs-default.json
refresh_tariffs
watch_tariffs &
