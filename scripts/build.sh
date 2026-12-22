#!/bin/sh
cd "$(dirname "$0")/.." && npx esbuild src/app.js --bundle --minify --target=es2021 --outfile=site.js --log-level=warning
