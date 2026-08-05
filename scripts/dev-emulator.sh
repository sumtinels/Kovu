#!/bin/bash
# Runs the dev server against the local Firestore emulator instead of the
# real kovu-49f94 production project, with a throwaway passcode ("0000") —
# safe for local verification/demoing without touching real user data or
# the real login credential.
set -euo pipefail
cd "$(dirname "$0")/.."

export FIRESTORE_EMULATOR_HOST=localhost:8088
export NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-kovu-settings
export APP_PASSCODE_HASH_B64=JDJiJDEwJGZ5MmJuVmVMTVlpYjdqREMwMU84bE9XaHhuektBZ0ExV0dvSU5rSFI3bXBVUFA3ZlpmMk9H
export SESSION_SECRET=dev-emulator-only-secret-not-for-production

exec npm run dev
