# Publishing workspace

The publishing workspace is a browser-based event composer. It does not write directly to Google Sheets or store any Google credentials in the website.

## One-time setup

1. Open the private event Google Sheet as an editor.
2. Keep the current 22 columns in their existing order.
3. Append one new column after \`audience\`: \`organizer\` (column W). Do not move or delete existing columns.
4. In \`assets/js/config.js\`, set \`sheetEditorUrl\` to the private Google Sheets editor URL. Do not use the published CSV URL here.
5. Keep the published CSV link in \`eventsCsvUrl\` unchanged unless the sheet's published tab changes.

## Publishing an event

1. Open \`/admin/\` on the site.
2. Fill the event title, category, organiser, participation mode, audience, dates, time, language and description.
3. Add one or more actual venues. Each venue has its own venue name, map link and registration link. The organiser is selected once for the event and repeated on each venue row.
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

## Organiser, venue and participation fields

The event-level `organizer` field answers **who is conducting or organising this offering?** Choose one exact value:

- `Electronic City Sector`
- `ECity Center`
- `Singasandra Center`
- `Chandapura Center`
- `Begur Sub-center`
- `Sadhguru Sannidhi Bengaluru (SSB)`
- `Isha Yoga Center Coimbatore (IYC)`
- `Other / Joint`

The venue-level `venue_name` field answers **where is this event physically happening?** Enter only the actual hall, school, cafe, building or venue name. Do not repeat the organiser or center in the venue field unless the event is taking place there. Add multiple venues as separate rows under the same event ID; the organiser is repeated for each row.

For online-only events, choose `mode=online`. The venue name can be blank. Online is not an organiser.

The existing `area`, `center` and `scope` columns are retained in their current positions for backwards compatibility. New rows leave them blank. Existing published rows without an organiser value are mapped from those legacy fields when possible; the sheet does not need a bulk migration.

## Participation fields

- `mode`: `in-person`, `online`, or `hybrid`.
- `audience`: brief participation guidance, for example `Open to all`, `Initiated meditators`, or `Volunteers`.
- `status`: `published`, `draft`, `hidden`, `private`, or `unpublished`.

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
