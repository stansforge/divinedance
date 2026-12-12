#!/bin/sh
set -eu

runtime=/run/divinedance
mkdir -p "$runtime"

write_gallery() (
    url_prefix=$1
    output=$2
    room_name=${3:-}
    photos=/var/www-media$url_prefix

    fragment=$(mktemp "$runtime/gallery.XXXXXX")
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
            printf '<a href="%s"><img src="%s" alt="%s, фото %d" loading="lazy" decoding="async"></a>\n' "$url" "$url" "$room_name" "$index" >> "$fragment"
        else
            case "$name" in
                Group_price.png) alt='Абонементы на групповые занятия' ;;
                Indiv_price.png) alt='Абонементы на индивидуальные занятия' ;;
                *) alt='Промо абонемента школы танцев' ;;
            esac
            printf '<a href="%s"><img src="%s" alt="%s" loading="lazy" decoding="async"></a>\n' "$url" "$url" "$alt" >> "$fragment"
        fi
    done

    chmod 644 "$fragment"
    mv -f "$fragment" "$runtime/$output"
)

write_galleries() {
    write_gallery /school-prices school-prices.html
    write_gallery /rooms-photo/large room-photos-large.html 'Большой зал'
    write_gallery /rooms-photo/small room-photos-small.html 'Малый зал'
}

watch_galleries() {
    while :; do
        status=0
        inotifywait -qq -t 5 -e close_write,moved_to,moved_from,delete "$@" || status=$?
        case "$status" in
            0) sleep 1 ;; # Group events from a batch of uploads.
            2) ;; # Timeout. Docker Desktop may not forward host file events.
            *) sleep 5 ;;
        esac

        current=$(stat -c '%y' "$@")
        if [ "$current" != "$signature" ]; then
            signature=$current
            write_galleries
        fi
    done
}

set -- /var/www-media/school-prices /var/www-media/rooms-photo/large /var/www-media/rooms-photo/small
mkdir -p "$@"
signature=$(stat -c '%y' "$@")
write_galleries
watch_galleries "$@" &
