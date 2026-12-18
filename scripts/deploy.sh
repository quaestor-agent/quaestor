#!/usr/bin/env bash
# Publishes the site to Cloudflare: bash scripts/deploy.sh
# With "build" behind it, it stops before publishing. With "pages", it keeps the API as it was built last time.

# Two parts: the pages as plain files, then the API. OpenNext copies .env files into the worker, so the key
# file stays out of reach while both are built.
build() (
  trap '[ -f .env.local.hold ] && mv .env.local.hold .env.local' EXIT
  [ -f .env.local ] && mv .env.local .env.local.hold
  rm -rf out && BUILD_PART=pages npx next build && [ -s out/index.html ] && [ -s out/404.html ] || { echo "PAGES NOT BUILT"; exit 1; }
  [ "$1" = pages ] && { echo "OpenNext build complete"; exit 0; }
  BUILD_PART=api npx opennextjs-cloudflare build --config wrangler.build.jsonc
)

LOG="$(mktemp)"
build "$1" > "$LOG" 2>&1; grep -q "OpenNext build complete" "$LOG" || { tail -40 "$LOG"; exit 1; }
[ -s .env.local ] && echo "key file back in place"
rm -rf .open-next/assets && mkdir -p .open-next/assets && cp -r out/. .open-next/assets/
# On Windows, Next puts some of the files it fetches ahead in folders, while the browser asks for names with dots.
(
  cd .open-next/assets && find . -type f -path "*/__next.*/*" | while read -r file; do
    place="${file%%/__next.*}"; name="${file#"$place"/}"
    mv "$file" "$place/${name//\//.}"
  done
  find . -depth -type d -path "*/__next.*" -empty -delete
)
grep -rqE "sk-or-" .open-next && { echo "KEY FOUND IN BUILD, not publishing"; exit 1; }
[ "$1" = build ] && exit 0
npx wrangler whoami 2>&1 | grep -q 53f17b7edc17c5014604cc2f20e639ca || { echo "wrong account"; exit 1; }
OPEN_NEXT_DEPLOY=true npx wrangler deploy --keep-vars 2>&1 | grep -E "Uploaded|Deployed|https://quaestor|Version|ERROR" | tail -8
# The first visitor should not have to wait for the figures.
for path in api/live api/tokens api/pulse ""; do
  curl -s --retry 3 --retry-all-errors -m 40 -o /dev/null -w "%{http_code} " "https://quaestor.live/$path"
done
echo
