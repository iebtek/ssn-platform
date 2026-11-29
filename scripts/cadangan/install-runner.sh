#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" == Darwin ]]; then
  if [[ -x /opt/homebrew/bin/brew ]]; then
    brew_bin=/opt/homebrew/bin/brew
  elif command -v brew >/dev/null; then
    brew_bin=$(command -v brew)
  else
    echo "Homebrew tidak ditemukan di runner Mac." >&2
    exit 1
  fi
  brew_prefix=$("$brew_bin" --prefix)
  export PATH="$brew_prefix/bin:$PATH"
  pg_bin=""
  for formula in libpq@17 postgresql@17 libpq; do
    bin="$brew_prefix/opt/$formula/bin"
    cocok=true
    for tool in psql pg_dump pg_restore; do
      if [[ ! -x "$bin/$tool" ]] || ! "$bin/$tool" --version | grep -Eq 'PostgreSQL\) 17(\.|$)'; then
        cocok=false
        break
      fi
    done
    if [[ "$cocok" == true ]]; then
      pg_bin=$bin
      break
    fi
  done
  if [[ -z "$pg_bin" ]]; then
    echo "Runner Mac memerlukan psql, pg_dump, dan pg_restore versi 17 dari Homebrew (libpq@17 atau postgresql@17)." >&2
    exit 1
  fi
  for tool in age age-keygen aws; do
    if ! command -v "$tool" >/dev/null; then
      echo "Alat $tool belum tersedia di runner Mac. Periksa pemasangan age dan awscli lewat Homebrew." >&2
      exit 1
    fi
  done
  printf '%s\n' "$brew_prefix/bin" "$pg_bin" >> "$GITHUB_PATH"
  exit 0
fi

aws --version
sudo apt-get install -y postgresql-common
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
sudo apt-get update -qq
sudo apt-get install -y --no-install-recommends age postgresql-client-17
echo /usr/lib/postgresql/17/bin >> "$GITHUB_PATH"
