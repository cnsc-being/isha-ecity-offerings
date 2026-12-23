# Electronic City Sangha Hub — Architecture

## Product direction

A lightweight, mobile-first, offline-friendly static platform for Electronic City Sangha offerings and volunteer-created tools. The repository has three product areas:

1. **Offerings** — programmes, sadhana, seva opportunities and Sangha gatherings.
2. **Tools** — small utilities for community activities and outreach.
3. **Hub** — one clear home connecting both.

The first redesign intentionally stays framework-free and GitHub Pages-compatible. No backend, account system, image upload service, build pipeline or SPA router is required. Each feature has its own static route; shared styles, metadata and navigation logic live in common files.

## What already exists and must not be lost

### Offerings calendar — recovered legacy product

The last calendar implementation was removed from the December 2026 `main` branch when the repository was repurposed for photo tools. It has been recovered from Git history and restored under `offerings/calendar-app.html`, wrapped by `offerings/index.html`.

The historical page reads a published Google Sheets CSV. Its key behaviors include:
- Live spreadsheet data with a built-in event fallback and visible source status.
- One CSV row per venue, grouped by shared `event_id` into one event with multiple locations.
- Category, location/centre, month and selected-date filters.
- Event detail view, venue/map links, registration links and configured actions.
- Date ranges, ongoing offerings, event language and notes.
- The April predecessor also supported a nearest upcoming offering, upcoming and recent-happenings sections, an on-the-horizon section for Coming Soon items, a calendar ribbon, image/poster cards, expandable details and automatic movement of past items into recent happenings.
- Earlier schema used `offerings` and `recentHappenings`; a separate CSV schema used `event_id`, `title`, `category`, `date`, `end_date`, `time`, `language`, `note`, `description`, `ongoing`, `venue_name`, `area`, `center`, `register_link` and `map_link`.

The restored `calendar-app.html` is a compatibility bundle, not the final maintainable source. It is kept intact while the data source and all UI behavior are validated. Extract it into readable modules in a later phase; do not hand-edit the generated bundle.

### Polaroid Studio — current root editor

- Multiple image selection and per-photo frame selection.
- Existing Classic, Monkey Mind, Booom Buddy/Buddies and Rameshwaram Cafe variants; Sadhguru artwork remains hidden as in the current production source.
- Per-photo drag, pinch/scroll zoom, reset, rotation and crop bounds.
- HEIC compatibility through optional lazy-loaded heic2any.
- Optional per-photo messages and handwriting style selection.
- 4 × 6 inch composition with the printer non-printable bottom allowance.
- Individual and batch save/share/download/print.
- Device-local photo processing; photos are not uploaded.

The current implementation is copied to `tools/polaroid-studio/index.html` with a root-relative base URL so its original asset paths continue to resolve.

### Photo Keepsake Studio

- Portrait and landscape 4 × 6 layouts.
- Photo selection and drag/pinch/scroll crop adjustment.
- Editable headline and subline.
- Existing Miracle of Mind logo and QR placement.
- 300-DPI PNG generation with PNG pHYs metadata, download, share and print.
- Device-local photo processing; photos are not uploaded.

The canonical new tool route is `tools/photo-keepsake/`. The existing `photo-keepsake/` route and assets remain in place as a compatibility source for artwork, QR, logo and bundled fallbacks.

### Platform behavior

- GitHub Pages project-subpath-safe internal URLs.
- PWA manifest, icons and service-worker offline cache.
- Existing artwork, fonts and fallback bundles retained without modifying source assets.
- The current `main` branch remains unchanged until parity is verified.

## Current branch structure

```
/
  index.html                       # New community hub home
  README.md
  ARCHITECTURE.md
  manifest.webmanifest
  sw.js
  styles/
    main.css                       # Shared hub and directory design system
  scripts/
    app.js                         # Hub navigation and tool registry rendering
  data/
    tools.json                     # Data-driven tool catalogue
  offerings/
    index.html                     # Navigation wrapper
    calendar-app.html              # Recovered self-contained calendar runtime
    README.md
  tools/
    index.html                     # Searchable tool directory
    polaroid-studio/
      index.html                   # Existing Polaroid app on its own route
    photo-keepsake/
      index.html                   # Existing Keepsake app on its own route
  photo-keepsake/                  # Original page and compatibility assets
  frames/ fonts/ lib/              # Original image/font/library assets
  frames-data.js logo-data.js      # Original file:// fallbacks
  docs/
    feature-inventory.md
    offerings-data-model.md
    adding-a-tool.md
    deployment.md
```

This initial branch intentionally keeps the existing asset directories in place and duplicates only small HTML entry points. That is safer than moving or renaming assets before all image, font, fallback and offline paths have been tested.

## Target structure after migration

```
/
  index.html
  manifest.webmanifest
  sw.js
  assets/
    brand/
    icons/
    fonts/
    shared/
  data/
    tools.json
    navigation.json
    offerings/
      events.schema.json
      fallback.json
  styles/
    tokens.css
    base.css
    layout.css
    components/
  scripts/
    app.js
    navigation.js
    registry.js
    offerings/
      csv.js
      normalize.js
      dates.js
      calendar.js
      render.js
  offerings/
    index.html
    offerings.js
    offerings.css
    components/
  tools/
    index.html
    polaroid-studio/
      index.html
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
        presets.js
      assets/
    photo-keepsake/
      index.html
      app.js
      styles.css
      core/
        canvas.js
        image-loader.js
        gestures.js
        export.js
      assets/
  docs/
```

Do not build a generic framework for code used once. Extract shared modules only when both tools have the same stable behavior and explicit inputs/outputs.

## Module boundaries

- **Hub shell:** global header, navigation, footer, responsive layout, theme tokens and accessibility primitives.
- **Feature registry:** metadata only (title, description, icon, href, category, status, tags). No implementation code.
- **Offerings ingestion:** CSV parsing, date normalization, validation, row grouping and source freshness/status.
- **Offerings domain model:** event-level fields separated from location and action collections.
- **Offerings UI:** filters, date ribbon/calendar/list views, event details and location links.
- **Tool app:** owns feature-specific state, workflow, rendering and interactions.
- **Photo core:** image decoding, canvas drawing, crop transforms, gesture handling and export. Share after parity tests.
- **PWA:** explicit, verifiable offline resource list. Bump the cache version whenever routes/assets change.

## Event data contract

The historical published CSV schema is documented in `docs/offerings-data-model.md`. Keep the live Sheet's existing column names stable until the current published headers are verified. Normalize records at ingestion into one event with one-or-more locations and actions.

The normalized event should be able to represent:
- stable ID, title, category and optional status;
- start/end date, time, ongoing and coming-soon states;
- language, note, short description, details and image/poster;
- multiple venues, each with area/centre and optional map URL;
- multiple actions such as register, join, offer seva, volunteer, know more, view moments and WhatsApp group;
- source metadata distinguishing live, fallback and stale data.

Volunteers should continue updating the Google Sheet rather than editing application code. Do not invent upcoming programme content during migration.

## Design and engineering principles

1. **Progressive enhancement:** meaningful links and content work without complex JavaScript.
2. **Local-first privacy:** user photos stay in browser memory; never upload by default.
3. **Feature isolation:** a tool failure must not break the hub or offerings page.
4. **Data-driven additions:** new tools and offerings should be metadata/data entries, not duplicated page markup.
5. **Small dependency surface:** vanilla JavaScript and native browser APIs remain the default.
6. **Accessible interactions:** semantic controls, visible focus, keyboard paths, status announcements and reduced-motion support.
7. **Performance:** lazy-load large artwork and HEIC conversion; avoid multi-megabyte base64 payloads on the hub's first load.
8. **Static hosting:** every internal URL must work beneath a GitHub Pages project path and after a repository rename.
9. **Safe evolution:** preserve `main` until functional, visual and offline parity is checked.

## Migration phases

### Phase 0 — Recovery and foundation (current branch)
- Recover the removed offerings calendar from Git history.
- Restore it at a dedicated route with a clean navigation wrapper.
- Add the new community hub, searchable tools directory and structured tool registry.
- Give the current photo editors their own routes without rewriting their core logic.
- Keep the live `main` branch unchanged.

### Phase 1 — Offerings refactor
- Extract the recovered calendar into readable modules.
- Verify that the published Google Sheet is still accessible and check its current headers.
- Preserve row grouping, multi-venue details, date/category/location/month filters, calendar behavior, upcoming/recent/Coming Soon sections, maps, registration and volunteer actions.
- Add schema validation and fixtures for CSV/date edge cases before changing the design.

### Phase 2 — Extract Polaroid Studio
- Extract image loader/HEIC, frame metadata, renderer, crop gesture controller and exporter.
- Preserve every current frame definition, per-photo state and output behavior.
- Add visual regression fixtures for frames and printer margins.

### Phase 3 — Extract Photo Keepsake Studio
- Extract orientation, crop, canvas composition, PNG metadata and output actions.
- Share generic image/gesture/export helpers only after side-by-side behavior is proven.

### Phase 4 — Extend the community platform
- Add searchable resources, volunteer toolkit and campaign asset library.
- Support English/Kannada/Hindi labels and locale-aware dates.
- Consider published Sheet/CSV editing before introducing a backend.

### Phase 5 — Quality and release
- Test iOS Safari, Android Chrome, desktop Chrome/Safari and common print flows.
- Test offline install, update activation, project-subpath URLs and nested tool routes.
- Verify that no selected-photo network requests occur.
- Promote the new shell only after parity; retain a rollback path.

## Acceptance checklist

- Volunteers can continue editing offerings in the published Google Sheet without redeploying.
- A multi-venue event remains one grouped event with venue-specific map links.
- Live/fallback status is visible; expired fallback data is not presented as current.
- All historical filters, event sections, detail content and configured actions remain.
- All Polaroid frames, individual crop state, rotation, HEIC, handwriting and batch export remain.
- Keepsake orientation, crop, editable text, logo/QR, 300-DPI PNG metadata, share and print remain.
- User photos never leave the device.
- Offline and PWA update flows work from every route.
- Every URL and asset works beneath the GitHub Pages repository path.
- No content or feature is silently dropped.

## Future feature candidates

- Volunteer message builder, poster-copy helper and event/venue checklists.
- Campaign asset library with tags, originals and usage guidance.
- QR/link utility and shareable event pages.
- Simple attendance/impact dashboard backed by an agreed data source.
- Search across offerings, resources and tools.
- Multilingual interface and content.
- Optional admin workflow for Sheets-backed content; backend only if a real need emerges.
