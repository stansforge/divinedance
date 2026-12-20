#!/bin/sh
set -eu

runtime=/run/divinedance
tariff_directory=/var/www-tariffs
tariff_file=$tariff_directory/rent_tariffs.json
tariff_signature=
mkdir -p "$runtime" "$tariff_directory"

write_gallery() (
    url_prefix=$1
    output=$2
    room_name=${3:-}
    photos=/var/www-media$url_prefix

    fragment=$(mktemp "$runtime/gallery.XXXXXX") || return 1
    trap 'rm -f "$fragment"' EXIT
    index=0

    for photo in "$photos"/*; do
        [ -f "$photo" ] && [ ! -L "$photo" ] || continue
        name=${photo##*/}
        case "$name" in
            *.[aA][vV][iI][fF]|*.[gG][iI][fF]|*.[jJ][pP][gG]|*.[jJ][pP][eE][gG]|*.[pP][nN][gG]|*.[wW][eE][bB][pP]) ;;
            *) continue ;;
        esac

        encoded=$(printf '%s' "$name" | od -An -v -tx1 | awk '{ for (i = 1; i <= NF; i++) printf "%%%s", $i }')
        url=$url_prefix/$encoded
        if [ -n "$room_name" ]; then
            index=$((index + 1))
            printf '<a href="%s"><img src="%s" alt="%s, фото %d" loading="lazy" decoding="async"></a>\n' "$url" "$url" "$room_name" "$index" >> "$fragment" || return 1
        else
            case "$name" in
                Group_price.png) alt='Абонементы на групповые занятия' ;;
                Indiv_price.png) alt='Абонементы на индивидуальные занятия' ;;
                *) alt='Промо абонемента школы танцев' ;;
            esac
            printf '<a href="%s"><img src="%s" alt="%s" loading="lazy" decoding="async"></a>\n' "$url" "$url" "$alt" >> "$fragment" || return 1
        fi
    done

    chmod 644 "$fragment" && mv -f "$fragment" "$runtime/$output"
)

write_galleries() {
    write_gallery /school-prices school-prices.html &&
    write_gallery /rooms-photo/large room-photos-large.html 'Большой зал' &&
    write_gallery /rooms-photo/small room-photos-small.html 'Малый зал'
}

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

watch_media() {
    while :; do
        status=0
        inotifywait -qq -t 5 -e close_write,moved_to,moved_from,delete "$tariff_directory" "$@" || status=$?
        case "$status" in
            0) sleep 1 ;; # Group events from a batch of uploads.
            2) ;; # Timeout. Docker Desktop may not forward host file events.
            *) sleep 5 ;;
        esac

        if current=$(stat -c '%i %y %z' "$@") && [ "$current" != "$signature" ] && write_galleries; then
            signature=$current
        fi
        refresh_tariffs
    done
}

set -- /var/www-media/school-prices /var/www-media/rooms-photo/large /var/www-media/rooms-photo/small
mkdir -p "$@"
signature=$(stat -c '%i %y %z' "$@")
write_galleries
write_tariffs /etc/divinedance/tariffs-default.json
refresh_tariffs
watch_media "$@" &
