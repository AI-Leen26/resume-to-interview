#!/bin/sh
# Starts the app on this Mac.  ./start.sh  uses the real AI.  ./start.sh practice  uses the free stand-in.
cd "$(dirname "$0")" || exit 1
[ -d .tools/node/bin ] && PATH="$PWD/.tools/node/bin:$PATH"
export PATH NEXT_TELEMETRY_DISABLED=1
if [ "$1" = "practice" ]; then exec node scripts/practice.mjs; fi
code=$(sed -n 's/^INVITE_CODE=//p' .env.local)
echo "When it says Ready, open: http://localhost:3000/?invite=$code"
exec npm run dev
