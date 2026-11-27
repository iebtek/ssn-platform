#!/usr/bin/env bash
set -euo pipefail
tugas=''
case "$GITHUB_EVENT_NAME/$GITHUB_REF" in
  push/refs/heads/prod) tugas=migrasi ;;
  workflow_dispatch/refs/heads/prod) tugas="$MANUAL" ;;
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
if ! gh api "repos/$GITHUB_REPOSITORY/environments/production" |
  jq -e --arg owner "$OWNER_ID" '.name == "production" and any(.protection_rules[]?;
    .type == "required_reviewers" and (.reviewers | length) == 1 and
    .reviewers[0].type == "User" and (.reviewers[0].reviewer.id | tostring) == $owner)' >/dev/null; then
  echo '::warning::Prod terkunci. Environment production dengan Owner sebagai satu-satunya reviewer wajib belum terverifikasi.'
  exit 0
fi
echo "tugas=$tugas" >> "$GITHUB_OUTPUT"
