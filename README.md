# Isha ECity — Offerings & Community

A mobile-first community website for Isha offerings across Electronic City and nearby Bengaluru centers.

## Public experience

- Upcoming offerings with a rolling date strip
- Search, category, center and event-reach filters
- Separate views for the ECity sector, Bengaluru, ashrams, online and Isha-wide events
- Event cards with posters, time, venues and registration actions
- Shareable event detail links, audience guidance and participation mode
- Past moments gallery, automatically populated from completed events with photos
- Last-known calendar cache for temporary spreadsheet/network outages
- Responsive layout for phones, tablets and desktop
- Installable/offline app shell through a service worker

## Admin publishing workspace

Open the publishing workspace at **\`/admin/\`**.

The Admin Studio supports quick-start templates, reuse of recent events, date and center shortcuts, event details, posters, photo albums, multiple venues, drafts and publishing. It previews the public card and prepares spreadsheet rows. Admins can save their private Sheet editor link on each device, then copy rows and open the Sheet in one action.

The workspace intentionally does not contain Google credentials or write access. Google Sheets remains the source of truth and should stay private to trusted editors. See [admin/README.md](admin/README.md) for one-time setup and the publishing steps.

## Event sheet

The public page reads the published CSV configured in \`assets/js/config.js\`. Keep the current published CSV URL unless the source tab changes.

Existing columns:

\`event_id, title, category, date, end_date, time, language, note, description, ongoing, venue_name, area, center, register_link, map_link\`

Add these columns after \`map_link\`:

\`status, poster_url, photo_urls, featured, scope, mode, audience\`

Older rows continue to work: blank \`status\` is treated as published; blank poster/gallery fields simply show the designed fallback card.

### Field behaviour

- \`status\`: \`published\` (default), \`draft\`, \`hidden\`, \`private\`, or \`unpublished\`.
- \`poster_url\`: one publicly viewable image URL.
- \`photo_urls\`: multiple publicly viewable image URLs separated by \`|\`.
- \`featured\`: \`yes\` or \`no\`.
- \`scope\`: \`local\`, \`bengaluru\`, \`ashram\`, \`online\`, or \`global\`. Blank legacy values default to local; common venue/location names are used to infer wider scopes.
- \`mode\`: \`in-person\`, \`online\`, or \`hybrid\`.
- \`audience\`: short guidance such as \`Open to all\`, \`Initiated meditators\`, or \`Volunteers\`.
- \`ongoing\`: \`yes\` or \`no\`.
- Multiple venue rows share one \`event_id\`; each row defines one venue and its links.

An event appears in **Past moments** after its end date (or event date) has passed and it has at least one gallery photo or poster.

## Project structure

\`\`\`text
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
│   ├── index.html
│   ├── admin.css
│   ├── admin.js
│   └── README.md
├── manifest.webmanifest
├── sw.js
└── README.md
\`\`\`

## Configuration

In \`assets/js/config.js\`:

- \`eventsCsvUrl\`: published CSV link used by the public calendar.
- \`sheetEditorUrl\`: private Google Sheet editor link used for the admin shortcut. This stays blank until configured; it is not the public CSV URL.
- \`dateStripDays\`: number of days shown in the date strip.

## Run locally

Because the website uses ES modules, serve it through a local web server rather than opening \`index.html\` as a file. For example:

\`\`\`bash
python3 -m http.server 8000
\`\`\`

Then visit \`http://localhost:8000\`.

## Deploy

GitHub Pages is configured to serve the repository root from \`main\`. Push updates to \`main\`; the site will redeploy automatically.
