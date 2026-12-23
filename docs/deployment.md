# Deployment and PWA notes

## Current deployment

The repository is a static site intended for GitHub Pages. Keep relative asset URLs and ensure the site works under a project path such as `/<repository-name>/`.

## Service worker

The current service worker uses a manually maintained cache version and static file list. During restructuring:

- Keep a single explicit list of critical offline resources.
- Bump the cache version whenever the precache manifest changes.
- Do not precache every large artwork variant on the hub's first visit; consider per-tool lazy caching or a versioned asset manifest.
- Avoid deleting old caches until the new shell and tool entry points have been verified.
- Use network-first for navigational HTML where appropriate and cache-first for versioned static assets; retain a graceful offline fallback.
- Never cache user-selected photo blobs or generated files.

## Release checklist

- GitHub Pages source and base path confirmed.
- Landing page, each tool, manifest and icons load.
- Refresh on nested tool URLs returns the intended page.
- Service worker installs successfully and handles update activation.
- Offline opening works after first successful online visit.
- No missing URLs due to repository renaming or leading-slash paths.
