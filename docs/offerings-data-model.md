# Offerings data model

## Historical source contract

The last published calendar implementation (preserved from the December 1, 2026 repository history) reads a published Google Sheets CSV. The sheet is the volunteer-editable source of truth; the page contains a saved fallback for when the CSV is unavailable.

The older repository also documented a compatible CSV format. It uses one row per venue and groups rows sharing the same `event_id` into one event.

## Fields

| Field | Purpose |
|---|---|
| `event_id` | Stable event identifier; rows with the same value are grouped |
| `title` | Event/program title |
| `category` | Sadhana, Program, Seva or Sangha |
| `date` | Start date |
| `end_date` | Optional end date for multi-day events |
| `time` | Display time or range |
| `language` | Language(s) used for the programme |
| `note` | Short eligibility/important note |
| `description` | Summary |
| `ongoing` | Indicates an always-open offering when dates are blank |
| `venue_name` | Venue for this row |
| `area` | Locality/area |
| `center` | Centre/sector filter value |
| `register_link` | Registration or participation action |
| `map_link` | Optional precise venue map URL |

The earlier data model also supported event details, images, and multiple action links. Preserve the existing sheet parser's contract until the exact published sheet headers have been checked.

## Validation rules for the modular version

- `event_id` must be non-empty and unique per logical event (repeated only for multiple venue rows).
- Dates should normalize to `YYYY-MM-DD`; accept historical day-first spreadsheet dates only at the ingestion boundary.
- `category` and `center` should use controlled values, but unknown new values must not crash rendering.
- URLs must be valid HTTP(S) links. Blank links should not render dead buttons.
- A multi-venue event should show each venue and its own map link, if available.
- Multi-day events should occupy every day in the calendar range.
- Ongoing offerings should be displayed separately from date-specific events.
- Source freshness/status must be visible: live sheet vs built-in fallback.
- Do not treat fallback rows as current if their dates have expired; show a clear stale-data state instead.

## Suggested future record shape

```json
{
  "id": "example-event",
  "title": "Example programme",
  "category": "Sadhana",
  "startDate": "2027-01-10",
  "endDate": null,
  "time": "6:30 AM – 8:00 AM",
  "languages": ["English", "Kannada"],
  "description": "Short event summary.",
  "ongoing": false,
  "locations": [
    {
      "name": "Venue name",
      "area": "Electronic City",
      "center": "Electronic City",
      "mapUrl": "https://maps.app.goo.gl/..."
    }
  ],
  "actions": [
    { "label": "Register", "url": "https://example.org/" }
  ]
}
```

This normalized shape is a proposal for the next modular implementation; it is not a claim that the current page already uses this exact structure.
