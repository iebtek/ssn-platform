#!/usr/bin/env bash
set -euo pipefail

laporan=()
hilang=()
for bagian in chromium-360 chromium-1280 webkit-1 webkit-2 webkit-3; do
  if [[ -f "blob-report/$bagian.zip" ]]; then
    laporan+=("$bagian")
  else
    hilang+=("$bagian")
  fi
done

lengkap=true
if (( ${#hilang[@]} )); then
  lengkap=false
  pesan="Laporan browser hosted belum lengkap. Bagian yang hilang: ${hilang[*]}."
  printf '::warning::%s\n' "$pesan"
  printf '**%s**\n\n' "$pesan" >> "$GITHUB_STEP_SUMMARY"
fi
printf 'lengkap=%s\n' "$lengkap" >> "$GITHUB_OUTPUT"
if (( ${#laporan[@]} == 0 )); then
  exit 0
fi
pnpm exec playwright merge-reports --reporter=html,./scripts/ci/playwright-ci-reporter.ts blob-report
printf 'tersedia=true\n' >> "$GITHUB_OUTPUT"
