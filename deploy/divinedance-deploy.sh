#!/bin/bash
set -euo pipefail

export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
export DOCKER_CONFIG=/opt/divinedance/deploy/docker-config

if (( $# != 0 )) || ! IFS= read -r digest || [[ ! "$digest" =~ ^sha256:[0-9a-f]{64}$ ]]; then
    printf 'Expected a Divine Dance image digest on stdin.\n' >&2
    exit 2
fi

readonly site=https://divinedance.ru
readonly -a compose=(
    docker compose --project-name divinedance-preview
    --project-directory /opt/divinedance/deploy --env-file /dev/null
    -f /opt/divinedance/deploy/compose.production.yaml
)
readonly -a request=(
    curl --disable --silent --show-error --fail --globoff --proto '=https'
    --connect-timeout 5 --max-time 10 -H 'Cache-Control: no-cache'
)
export DIVINEDANCE_IMAGE="ghcr.io/stansforge/divinedance@$digest"

fetch_page() {
    local response
    response=$("${request[@]}" --write-out $'\n%{http_code}' "$site$1") || return 1
    if [[ "${response##*$'\n'}" != 200 ]]; then
        printf 'Unexpected HTTPS status for %s.\n' "$1" >&2
        return 1
    fi
    printf '%s' "${response%$'\n'*}"
}

verify_public() {
    local rent school images tag path response status mime size image_deadline
    local image_pattern='<img[[:space:]]([^>]*[[:space:]])?src="/(school-prices|rooms-photo/(large|small))/([[:alnum:]_.~-]|%[[:xdigit:]]{2})+"'

    fetch_page / >/dev/null || return 1
    rent=$(fetch_page /rent/) || return 1
    school=$(fetch_page /school/) || return 1
    if ! images=$(grep -Eo "$image_pattern" <<< "$rent"$'\n'"$school"); then
        printf 'No gallery image found on /rent/ or /school/.\n' >&2
        return 1
    fi

    image_deadline=$((SECONDS + 30))
    while IFS= read -r tag && (( SECONDS < image_deadline )); do
        path=${tag##*src=\"}
        path=${path%\"}
        response=$("${request[@]}" -o /dev/null --write-out '%{http_code}|%{content_type}|%{size_download}' "$site$path") || continue
        IFS='|' read -r status mime size <<< "$response"
        if [[ "$status" == 200 && "$mime" == image/* && "$size" =~ ^[1-9][0-9]*$ ]]; then
            printf 'HTTPS verified for /, /rent/, /school/ and %s.\n' "$path"
            return 0
        fi
    done <<< "$images"

    printf 'No gallery image returned a nonempty HTTPS image response.\n' >&2
    return 1
}

wait_for_public() {
    local attempt
    for attempt in 1 2 3; do
        verify_public && return 0
        if (( attempt < 3 )); then sleep 3; fi
    done
    return 1
}

start_web() {
    DIVINEDANCE_IMAGE="$1" "${compose[@]}" up -d --no-deps --no-build --pull never --wait --wait-timeout 90 web
}

exec 9>/opt/divinedance/deploy/.deploy.lock
if ! flock --exclusive --nonblock 9; then
    printf 'A Divine Dance deployment is already running.\n' >&2
    exit 1
fi

previous_container=$("${compose[@]}" ps -q web)
if [[ ! "$previous_container" =~ ^[0-9a-f]{12,64}$ ]]; then
    printf 'Expected one running web container in divinedance-preview.\n' >&2
    exit 1
fi

previous_image=$(docker inspect --type container --format '{{.Image}}' "$previous_container")
if [[ ! "$previous_image" =~ ^sha256:[0-9a-f]{64}$ ]]; then
    printf 'Could not identify the previous Divine Dance image.\n' >&2
    exit 1
fi

rollback_image="divinedance-rollback:${previous_image#sha256:}"
docker image tag "$previous_image" "$rollback_image"
"${compose[@]}" pull web

rollback() {
    local result=$?
    trap - EXIT
    trap '' HUP INT TERM
    printf 'Deploy failed (status %s). Restoring %s.\n' "$result" "$rollback_image" >&2
    if start_web "$rollback_image" && wait_for_public; then
        printf 'Previous image restored and verified.\n' >&2
    else
        printf 'Rollback verification failed. Check divinedance-preview on the server.\n' >&2
    fi
    exit 1
}

trap rollback EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
start_web "$DIVINEDANCE_IMAGE"
wait_for_public
trap - EXIT HUP INT TERM
printf 'Deployed %s.\n' "$DIVINEDANCE_IMAGE"
