#!/usr/bin/env bash
set -euo pipefail
frontend_root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$frontend_root"
test -f .env.dev || { echo 'Create frontend/.env.dev from .env.example using DEV credentials first.'; exit 1; }
set -a
source .env.dev
set +a
test "${NEXT_PUBLIC_APP_ENV:-}" = dev || { echo 'NEXT_PUBLIC_APP_ENV must be dev.'; exit 1; }
# Exported values take precedence over any legacy .env values loaded by Next.js.
exec npm run dev
