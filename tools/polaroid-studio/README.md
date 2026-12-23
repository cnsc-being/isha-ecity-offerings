# Polaroid Studio

This route contains the current production Polaroid editor relocated from the repository root. It intentionally retains the existing single-file implementation for the first parity milestone.

The `<base href="../../">` keeps the current root asset references working: `frames/`, `fonts/`, `logo.png`, the `*-data.js` direct-file fallbacks, and `lib/heic2any.min.js`.

Preserve the current behavior before extracting modules: multi-photo batch workflow, independent crop/frame state, rotation, HEIC support, message/handwriting options, 4×6 layout, printer-safe bottom margin, download/share/print and local-only photo processing.

Next extraction targets: frame definitions, image loading/HEIC conversion, canvas composition, gesture transforms, and export actions.
