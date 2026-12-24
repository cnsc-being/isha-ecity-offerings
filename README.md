# Isha ECity — Community Calendar

A simple, mobile-first event discovery page created by volunteers of Isha Electronic City for people of Electronic City. This is an unofficial community resource and is not an official Isha Foundation website or communication channel.

## Public experience

- Event-first layout with a swipeable horizontal date ribbon
- Organiser filters for Electronic City Sector, ECity Center, Singasandra Center, Chandapura Center, Begur Sub-center, SSB and IYC
- A separate venue filter for the actual hall, building or online venue
- Quick category chips plus a compact filter drawer for venue, participation mode, language, audience and search
- Horizontal event cards with posters, timing, locations, registration and shareable detail views; multi-location events ask people to choose a venue before registering
- A small photo reel for completed events; it appears only when real event photos are available
- Mobile-first touch scrolling with desktop rail controls
- Last-known event cache for temporary spreadsheet/network outages

## Admin publishing workspace

Open the publishing workspace at **`/admin/`**. Admin Studio supports quick-start templates, reuse of recent events, date shortcuts, organiser selection and event details, posters, photo albums, multiple venues, drafts and publishing. It previews the public card and prepares spreadsheet rows. Admins can save their private Sheet editor link on each device, then copy rows and open the Sheet in one action.

The Admin Studio is intended for trusted admins who know its direct URL; it is not linked from the public calendar. The workspace does not contain Google credentials or direct write access. Google Sheets remains the source of truth and should stay private to trusted editors. See [admin/README.md](admin/README.md) for setup and publishing steps.

## Event sheet

The public page reads the published CSV configured in `assets/js/config.js`. Keep the current published CSV URL unless the source tab changes.

Expected columns:

`event_id, title, category, date, end_date, time, language, note, description, ongoing, venue_name, area, center, register_link, map_link, status, poster_url, photo_urls, featured, scope, mode, audience, organizer`

- `status`: `published` (default), `draft`, `hidden`, `private`, or `unpublished`.
- `poster_url`: one publicly viewable event-poster URL.
- `photo_urls`: multiple publicly viewable photo URLs separated by `|`.
- `featured`: `yes` or `no`.
- `organizer`: who is organising/conducting the offering. Use one of the canonical organiser values listed below.
- `mode`: `in-person`, `online`, or `hybrid`.
- `area`, `center` and `scope`: legacy columns retained in their existing positions for compatibility. Leave them blank for new rows.
- `audience`: brief guidance such as `Open to all`, `Initiated meditators`, or `Volunteers`.
- `ongoing`: `yes` or `no`.
- Multiple venue rows share one `event_id`; each row defines one venue and its registration/map links.

Completed events appear in the photo reel only when they have at least one image in `photo_urls`. Event posters are not used as substitutes for community photos.

## Organiser and venue model

The organiser answers **who is conducting the offering?** The venue answers **where will people meet?** They are independent fields.

Use one of these exact `organizer` values:

- `Electronic City Sector`
- `ECity Center`
- `Singasandra Center`
- `Chandapura Center`
- `Begur Sub-center`
- `Sadhguru Sannidhi Bengaluru (SSB)`
- `Isha Yoga Center Coimbatore (IYC)`
- `Other / Joint`

Use `venue_name` for the actual hall, building, school, cafe, address label or other venue. Do not put an Isha center or organiser name into the venue field unless the event is physically taking place at that center. Use `register_link` and `map_link` for each venue row.

For an online offering, set `mode=online`; the physical venue name can be blank. Online is a participation mode, not an organiser.

For backward compatibility, existing rows without an `organizer` value are mapped from their old `center`, `area` and `scope` values. New rows should use `organizer` and leave the legacy fields `area`, `center` and `scope` blank. Jigani and Anekal are not part of the supported organiser choices.

## Category taxonomy

New events should use one of these exact `category` values:

- Sadhana Support
- Inner Engineering (Program)
- Hatha Yoga (Program)
- Guru Pooja (Program)
- Karma Sadhana (Volunteering)
- Sangha
- Sannidhi Pooja
- Devi Pournami Pooja
- Webinar
- MoM Sessions
- Free Yoga Sessions
- Other

Older values such as `Sadhana`, `Seva`, `Program` and `Celebration` are normalized for display. Explicit categories are preserved first (`Sadhana` becomes `Sadhana Support`, `Seva` becomes `Karma Sadhana (Volunteering)`, and `Celebration` becomes `Sangha`). Title inference is used only for broad or missing categories such as `Program`; existing spreadsheet rows do not need to be rewritten.

## Project structure

```text
isha-ecity-offerings/
├── index.html
├── assets/
│   ├── brand-mark.svg
│   ├── css/styles.css
│   └── js/
│       ├── config.js
│       ├── data.js
│       └── app.js
├── admin/
├── manifest.webmanifest
├── sw.js
└── README.md
```

## Configuration

In `assets/js/config.js`:

- `eventsCsvUrl`: published CSV link used by the public calendar.
- `sheetEditorUrl`: private Google Sheet editor link used by the Admin Studio shortcut; it is not the public CSV URL.
- `dateStripDays`: number of days shown in the rolling date ribbon.

## Run locally

Because the page uses ES modules, serve the repository through a local web server rather than opening `index.html` directly:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy

GitHub Pages serves the repository root from `main`. Push updates to `main`; the site redeploys automatically.
