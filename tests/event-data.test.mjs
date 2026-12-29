import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(here, "../assets/js/data.js"), "utf8")
  .replace(/^export\\s+/gm, "");
const data = new Function(source + `
  return {
    normalizeDate,
    normalizeCategory,
    normalizeOrganizer,
    sanitizeSpreadsheetCell,
    hasEventsCsvHeader,
    groupEvents,
    eventEndDate,
    isPastEvent,
    isUpcomingEvent,
    formatDate
  };
`)();

const TODAY = "2026-12-29";

test("normalizes Google Sheets and common date formats to ISO dates", () => {
  assert.equal(data.normalizeDate("25/12/2026"), "2026-12-25");
  assert.equal(data.normalizeDate("25-12-2026"), "2026-12-25");
  assert.equal(data.normalizeDate("2026-12-25"), "2026-12-25");
  assert.equal(data.normalizeDate("2026-12-25T18:00:00+05:30"), "2026-12-25");
  assert.equal(data.normalizeDate("Fri, 25 Dec 2026"), "2026-12-25");
  assert.equal(data.normalizeDate("December 25, 2026"), "2026-12-25");
});

test("rejects impossible or unrecognised dates instead of comparing raw strings", () => {
  assert.equal(data.normalizeDate("2026-02-30"), "");
  assert.equal(data.normalizeDate("not-a-date"), "");
  assert.equal(data.normalizeDate(""), "");
});

test("a past fixed-date event expires even when ongoing=yes", () => {
  const event = data.groupEvents([{
    event_id: "sadhguru-darshan",
    title: "Sadhguru Darshan Livestream",
    category: "Other",
    date: "25/12/2026",
    ongoing: "yes",
    status: "published"
  }])[0];

  assert.equal(event.date, "2026-12-25");
  assert.equal(data.isPastEvent(event, TODAY), true);
  assert.equal(data.isUpcomingEvent(event, TODAY), false);
});

test("undated ongoing events remain available, but undated non-ongoing events do not enter Coming up", () => {
  assert.equal(data.isUpcomingEvent({ date: "", ongoing: true }, TODAY), true);
  assert.equal(data.isUpcomingEvent({ date: "", ongoing: false }, TODAY), false);
});

test("malformed dates do not enter Coming up and are visibly flagged", () => {
  const event = data.groupEvents([{
    event_id: "bad-date",
    title: "Date needs review",
    date: "31/02/2026",
    ongoing: "no",
    status: "published"
  }])[0];

  assert.equal(event.date, "");
  assert.equal(event.dateWarning, true);
  assert.equal(data.isUpcomingEvent(event, TODAY), false);
  assert.equal(data.formatDate(event), "Date needs checking");
});

test("multi-day events remain upcoming through their end date", () => {
  const event = {
    date: "2026-12-25",
    endDate: "2026-12-29",
    ongoing: false
  };

  assert.equal(data.isPastEvent(event, TODAY), false);
  assert.equal(data.isUpcomingEvent(event, TODAY), true);
  assert.equal(data.isPastEvent(event, "2026-12-30"), true);
});

test("an end date earlier than the start date cannot expire a future event", () => {
  const event = {
    date: "2027-01-03",
    endDate: "2026-12-25",
    ongoing: false
  };

  assert.equal(data.eventEndDate(event), "2027-01-03");
  assert.equal(data.isUpcomingEvent(event, TODAY), true);
});

test("legacy Monthly Satsang across four sector centres remains one sector-organised event", () => {
  const rows = [
    ["Electronic City", "Incture Technologies"],
    ["Singasandra", "Salapura Kudlu Gate"],
    ["Chandapura", "Little Millenni Mall"],
    ["Begur Sub-center", "Prakruti Yoga"]
  ].map(([center, venue_name]) => ({
    event_id: "monthly-satsang",
    title: "MONTHLY SATSANG",
    category: "Sadhana",
    date: "03/01/2027",
    center,
    scope: "local",
    venue_name,
    status: "published"
  }));

  const [event] = data.groupEvents(rows);
  assert.equal(event.category, "Sadhana Support");
  assert.equal(event.organizer, "Electronic City Sector");
  assert.equal(event.venues.length, 4);
});

test("explicit IYC organiser is independent of external venue", () => {
  const [event] = data.groupEvents([{
    event_id: "iyc-at-external-venue",
    title: "Yoga Session",
    category: "Free Yoga Sessions",
    organizer: "Isha Yoga Center Coimbatore (IYC)",
    venue_name: "Community Hall, Whitefield",
    mode: "in-person",
    status: "published"
  }]);

  assert.equal(event.organizer, "Isha Yoga Center Coimbatore (IYC)");
  assert.equal(event.venues[0].name, "Community Hall, Whitefield");
});

test("conflicting organiser values are not silently resolved to the first row", () => {
  const [event] = data.groupEvents([
    { event_id: "conflict", title: "Joint event", organizer: "ECity Center", venue_name: "Venue A" },
    { event_id: "conflict", title: "Joint event", organizer: "Isha Yoga Center Coimbatore (IYC)", venue_name: "Venue B" }
  ]);

  assert.equal(event.organizer, "Other / Joint");
  assert.equal(event.organizerConflict, true);
});

test("cancelled records with extra whitespace are excluded", () => {
  const events = data.groupEvents([{
    event_id: "cancelled",
    title: "Cancelled event",
    date: "03/01/2027",
    status: " Cancelled "
  }]);

  assert.equal(events.length, 0);
});

test("the public feed must have event-like CSV headers", () => {
  assert.equal(data.hasEventsCsvHeader('"event_id","title","date"'), true);
  assert.equal(data.hasEventsCsvHeader("<html><body>Access denied</body></html>"), false);
});

test("spreadsheet exports neutralize formula-leading event text", () => {
  assert.equal(data.sanitizeSpreadsheetCell("=HYPERLINK(\"https://example.com\")"), "'=HYPERLINK(\"https://example.com\")");
  assert.equal(data.sanitizeSpreadsheetCell("  @SUM(A1:A2)"), "'@SUM(A1:A2)");
  assert.equal(data.sanitizeSpreadsheetCell("Normal event title"), "Normal event title");
  assert.equal(data.sanitizeSpreadsheetCell("Venue\\twith\\tseparators"), "Venue with separators");
});
