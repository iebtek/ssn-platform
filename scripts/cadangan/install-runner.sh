#!/usr/bin/env bash
set -euo pipefail
aws --version
sudo apt-get install -y postgresql-common
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
sudo apt-get update -qq
sudo apt-get install -y --no-install-recommends age postgresql-client-17
echo /usr/lib/postgresql/17/bin >> "$GITHUB_PATH"
