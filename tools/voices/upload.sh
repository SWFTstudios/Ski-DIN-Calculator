#!/bin/sh
# Copies packed voices to the laps-clips bucket, where /media/ reads them: upload.sh <folder of voice-*.bin> --remote
set -e; dir=$1; shift
for f in "$dir"/voice-*.bin; do npx wrangler r2 object put "laps-clips/landing/${f##*/}" --file "$f" --content-type application/octet-stream "$@"; done
