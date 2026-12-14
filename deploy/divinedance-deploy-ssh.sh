#!/bin/bash
set -euo pipefail

pattern='^deploy (sha256:[0-9a-f]{64})$'
if [[ ! "${SSH_ORIGINAL_COMMAND-}" =~ $pattern ]]; then
    printf 'Only a Divine Dance deploy command with a sha256 digest is accepted.\n' >&2
    exit 2
fi

printf '%s\n' "${BASH_REMATCH[1]}" | /usr/bin/sudo -n -- /usr/local/sbin/divinedance-deploy
