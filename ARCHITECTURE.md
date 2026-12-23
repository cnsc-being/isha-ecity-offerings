# Electronic City Sangha Hub — Architecture

## Product direction

A lightweight, offline-friendly, static web platform for Electronic City Sangha offerings and volunteer-created utilities. The site is a **hub**, not a single-purpose Polaroid app. Each tool is an independent feature with its own entry point, assets, styles, and application logic.

The first milestone deliberately keeps the current vanilla HTML/CSS/JavaScript + GitHub Pages deployment. No framework, bundler, backend, account, or upload service is required. This avoids breaking the existing offline and local-photo privacy behavior while creating clear boundaries for future growth.

## Existing capabilities to preserve

### Polaroid Studio (current root editor)
- Multiple image selection and per-photo frame selection.
- Existing Classic, Monkey Mind, Booom Buddy/Buddies, and Rameshwaram Cafe frame variants (including currently hidden Sadhguru artwork behavior).
- Per-image drag, pinch/scroll zoom, reset, rotation, and crop bounds.
- HEIC compatibility via the existing optional heic2any dependency.
- Per-photo message and handwriting style.
- 4 × 6 inch print composition, printer non-printable bottom allowance, 300-DPI-oriented output.
- Individual and batch export/share/print/download behavior.
- Device-local photo processing and offline/PWA support.

### Photo Keepsake Studio (current photo-keepsake tool)
- Portrait and landscape layouts.
- User-uploaded photo, drag/pinch/scroll crop adjustment, zoom, reset.
- Editable headline and subline.
- Existing Miracle of Mind logo and QR placement.
- 4 × 6 inch 300-DPI PNG generation, PNG pHYs metadata, download, share, and print.
- Device-local processing.

### Platform behavior
- GitHub Pages-compatible relative URLs.
- PWA manifest, icons, service worker, offline cache.
- Local assets and bundled fallbacks used for file:// workflows.
- Existing original artwork and fonts retained without modification.

## Proposed information architecture

- Home: current offerings, quick links, tools, useful announcements.
- Offerings: searchable/filterable list or calendar of programs by date, location, language, and category.
- Tools: directory of small utilities.
- Tools / Polaroid Studio.
- Tools / Photo Keepsake Studio.
- Resources: volunteer resources, outreach assets, shareable links.
- About / contact: local Sangha context and contribution information.

The current repository tree does not expose a separate offerings data model or calendar implementation. Therefore the platform foundation must not fabricate events. Existing content should be inventoried before migration; future offerings should be driven by structured data.

## Proposed directory layout

```
/
  index.html
  manifest.webmanifest
  sw.js
  README.md
  ARCHITECTURE.md
  assets/
    brand/
    icons/
    fonts/
    images/
  data/
    navigation.js
    offerings.js
    tools.js
  styles/
    tokens.css
    base.css
    layout.css
    components.css
  scripts/
    app.js
    router.js
    registry.js
    components/
  tools/
    polaroid-studio/
      index.html
      README.md
      app.js
      styles.css
      core/
        canvas.js
        image-loader.js
        gestures.js
        frames.js
        export.js
      data/
        frames.js
      assets/
    photo-keepsake/
      index.html
      README.md
      app.js
      styles.css
      core/
        canvas.js
        image-loader.js
        gestures.js
        export.js
      assets/
  docs/
    feature-inventory.md
    adding-a-tool.md
    deployment.md
```

The names are proposed, not an instruction to rename the live repository immediately. Existing asset paths can be kept or copied in a staged migration. Avoid moving/removing original artwork until all references and offline-cache URLs have been verified.

## Module boundaries

- **App shell:** global header, navigation, footer, responsive layout, theme tokens, accessible shared primitives.
- **Router:** small hash/path router or conventional separate tool pages. Start with normal static links; add client-side routing only when there is a clear benefit.
- **Feature registry:** metadata only (title, description, icon, href, category, status). No feature implementation in registry.
- **Data:** offerings, navigation and tool metadata separated from rendering.
- **Tool app:** owns feature-specific state, UI and interactions.
- **Core utilities:** image decoding, canvas drawing, crop transforms, gesture handling, export, download/share/print.
- **Assets:** grouped by feature; original art remains unmodified. Keep large base64 fallback bundles only where direct file:// usage is a real supported workflow.
- **PWA:** generated/precache asset manifest should be the single source of truth for service-worker assets, or at minimum be maintained next to it with a validation check.

## Design principles

1. **Progressive enhancement:** meaningful links and content work without complex JavaScript.
2. **Local-first privacy:** photo processing stays in browser memory; never add upload behavior by default.
3. **Feature isolation:** a failure in one editor must not break the hub or the other editor.
4. **Data-driven additions:** adding an offering or tool should usually mean adding one data entry, not editing several HTML files.
5. **Shared core, independent tools:** share tested generic primitives; keep each tool's workflow distinct.
6. **Small dependency surface:** vanilla JavaScript and native browser APIs remain the default.
7. **Accessible interactions:** semantic controls, visible focus, keyboard paths, reduced motion, status announcements.
8. **Performance:** lazy-load large artwork and HEIC conversion; avoid multi-megabyte base64 data in the initial page payload.
9. **Static hosting:** every path must work from a GitHub Pages project subpath, not assume domain root.
10. **No destructive migration:** preserve the current main branch and existing deploy until replacement parity is proven.

## Migration plan

### Phase 0 — Inventory (this branch)
- Capture current repository structure, feature behavior, asset references and deployment assumptions.
- Document the target architecture and acceptance checklist.
- Keep `main` untouched.

### Phase 1 — Platform shell
- Add design tokens, shared base styles, navigation and home/tools directory.
- Add structured tool metadata.
- Keep old root editor reachable through a compatibility link while new pages are validated.

### Phase 2 — Extract Polaroid Studio
- Move exact current functionality into the tool directory.
- Extract image loader/HEIC, frame metadata, renderer, crop gesture controller, and exporter.
- Preserve frame definitions and output behavior byte-for-byte where practical.
- Compare visual and functional output against the current implementation.

### Phase 3 — Extract Photo Keepsake Studio
- Move exact current functionality and assets.
- Share generic image loading, gesture, canvas and export helpers only after behavior is tested.
- Keep PNG metadata and orientation-specific print behavior.

### Phase 4 — Offerings and resources data
- Inventory the actual existing offering/calendar source and preserve all current links/content.
- Convert offerings into validated structured records.
- Add filters, category views, location/language facets, and calendar/list modes.

### Phase 5 — Quality and release
- Mobile and desktop checks; iOS Safari, Android Chrome, desktop Chrome/Safari.
- Offline install and update tests, project-subpath tests, direct-file fallback tests if still supported.
- Privacy check: no network requests for selected user photos.
- Promote new shell only after parity. Keep rollback path.

## Acceptance checklist

- All existing pages and tools remain reachable.
- All frame names and frame artwork are present and visually aligned.
- Per-photo framing state remains independent in batch mode.
- HEIC, rotation, zoom, gesture bounds and reset behave correctly.
- Save, bulk save, download, share and print all work on supported browsers.
- 4×6 output dimensions and 300-DPI metadata are retained where currently supported.
- Existing printer-safe bottom allowance remains intact for the Polaroid workflow.
- Photos never leave the device.
- Offline first-load-after-install and subsequent update behavior work.
- All links and assets resolve under the GitHub Pages repository path.
- No existing content is silently dropped.

## Future feature candidates

- Offerings calendar with list/month view, filters and shareable event URLs.
- Event detail pages with location maps, language, registration, volunteer roles, and contact links.
- Volunteer toolkit: message builder, poster copy helper, event checklist, venue checklist, QR generator.
- Campaign asset library with tags and downloadable originals.
- Simple event/attendance reporting backed by a separately chosen data source.
- Admin-friendly data editing (start with JSON/CSV or Google Sheets publishing; avoid backend until needed).
- Search across offerings, resources and tools.
- Multilingual UI/content (English/Kannada/Hindi) with locale-aware formatting.
- Installable hub and per-tool offline availability.
