#!/bin/bash
exec python3 "$(dirname "$0")/pantau_agent.py" tunggu-agent "$@"
