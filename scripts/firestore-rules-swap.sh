#!/usr/bin/env bash
# Swaps firestore.rules (the file firebase.json actually deploys) between the
# locked-down prod rules and the permissive dev rules. Invoked automatically
# by firebase.json's predeploy/postdeploy hooks — never run manually as part
# of a normal workflow.
set -euo pipefail

mode="${1:-}"
cd "$(dirname "$0")/.."

case "$mode" in
  lock)
    cp firestore.prod.rules firestore.rules
    echo "firestore.rules -> locked (prod) for deploy"
    ;;
  unlock)
    cp firestore.dev.rules firestore.rules
    echo "firestore.rules -> restored (dev/permissive) for local emulator use"
    ;;
  *)
    echo "usage: firestore-rules-swap.sh <lock|unlock>" >&2
    exit 1
    ;;
esac
