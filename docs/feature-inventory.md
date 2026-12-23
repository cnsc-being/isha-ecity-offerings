# Feature inventory and parity checklist

This inventory is based on the current repository tree and source files. It is not a claim that every desired offering/calendar feature has been discovered; that source must be audited separately.

## Root experience — Polaroid editor

| Area | Existing capability | Migration requirement |
|---|---|---|
| Input | Multi-file image selection | Preserve |
| Formats | HEIC conversion using optional heic2any | Preserve lazy loading |
| Frames | Classic, Monkey Mind, Booom Buddy variants, Rameshwaram Cafe variants; Sadhguru frame currently commented out | Preserve list and hidden/default status |
| Per-photo state | Individual frame and crop state | Preserve |
| Crop | Drag, pinch, wheel/trackpad zoom, double-tap reset, bounds | Preserve |
| Image edits | Rotate | Preserve |
| Message | Optional message on supported frames, randomized handwriting, style reroll | Preserve |
| Output | 1200×1800 composition; printer-safe bottom strip | Preserve |
| Batch | Thumbnails, selection, add/remove, save all | Preserve |
| Delivery | Share, download, print | Preserve |
| Privacy | Browser/device-only image processing | Preserve |
| PWA | Service worker and offline assets | Preserve |

## Photo Keepsake editor

| Area | Existing capability | Migration requirement |
|---|---|---|
| Input | Single image | Preserve |
| Orientation | Portrait/landscape | Preserve |
| Crop | Drag, pinch, wheel, double-tap reset | Preserve |
| Copy | Editable headline/subline | Preserve |
| Branding | Miracle of Mind logo and QR | Preserve |
| Output | 4×6 inch at 300 DPI, PNG pHYs metadata | Preserve |
| Delivery | Download, share, print | Preserve |
| Privacy | Browser/device-only image processing | Preserve |

## Repository assets to preserve

- Root icons, logo and manifest.
- Fonts under `fonts/`.
- `frames/` artwork.
- `frames-data.js` and `logo-data.js` fallbacks until file:// support is explicitly retired.
- `lib/heic2any.min.js`.
- Photo Keepsake assets and `assets-data.js` fallback.
- PWA cache behavior and all offline dependencies.

## Explicitly unverified

- Whether a richer offerings calendar or region/venue data exists in another file/branch or external source.
- Whether root page content includes external scripts or links not listed in this inventory.
- Whether any historic frame variants are intentionally archived.
- Target browsers and whether direct `file://` mode is a release requirement.
