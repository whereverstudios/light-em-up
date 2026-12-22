# Light 'Em Up Holiday Lights

Website and brand package by Wherever Studios. Static files, no framework.

- `index.html`: the site
- `brand.html`: the logos (the bolt is the main one), merch mockups, colors, type and downloads. Not linked from the site and set to noindex.
- `brand/logos4` (main set) and `brand/logos2` (merch marks) as SVG, `brand/png2` (2400 px, transparent), `brand/light-em-up-logos.zip` (all of it)

## Work on it

    npm install
    node serve.mjs 4340      # http://localhost:4340
    scripts/build.sh         # src/*.js -> site.js
    node scripts/brand.mjs   # brand.src.html -> brand.html, PNGs, zip
    node scripts/test.mjs    # clicks through everything at nine screen sizes
    python scripts/logos4.py # redraws the SVGs (needs skia-pathops, fonttools, brotli)

The brand page is generated. Edit `brand.src.html` or `scripts/brand.mjs`, not `brand.html`.

The main logo lettering is drawn in `scripts/logos4.py`, not a font. Archivo is open source.
