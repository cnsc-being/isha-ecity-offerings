# Isha Electronic City — Community Hub

A community-built, mobile-friendly home for Electronic City sector offerings and practical tools. It brings the original offerings calendar and the newer volunteer-created photo utilities under one clear structure.

This is an **independent, unofficial community resource**, not an official Isha Foundation website.

## What lives here

### Offerings
The offerings calendar is restored at [`/offerings/`](offerings/). The preserved December 2026 version reads from a published Google Sheet CSV, groups rows by event ID (including multi-venue events), provides category/location/month/date filtering, and keeps a built-in list available when the Sheet cannot be reached.

### Tools
- **Polaroid Studio** — multi-photo 4×6 Miracle of Mind Polaroids, artwork frames, individual crop/rotation/message controls, and batch export.
- **Photo Keepsake Studio** — portrait/landscape 4×6 photo keepsakes with editable copy, logo and QR, 300-DPI PNG export, share and print.

All selected photos are processed locally in the browser. The tools do not upload photos.

## Architecture

The repository is moving from a set of standalone pages to a static platform with clear boundaries:

- `index.html` — community hub.
- `offerings/` — event discovery and calendar.
- `tools/` — tool directory and independent tools.
- `data/` — structured metadata and content.
- `scripts/` — application orchestration.
- `styles/` — shared design system.
- `docs/` — architecture, migration and operating notes.

See [Architecture](ARCHITECTURE.md), [feature inventory](docs/feature-inventory.md), [offerings data model](docs/offerings-data-model.md), and [how to add a tool](docs/adding-a-tool.md).

## Run locally

From the repository root:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. Use a local HTTP server for the hub and offerings. The photo tools also retain their existing direct-file fallbacks.

## Deployment

The site remains framework-free and suitable for GitHub Pages. All internal routes are relative to the repository path so the project can be renamed without changing hard-coded domain-root URLs.

The redesign is being prepared on `redesign/platform-foundation`. The production `main` branch is intentionally left unchanged until feature parity and offline behavior are verified.

## Adding a tool

Follow [docs/adding-a-tool.md](docs/adding-a-tool.md). The intended workflow is: add a self-contained tool folder, add one metadata record in `data/tools.json`, then update and verify the service-worker precache list.
