#!/bin/bash
alat="$(dirname "$0")"
if [[ "${1:-}" == "--lanjut" ]]; then
    shift
    exec python3 "$alat/pantau_agent.py" lanjut-tugas -- "$@"
fi
exec python3 "$alat/pantau_agent.py" siapkan-tugas "$@"
