#!/usr/bin/env bash
set -euo pipefail
sudo apt-get update -qq
sudo apt-get install -y --no-install-recommends age postgresql-client-17
echo /usr/lib/postgresql/17/bin >> "$GITHUB_PATH"
