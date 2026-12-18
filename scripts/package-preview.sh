#!/bin/sh
set -eu
case "${VERCEL_ENV:-}" in
 production) echo 'This design is preview-only. Production builds are disabled.' >&2; exit 2;;
esac
mkdir -p .preview-dist
cp ./*.html ./robots.txt ./favicon.ico .preview-dist/
cp -R ./assets ./css ./js .preview-dist/
