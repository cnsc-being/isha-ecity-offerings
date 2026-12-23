# Publishing workspace

The publishing workspace is a browser-based event composer. It does not write directly to Google Sheets or store any Google credentials in the website.

## One-time setup

1. Open the private event Google Sheet as an editor.
2. Keep the existing columns in their current order:
   \`event_id, title, category, date, end_date, time, language, note, description, ongoing, venue_name, area, center, register_link, map_link\`
3. Add these four columns after \`map_link\`: \`status, poster_url, photo_urls, featured\`.
4. In \`assets/js/config.js\`, set \`sheetEditorUrl\` to the private Google Sheets editor URL. Do not use the published CSV URL here.
5. Keep the published CSV link in \`eventsCsvUrl\` unchanged unless the sheet's published tab changes.

## Publishing an event

1. Open \`/admin/\` on the site.
2. Fill the event title, category, dates, time, language and description.
3. Add one or more venues. Use one venue per row; the composer repeats the event details and keeps a shared event ID.
4. Add a public poster image URL. For Google Drive, upload the file, set General access to **Anyone with the link – Viewer**, then paste its share link. Drive file links are converted to thumbnail URLs.
5. Add past-event photos in the gallery field, one image URL per line. Add these after the program has happened; completed events with photos are automatically included in the Past moments section.
6. Choose **Published** to display it publicly or **Draft** to keep it out of the public calendar.
7. Choose **Prepare publishing rows**, then **Copy rows**. Open the private event sheet, select the first empty row below the headers, and paste.
8. The public calendar refreshes from the published CSV when visitors load the page.

## Updating or removing events

The sheet remains the source of truth. Edit a row in the private sheet to update it. For events with multiple venues, update all rows with the same \`event_id\`. To hide an event without deleting it, set \`status\` to \`draft\` (or \`hidden\`). To remove a venue, remove only that venue row. To remove an event, remove all rows with its event ID.

## Image fields

- \`poster_url\`: one image link used on the upcoming event card.
- \`photo_urls\`: multiple image links separated by a vertical bar (\`|\`) after the event; they appear in the Past moments gallery.
- Images must be viewable without requesting access. Google Drive links shared as Anyone with the link are supported. The site does not upload or host image files itself.

## Drafts and privacy

Drafts saved in the admin workspace are held in that browser's local storage and do not sync between devices. They are not published until their rows are pasted into the private sheet. The admin page is a convenience tool, not an access-control boundary: anyone can open it, but the Google Sheet must remain private to trusted editors.

## Event status

- \`published\`: public event (default if the field is blank).
- \`draft\`, \`hidden\`, \`private\`, \`unpublished\`: excluded from public pages.
- An event moves to Past moments after its end date (or event date) has passed and it has at least one gallery photo or poster.
