#!/bin/bash
exec python3 "$(dirname "$0")/ringkas_pm.py" diff "$@"
