#!/bin/sh
# build สำหรับทดสอบด้วย esbuild โดยสลับ supabase-js เป็นตัวแทน (ต้องมี esbuild + react)
set -e
cd "$(dirname "$0")/.."; OUT=${DIST:-/tmp/nian-dist}; rm -rf "$OUT"; mkdir -p "$OUT"
export NODE_PATH=${NODE_PATH:-$PWD/node_modules}
${ESBUILD:-node_modules/.bin/esbuild} src/main.tsx --bundle --minify --format=esm --jsx=automatic --loader:.svg=dataurl --outdir="$OUT" \
  --alias:@supabase/supabase-js=./tests/supabase-js-shim.ts --log-level=warning \
  "--define:import.meta.env.VITE_SUPABASE_URL=location.origin" '--define:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY="test"' '--define:process.env.NODE_ENV="production"'
sed 's#/src/main.tsx#/main.js#; s#</head>#<link rel="stylesheet" href="/main.css"></head>#; /fonts.g/d' index.html > "$OUT/index.html"; cp public/* "$OUT"
if [ -n "$GALLERY" ]; then
  ${ESBUILD:-node_modules/.bin/esbuild} src/gallery.tsx --bundle --minify --format=esm --jsx=automatic --loader:.svg=dataurl --outdir="$OUT" \
    --alias:@supabase/supabase-js=./tests/supabase-js-shim.ts --log-level=warning --charset=utf8 \
    '--define:import.meta.env={}' '--define:process.env.NODE_ENV="production"'
fi
if [ -n "$FONTSIM" ]; then # จำลองความกว้างของฟอนต์จริงด้วยฟอนต์ในเครื่อง
  cat >> "$OUT/main.css" <<X
@font-face{font-family:'Noto Serif Thai';font-weight:500 600;src:local('Loma');size-adjust:$FONTSIM}@font-face{font-family:'Noto Serif Thai';font-weight:700 900;src:local('Loma Bold');size-adjust:$FONTSIM}
X
fi
