cd "$(dirname "$0")/../web" && npx esbuild ../tests/check.ts --bundle --platform=node --outfile=/tmp/check.js --log-level=error && node /tmp/check.js
