#!/bin/bash
alat="$(dirname "$0")"
if [[ "${1:-}" == "--antrean" ]]; then
    shift
    exec python3 "$alat/pantau_agent.py" antrean-pesan "$@"
fi
if [[ "${1:-}" == "--lanjut" ]]; then
    shift
    opsi=()
    while (( $# )); do
        case "$1" in
            --effort|--model|--ponytail|--tanpa-ponytail)
                if (( $# < 2 )); then break; fi
                if [[ "$1" == --ponytail || "$1" == --tanpa-ponytail ]]; then
                    opsi+=("$1")
                    shift
                else
                    opsi+=("$1" "$2")
                    shift 2
                fi
                ;;
            --effort=*|--model=*)
                opsi+=("$1")
                shift
                ;;
            *) break ;;
        esac
    done
    if (( $# >= 2 )); then
        # Pertahankan pesan yang diawali tanda hubung sebagai teks biasa.
        exec python3 "$alat/pantau_agent.py" lanjut-tugas "${opsi[@]}" "${@:3}" -- "$1" "$2"
    fi
    exec python3 "$alat/pantau_agent.py" lanjut-tugas "${opsi[@]}" "$@"
fi
exec python3 "$alat/pantau_agent.py" siapkan-tugas "$@"
