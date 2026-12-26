#!/bin/sh
# Copies site/media to the laps-clips bucket, where /media/ reads it. Use --remote for the live game, or --local (plus --persist-to) for wrangler dev.
set -e; cd "$(dirname "$0")/../.."
for f in site/media/*; do
  case $f in *.mp4) t=video/mp4;; *.webp) t=image/webp;; *.jpg) t=image/jpeg;; *.svg) t=image/svg+xml;; *.bin) t=application/octet-stream;; *) echo "unknown type: $f"; exit 1;; esac
  npx wrangler r2 object put "laps-clips/landing/${f##*/}" --file "$f" --content-type $t "$@"
done
