# Miracle of Mind Polaroid

A small web app: choose photos and each becomes a 4 x 6 inch Polaroid (1200 x 1800 px, 300 dpi)
with the Miracle of Mind logo - the same layout as the photo booth's "Classic" style (photo 66% of the sheet).
Everything happens on the device; photos are never uploaded anywhere. Works offline after the first visit.

## Files
- `index.html` - the app
- `sw.js`, `manifest.webmanifest` - offline support and "Add to Home Screen"
- `logo.png` - the logo printed on the Polaroid; `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` - app icons
- `fonts/` - six handwriting fonts for the message (Caveat, Dancing Script, Kalam, Shadows Into Light, Satisfy,
  Indie Flower - all free, SIL Open Font License, from Google Fonts)
- `logo-data.js` - built-in copy of the logo, used only when `index.html` is opened straight from Finder (file://),
  because Chrome blocks saving pictures that use `logo.png` there.
- `lib/heic2any.min.js` - converts iPhone HEIC photos in browsers that cannot read them (Chrome, Android).
  Only loaded when needed; Safari opens HEIC by itself. (heic2any, MIT licence)

## Put it on GitHub Pages
1. Create a new repository on github.com (e.g. `mom-polaroid`).
2. Upload ALL the files above, including the `fonts` folder (Add file > Upload files - drag the whole folder in > Commit).
3. Settings > Pages > Source: "Deploy from a branch", Branch: `main`, folder `/ (root)` > Save.
4. After a minute the app is at `https://<your-user-name>.github.io/mom-polaroid/`

**Updating later:** after changing any file, also open `sw.js` and raise the version
(`mom-polaroid-v1` -> `mom-polaroid-v2`), otherwise phones keep showing the old saved copy.
Phones pick up the new version the second time the app is opened.

## Use it on iPhone (Safari)
1. Open the link. Optional: Share > Add to Home Screen, to open it like an app (also works without internet).
2. Tap the frame and choose one or several photos.
3. Frame each photo: drag to move, pinch (or scroll) to zoom, double-tap to reset. Rotate for sideways photos.
   The photo always fills the frame - it cannot be dragged off the edge.
   With several photos, tap the thumbnails below the frame to switch; each keeps its own framing.
4. Optional: type a message - it is written next to the logo in a random handwriting (different for each photo).
   "Style" tries another handwriting for the photo on screen.
5. "Save / Print / Share" for the photo on screen, or "Save all" for every photo at once
   (then Save Images to keep them in Photos, or Print). Choose 4 x 6 paper for printing.

## Notes
- The bottom ~17 mm of the sheet is left empty on purpose: the Canon cannot print there.
- To change the logo, replace `logo.png` (same name), raise the version in `sw.js`, and re-make `logo-data.js`
  (Terminal, in this folder):
  `sips -Z 600 logo.png --out /tmp/l.png && printf 'window.LOGO_DATA = "data:image/png;base64,%s";\n' "$(base64 -i /tmp/l.png | tr -d '\n')" > logo-data.js`
