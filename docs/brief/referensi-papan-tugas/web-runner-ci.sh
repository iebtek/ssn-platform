#!/bin/sh
set -eu
alat=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
[ "$#" -gt 0 ] || set -- mulai
exec python3 -B "$alat/web-runner-ci.py" "$@"
