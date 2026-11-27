#!/usr/bin/env bash
set -euo pipefail
tugas=''
case "$GITHUB_EVENT_NAME/$GITHUB_REF" in
  push/refs/heads/prod) tugas=migrasi ;;
  workflow_dispatch/refs/heads/prod) tugas=migrasi ;;
  schedule/refs/heads/main)
    case "$SCHEDULE" in
      '37 19 * * *') tugas=cadangan ;;
      '47 21 1 * *') tugas=pulih ;;
    esac ;;
esac
if [[ "$AKTIF" != true || -z "$tugas" ]]; then
  echo '::warning::Prod terkunci. Cabang/pemicu tidak sesuai atau PROD_AKTIF belum true. Semua pekerjaan Prod dilewati.'
  exit 0
fi
echo "tugas=$tugas" >> "$GITHUB_OUTPUT"
