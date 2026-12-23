# Feature inventory and parity checklist

This inventory combines current photo-tool source with offerings/calendar implementations recovered from repository history. The recovered calendar bundle is restored for compatibility but still needs browser and live-sheet verification.

## Offerings calendar

| Area | Existing requirement/capability | Migration requirement |
|---|---|---|
| Data source | Published Google Sheets CSV | Volunteers edit Sheet; no redeploy |
| Reliability | Built-in fallback list and live/saved status | Preserve; add stale-data warning |
| Multi-venue | One row per venue grouped by shared `event_id` | Preserve one event with multiple locations |
| Filters | Category, centre/location, month and selected date | Preserve |
| Calendar | Date selection, event markers and date ranges | Preserve; validate ribbon behavior |
| Sections | Nearest upcoming offering, upcoming, recent happenings, on-the-horizon | Preserve |
| Event state | Confirmed, Coming Soon, ongoing, past/recent | Preserve automatic date-based classification |
| Details | Description, note, expandable details and poster/image | Preserve |
| Locations | Venue name, area/centre and optional exact map URL | Preserve each venue's own map link |
| Actions | Join, register, volunteer, offer seva, know more, view moments, WhatsApp group | Preserve arbitrary configured action lists |
| Language | Language field | Display/filter when useful |
| Multi-day | Start/end dates and all-day events | Preserve complete date coverage |
| Hosting | Public read-only Sheet and static GitHub Pages | Keep the simple static deployment |

The December 1 calendar bundle is now at `offerings/calendar-app.html`, in its own navigation wrapper at `offerings/index.html`. It is a compatibility artifact. Extract readable source modules after verifying the current published Sheet and browser behavior; do not edit the generated bundle directly.

### Known historical data contracts

The older CSV contract includes `event_id`, `title`, `category`, `date`, `end_date`, `time`, `language`, `note`, `description`, `ongoing`, `venue_name`, `area`, `center`, `register_link` and `map_link`.

The earlier JSON implementation used `offerings` and `recentHappenings`, optional `comingSoon`, arrays of `tags`, `actions` and `details`, optional `image`, and either string or object `location`. It automatically moved past confirmed entries into Recent Happenings and rendered a date ribbon. See `docs/offerings-data-model.md`.

## Polaroid Studio

| Area | Existing capability | Migration requirement |
|---|---|---|
| Input | Multi-file image selection | Preserve |
| Formats | HEIC conversion using optional heic2any | Preserve lazy loading |
| Frames | Classic, Monkey Mind, Booom Buddy variants, Rameshwaram Cafe variants; Sadhguru frame currently hidden | Preserve all definitions and visibility |
| Per-photo state | Individual frame and crop state | Preserve |
| Crop | Drag, pinch, wheel/trackpad zoom, double-tap reset and bounds | Preserve |
| Image edits | Rotate | Preserve |
| Message | Optional message on supported frames, randomized handwriting and style reroll | Preserve |
| Output | 1200×1800 composition and printer-safe bottom strip | Preserve |
| Batch | Thumbnails, selection, add/remove and Save all | Preserve |
| Delivery | Share, download and print | Preserve |
| Privacy | Browser/device-only image processing | Preserve |
| PWA | Offline support and local assets | Preserve |

## Photo Keepsake Studio

| Area | Existing capability | Migration requirement |
|---|---|---|
| Input | Single image | Preserve |
| Orientation | Portrait/landscape | Preserve |
| Crop | Drag, pinch, wheel and double-tap reset | Preserve |
| Copy | Editable headline/subline | Preserve |
| Branding | Miracle of Mind logo and QR | Preserve |
| Output | 4×6 inch at 300 DPI, PNG pHYs metadata | Preserve |
| Delivery | Download, share and print | Preserve |
| Privacy | Browser/device-only image processing | Preserve |

## Assets and compatibility

- Root icons, logo and PWA manifest.
- Fonts under `fonts/`.
- `frames/` artwork.
- `frames-data.js` and `logo-data.js` fallbacks until direct-file support is explicitly retired.
- `lib/heic2any.min.js`.
- Photo Keepsake assets and `assets-data.js` fallback.
- Existing `/photo-keepsake/` URL alongside the canonical new `/tools/photo-keepsake/` entry.
- Original artwork is retained in place; no image asset was regenerated or modified.
- All existing offline dependencies must remain in the PWA cache.

## Verification still required

- Confirm the current Google Sheet is still published at the URL embedded in the recovered calendar.
- Validate exact current sheet headers; the documented CSV schema predates the restored December calendar.
- Check whether the live sheet has new fields/actions not captured in fallback data.
- Browser-test the recovered calendar bundle inside the new wrapper.
- Test both relocated photo-tool pages on desktop and mobile, including iOS image share/print.
- Verify service-worker installation and offline cache size/performance.
