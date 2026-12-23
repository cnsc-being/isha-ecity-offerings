# Offerings calendar

This route preserves the last published Electronic City sector calendar from the repository's history (December 1, 2026).

## Preserved behavior

- Live data from the published Google Sheet CSV configured in the page.
- Built-in data fallback if the sheet cannot be fetched.
- One row per venue, grouped by shared `event_id` into one event with one or more locations.
- Filters for category, location/centre, month and selected date.
- Event details, venue/map links, registration links and other configured actions.
- Ongoing offerings and date-range behavior.

## Data source

The preserved calendar has its own published CSV endpoint and fallback. Keep the sheet published to the web and avoid changing column names without updating the parser.

The current schema and migration contract are described in [the offerings data model](../docs/offerings-data-model.md).

## Migration note

This is a compatibility restoration of the self-contained compiled page recovered from Git history. It keeps the calendar working while its design and data logic are extracted into maintainable modules. Do not edit this generated page as the long-term source of truth; future changes belong in the modular implementation once parity is established.
