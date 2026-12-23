# Isha Electronic City Offerings

A responsive calendar for Isha offerings and events across Electronic City and nearby centers.

## Features

- Rolling date strip with event indicators
- Filter offerings by category, center, month, and selected date
- Event cards with details, venue maps, and registration links
- Live event data from a published Google Sheets CSV, with a built-in fallback list
- Configurable display options for grid/list layout, date-strip length, and empty centers

## Data source

The calendar reads the published events sheet configured in the page. To change the source, update `SHEET_CSV_URL` in the calendar's embedded data script. The page falls back to its built-in event list when the sheet is unavailable.

## GitHub Pages

The site is served from the repository root using GitHub Pages on the `main` branch.

## Repository scope

This repository is for the Isha Electronic City offerings calendar. Miracle of Mind creative tools and photo/Polaroid utilities live in the separate [Miracle of Mind Studio](https://cnsc-being.github.io/miracle-of-mind-studio/) repository.
