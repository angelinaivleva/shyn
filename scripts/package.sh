#!/usr/bin/env bash
# Creates shyn-submission.zip at the repo root, without build output,
# dependencies, secrets (.env) or VCS data. Works from any directory.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="shyn-submission.zip"
cd "$ROOT"
rm -f "$OUT"

if command -v zip >/dev/null 2>&1; then
  zip -r -q "$OUT" . \
    -x '*/node_modules/*' 'node_modules/*' \
    -x '*/target/*' 'target/*' \
    -x '*/dist/*' 'dist/*' \
    -x '.git/*' \
    -x '*/test-results/*' 'test-results/*' \
    -x '*/playwright-report/*' 'playwright-report/*' \
    -x 'backend/data/*' \
    -x '.env' '*/.env' \
    -x "$OUT"
else
  python3 - "$OUT" <<'PY'
import os, sys, zipfile
out = sys.argv[1]
skip_dirs = {"node_modules", "target", "dist", ".git", "test-results", "playwright-report"}
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for dirpath, dirnames, filenames in os.walk("."):
        rel = os.path.relpath(dirpath, ".").replace(os.sep, "/")
        dirnames[:] = [d for d in dirnames
                       if d not in skip_dirs and not (rel == "backend" and d == "data")]
        for f in filenames:
            if f == ".env" or (rel == "." and f == out):
                continue
            path = os.path.join(dirpath, f)
            z.write(path, os.path.normpath(path).replace(os.sep, "/"))
PY
fi

echo "Created $ROOT/$OUT"
