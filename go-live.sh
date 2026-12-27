#!/bin/sh
# Puts the app on the internet with Vercel, or updates it. Safe to run again after any change.
# First time only, sign in with:  ./go-live.sh login
set -e
cd "$(dirname "$0")"
PATH="$PWD/.tools/node/bin:$PWD/.tools/vercel/node_modules/.bin:$PATH"; export PATH
NAME=resume-to-interview

if [ "$1" = "login" ]; then exec vercel login; fi
vercel whoami >/dev/null 2>&1 || { echo "Please sign in first: ./go-live.sh login"; exit 1; }

value() { sed -n "s/^$1=//p" .env.local | tr -d '\r\n'; }
for v in ANTHROPIC_API_KEY INVITE_CODE; do
  [ -n "$(value $v)" ] || { echo "$v is empty in .env.local. Fill it in, save, and run this again."; exit 1; }
done

if [ ! -f .vercel/project.json ]; then
  echo "1. Creating the project"
  vercel project create "$NAME" || echo "It may already exist, so we will try to use it."
  vercel link --project "$NAME" --yes
fi

echo "2. Storing your key and invite code in Vercel as secrets"
for v in ANTHROPIC_API_KEY INVITE_CODE; do
  value $v | vercel env add $v --environment production --sensitive --force --yes
done

echo "3. Uploading and building the app. This takes a minute or two."
vercel deploy --prod
echo
echo "Finished. Go back to Claude and say: it's live"
