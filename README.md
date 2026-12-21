# Miracle of Mind Polaroid

A small web app: choose photos and each becomes a 4 x 6 inch Polaroid (1200 x 1800 px, 300 dpi) in one of ten frames:
- **Classic** - photo + Miracle of Mind logo, the same layout as the photo booth's "Classic" style (photo 66% of the sheet)
- **Monkey Mind** - "Beyond the Monkey Mind" artwork; the face goes into the oval
- **With Sadhguru** - (hidden for now: remove the `//` in front of its line in the `FRAMES` list in `index.html` to
  show it again) the Sadhguru Miracle of Mind standee stands in front of the photo
- **Booom Buddy** - red-bordered "I'm a BoooM Buddy!" frame; the photo fills the inside of the border
- **Booom Buddy 2** / **Booom Buddies** - big photo window with the Booom Buddy (or two Buddies) below; room for a message beside them
- **Booom Buddy 3** / **Booom Buddies 2** - the whole sheet is the photo, inside a red border, with the Buddy (or two
  Buddies) and a cream wave at the bottom; room for a message on the wave
- **Rameshwaram Cafe** / **Rameshwaram Cafe 2** / **Rameshwaram Cafe 3** - Miracle of Mind x The Rameshwaram Cafe
  artwork (warm cafe scene / plain white card / light cafe scene) with a photo window and the Miracle of Mind QR code;
  the sheet's edges are a soft, blurred continuation of the artwork (white for the plain card)
Everything happens on the device; photos are never uploaded anywhere. Works offline after the first visit.

## Files
- `index.html` - the app
- `sw.js`, `manifest.webmanifest` - offline support and "Add to Home Screen"
- `logo.png` - the logo printed on the Polaroid; `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` - app icons
- `fonts/` - six handwriting fonts for the message (Caveat, Dancing Script, Kalam, Shadows Into Light, Satisfy,
  Indie Flower - all free, SIL Open Font License, from Google Fonts)
- `logo-data.js` - built-in copy of the logo, used only when `index.html` is opened straight from Finder (file://),
  because Chrome blocks saving pictures that use `logo.png` there.
- `frames/monkey-mind.webp`, `frames/sadhguru-standee.webp`, `frames/booom-buddy.webp`, `frames/booom-buddy-2.webp`,
  `frames/booom-buddies.webp`, `frames/booom-buddy-3.webp`, `frames/booom-buddies-3.webp`,
  `frames/rameshwaram-cafe-5.webp`, `frames/rameshwaram-cafe-6.webp`, `frames/rameshwaram-cafe-7.webp` - the artwork frames, with the oval / the background / the inside of the border made
  see-through (made from the original PNGs, e.g. `frames/BooomBuddy.png`, `frames/boom-buddy-2.png`,
  `frames/BBS-updated.png`,
  `frames/BB3.png`, `frames/BBS3.png`,
  `frames/MoMxRameshwaramCafe5.png` - `7.png` (QR replaced with `MOM_QR.png`), which are NOT needed on the website).
- `frames-data.js` - built-in copies of the artwork frames, used only when opened from Finder (same reason as `logo-data.js`).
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
2. Pick a frame (Classic / Monkey Mind / Booom Buddy / Booom Buddy 2 / Booom Buddies / Booom Buddy 3 / Booom Buddies 2 / Rameshwaram Cafe / Rameshwaram Cafe 2 / Rameshwaram Cafe 3) below the preview, then tap the preview and choose one or several photos.
   Each photo can have its own frame: tap a frame while that photo is on screen.
   Quicker: the ‹ › arrows on the sides of the preview (or the Left / Right keys on a computer) go to the
   previous / next frame.
3. Fit each photo: drag to move, pinch (or scroll) to zoom, double-tap to reset. Rotate for sideways photos.
   Monkey Mind: move and zoom until the face fills the oval. With Sadhguru: move the photo so you stand beside the standee.
   Booom Buddy: keep faces above the character and banner at the bottom.
   The photo always fills the frame (or the oval) - it cannot be dragged off the edge.
   With several photos, tap the thumbnails below the frame to switch; each keeps its own framing.
4. Optional (Classic and the Booom Buddy 2 / 3 and Booom Buddies frames): type a message - it is written next to the logo / the Buddy in a
   random handwriting (different for each photo).
   "Style" tries another handwriting for the photo on screen.
5. "Save / Print / Share" for the photo on screen, or "Save all" for every photo at once
   (then Save Images to keep them in Photos, or Print). Choose 4 x 6 paper for printing.

## Notes
- The bottom ~17 mm of the sheet is left empty on purpose: the Canon cannot print there. The artwork frames are fitted
  above that strip too (so their text is never cut off); the strip is filled by continuing the artwork's edge.
- Adding another artwork frame: make its see-through parts transparent (PNG/WebP with transparency), put it in `frames/`,
  add one line to the `FRAMES` list in `index.html` (`hole` = position of a see-through window in the artwork's pixels,
  or leave it out to put the photo behind the whole artwork; `message: true, msgArea: [left, right, top, bottom]` = room
  for the message; `whiteBottom: true` = keep the strip
  below the artwork white; `sheet: true` = the image is already a full 1200 x 1800 sheet), add the file to `sw.js` and `frames-data.js`, and raise the
  version in `sw.js`.
- To change the logo, replace `logo.png` (same name), raise the version in `sw.js`, and re-make `logo-data.js`
  (Terminal, in this folder):
  `sips -Z 600 logo.png --out /tmp/l.png && printf 'window.LOGO_DATA = "data:image/png;base64,%s";\n' "$(base64 -i /tmp/l.png | tr -d '\n')" > logo-data.js`
