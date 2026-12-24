# Publishing workspace

The publishing workspace is a browser-based event composer. It does not write directly to Google Sheets or store any Google credentials in the website.

## One-time setup

1. Open the private event Google Sheet as an editor.
2. Keep the existing columns in their current order:
   \`event_id, title, category, date, end_date, time, language, note, description, ongoing, venue_name, area, center, register_link, map_link\`
3. Add these columns after \`map_link\`: \`status, poster_url, photo_urls, featured, scope, mode, audience\`.
4. In \`assets/js/config.js\`, set \`sheetEditorUrl\` to the private Google Sheets editor URL. Do not use the published CSV URL here.
5. Keep the published CSV link in \`eventsCsvUrl\` unchanged unless the sheet's published tab changes.

## Publishing an event

1. Open \`/admin/\` on the site.
2. Fill the event title, category, event reach, participation mode, audience, dates, time, language and description.
3. Add one or more venues. Use one venue per row; the composer repeats the event details and keeps a shared event ID.
4. Add a public poster image URL. For Google Drive, upload the file, set General access to **Anyone with the link – Viewer**, then paste its share link. Drive file links are converted to thumbnail URLs.
5. Add past-event photos in the gallery field, one image URL per line. Add these after the program has happened; completed events with photos are automatically included in the Past moments section.
6. Choose **Published** to display it publicly or **Draft** to keep it out of the public calendar.
7. In the Admin Studio, save the private Google Sheet editor link once under **Connect your event sheet**. This is stored only in that browser. Choose **Prepare event**, then **Copy rows & open Sheet**. Paste into the first empty row below the headers.
8. The public calendar refreshes from the published CSV when visitors load the page.

## Updating or removing events

The sheet remains the source of truth. Edit a row in the private sheet to update it. For events with multiple venues, update all rows with the same \`event_id\`. To hide an event without deleting it, set \`status\` to \`draft\` (or \`hidden\`). To remove a venue, remove only that venue row. To remove an event, remove all rows with its event ID.

## Image fields

- \`poster_url\`: one image link used on the upcoming event card.
- \`photo_urls\`: multiple image links separated by a vertical bar (\`|\`) after the event; they appear in the Past moments gallery.
- Images must be viewable without requesting access. Google Drive links shared as Anyone with the link are supported. The site does not upload or host image files itself.

## Drafts and privacy

Drafts and the private Sheet editor link are held in that browser's local storage and do not sync between devices. Drafts are not published until their rows are pasted into the private sheet. Admins can also reuse a published event as the starting point for a new event. The admin page is a convenience tool, not an access-control boundary: anyone can open it. It does not write directly to the Sheet; anyone can generate rows in their browser, but only trusted Sheet editors can publish. Keep the Google Sheet private. For direct publishing, add a secured server-side or Google Apps Script publishing endpoint with editor authentication; never place a Google or GitHub secret in browser JavaScript.

## Event status

- \`published\`: public event (default if the field is blank).
- \`draft\`, \`hidden\`, \`private\`, \`unpublished\`: excluded from public pages.
- An event moves to Past moments after its end date (or event date) has passed and it has at least one gallery photo or poster.


## Event classification fields

- `scope`: `local`, `bengaluru`, `ashram`, `online`, or `global`. This controls the public reach filters. Blank values on older rows are inferred from familiar center and venue names, then default to local.
- `mode`: `in-person`, `online`, or `hybrid`.
- `audience`: brief participation guidance, for example `Open to all`, `Initiated meditators`, or `Volunteers`.

For online-only events, set the participation mode to **Online**. A physical venue name is then optional; the composer will generate an `Online` row when no venue is entered.

## Location and center conventions

Use the broad location group and the center field consistently:

- **Electronic City Sector** — choose the `local` scope. Centers in this sector are ECity, Singasandra, Chandapura and Begur (sub-center).
- **SSB · Bengaluru** — choose the `ashram` scope and set the center to `Sadhguru Sannidhi Bengaluru (SSB)`.
- **IYC · Coimbatore** — choose the `ashram` scope and set the center to `Isha Yoga Center Coimbatore (IYC)`.
- **Online** — choose the `online` scope and set the center to `Online`.

For the venue name, enter the actual building, hall or meeting place. The center field identifies which Isha center or location group it belongs to. Add multiple venues as separate rows under the same event ID when one event is offered at multiple sector centers.

Jigani and Anekal are intentionally omitted from the quick-add and supported center lists.

## Category values

Choose one of the following exact categories in the composer:

- `Sadhana Support`
- `Inner Engineering (Program)`
- `Hatha Yoga (Program)`
- `Guru Pooja (Program)`
- `Karma Sadhana (Volunteering)`
- `Sangha` — togetherness activities and community gatherings
- `Sannidhi Pooja`
- `Devi Pournami Pooja`
- `Webinar`
- `MoM Sessions`
- `Free Yoga Sessions`
- `Other`

Older published rows using broad labels such as `Sadhana`, `Seva`, `Program` or `Celebration` are normalized on the public page. The title is used to recognize specific offerings where possible, so existing sheet rows do not need to be bulk-edited.
