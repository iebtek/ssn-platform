#!/usr/bin/env bash
set -euo pipefail

: "${RUNNER_TEMP:?}" "${GITHUB_RUN_ID:?}" "${GITHUB_RUN_ATTEMPT:?}" "${GITHUB_JOB:?}"
nama="ssn-cadangan-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT-$GITHUB_JOB"
if [[ ! "$nama" =~ ^ssn-cadangan-[0-9]+-[0-9]+-[a-zA-Z0-9_-]+$ ]]; then
  echo "Identitas job cadangan tidak valid." >&2
  exit 1
fi
ruang="$RUNNER_TEMP/$nama"

case "${1:-}" in
  siap)
    umask 077
    mkdir "$ruang"
    printf 'TMPDIR=%s\n' "$ruang" >> "$GITHUB_ENV"
    ;;
  postgres)
    case "${SSN_JALUR_RUNNER:-ci}" in
      ci) port=57432 ;;
      ci2) port=57433 ;;
      *) echo "SSN_JALUR_RUNNER harus ci atau ci2." >&2; exit 1 ;;
    esac
    docker run --rm -d --name "$nama" -p "127.0.0.1:$port:5432" \
      -e POSTGRES_USER=supabase_admin -e POSTGRES_DB=p6a_drill \
      -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17 >/dev/null
    for ((percobaan = 1; percobaan <= 60; percobaan++)); do
      if docker exec "$nama" pg_isready -h 127.0.0.1 -U supabase_admin -d p6a_drill >/dev/null 2>&1; then
        printf 'SSN_DRILL_PORT=%s\n' "$port" >> "$GITHUB_ENV"
        exit 0
      fi
      sleep 2
    done
    echo "Postgres 17 untuk uji pulih belum siap." >&2
    exit 1
    ;;
  bersihkan)
    hasil=0
    if [[ "${2:-}" == postgres ]]; then
      if docker inspect --type container "$nama" >/dev/null 2>&1; then
        docker rm -fv "$nama" >/dev/null || hasil=1
      fi
    fi
    rm -rf -- "$ruang" || hasil=1
    exit "$hasil"
    ;;
  *) echo "Gunakan siap, postgres, atau bersihkan." >&2; exit 1 ;;
esac
