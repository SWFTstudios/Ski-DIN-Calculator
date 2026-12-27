#!/bin/sh
# Copies packed voices to the laps-clips bucket, where /media/ reads them: upload.sh <folder of voice-*.bin, say-*.bin or air-*.mp3> --remote
set -e; dir=$1; shift
for f in "$dir"/voice-*.bin "$dir"/say-*.bin "$dir"/air-*.mp3; do [ -f "$f" ] || continue; npx wrangler r2 object put "laps-clips/landing/${f##*/}" --file "$f" --content-type "$(case $f in *.mp3) echo audio/mpeg;; *) echo application/octet-stream;; esac)" "$@"; done
