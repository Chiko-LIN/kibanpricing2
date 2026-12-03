#!/usr/bin/env bash
# Vercel build: Jekyll site -> _site. The canonical URL follows the production domain automatically.
set -euo pipefail
CONFIGS="_config.yml"
if [ -n "${VERCEL_PROJECT_PRODUCTION_URL:-}" ]; then
  printf 'url: https://%s\n' "$VERCEL_PROJECT_PRODUCTION_URL" > _config.vercel.yml
  CONFIGS="_config.yml,_config.vercel.yml"
fi
JEKYLL_ENV=production bundle exec jekyll build --config "$CONFIGS"
