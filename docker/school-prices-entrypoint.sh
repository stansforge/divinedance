#!/bin/sh
set -eu

photos=/var/www-media/school-prices
runtime=/run/divinedance
mkdir -p "$photos" "$runtime"

fragment=$(mktemp "$runtime/school-prices.XXXXXX")
trap 'rm -f "$fragment"' EXIT

for photo in "$photos"/*; do
    [ -f "$photo" ] && [ ! -L "$photo" ] || continue
    name=${photo##*/}
    case "$name" in
        *.[aA][vV][iI][fF]|*.[gG][iI][fF]|*.[jJ][pP][gG]|*.[jJ][pP][eE][gG]|*.[pP][nN][gG]|*.[wW][eE][bB][pP]) ;;
        *) continue ;;
    esac

    case "$name" in
        Group_price.png) alt='Абонементы на групповые занятия' ;;
        Indiv_price.png) alt='Абонементы на индивидуальные занятия' ;;
        *) alt='Промо абонемента школы танцев' ;;
    esac

    encoded=$(printf '%s' "$name" | od -An -v -tx1 | awk '{ for (i = 1; i <= NF; i++) printf "%%%s", $i }')
    printf '<a href="/school-prices/%s"><img src="/school-prices/%s" alt="%s" loading="lazy" decoding="async"></a>\n' "$encoded" "$encoded" "$alt" >> "$fragment"
done

chmod 644 "$fragment"
mv -f "$fragment" "$runtime/school-prices.html"
