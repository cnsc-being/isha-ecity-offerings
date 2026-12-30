import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const homepage = readFileSync(resolve(here, "../index.html"), "utf8");
const appScript = readFileSync(resolve(here, "../assets/js/app.js"), "utf8");
const memoryAlbums = JSON.parse(readFileSync(resolve(here, "../assets/data/memories.json"), "utf8"));
const source = readFileSync(resolve(here, "../assets/js/data.js"), "utf8")
  .replace(/^export\s+/gm, "");
const data = new Function(source + `
  return {
    SHEET_COLUMNS,
    EVENT_CATEGORIES,
    EVENT_ORGANIZERS,
    EVENT_MODES,
    parseCsv,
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
  assert.equal(data.normalizeDate("03/01/27"), "2027-01-03");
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

  assert.equal(event.organizer, "Multiple organisers");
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
test("public-facing site branding is Isha Electronic City Sector", () => {
  assert.match(homepage, /<title>Isha Electronic City Sector/);
  assert.match(homepage, /Isha <em>Electronic City Sector<\/em>/);
  assert.match(homepage, /<small>SADHANA · SEVA · SANGHA<\/small>/);
  assert.doesNotMatch(homepage, /Isha ECity/);
});
test("the live homepage keeps the simple calendar layout and app/social links", () => {
  for (const id of ["date-strip","centre-filter","category-filter","mode-filter","search-filter","events-grid","memories","event-dialog"]) {
    assert.match(homepage, new RegExp('id="' + id + '"'));
  }
  for (const id of ["organizer-filters","category-filters","mode-filters","filter-dialog","venue-filter","language-filter","audience-filter"]) {
    assert.doesNotMatch(homepage, new RegExp('id="' + id + '"'));
  }
  for (const handle of ["isha.electronic.city","isha.singasandra","isha.chandapura"]) assert.ok(homepage.includes(handle));
  assert.ok(homepage.includes("miracleofmind.org"));
  assert.ok(homepage.includes("apps.apple.com/in/app/sadhguru-yoga-meditation"));
  assert.ok(homepage.includes("play.google.com/store/apps/details?id=com.ishafoundation.app"));
  assert.ok(homepage.includes("assets/images/isha-logo.webp"));
  assert.ok(homepage.includes("assets/images/miracle-of-mind-icon.webp"));
  assert.ok(appScript.includes("#centre-filter"));
  assert.ok(appScript.includes("assets/data/memories.json"));
});

test("public filter vocabularies mirror the complete Lists tab values", () => {
  assert.deepEqual(data.EVENT_ORGANIZERS, [
    "Electronic City Sector",
    "Isha Electronic City",
    "Isha Singasandra",
    "Isha Chandapura",
    "Sadhguru Sannidhi Bengaluru (SSB)",
    "Isha Yoga Center Coimbatore (IYC)"
  ]);
  assert.deepEqual(data.EVENT_CATEGORIES, [
    "Sadhana Support",
    "Inner Engineering (Program)",
    "Hatha Yoga (Program)",
    "Guru Pooja (Program)",
    "Karma Sadhana (Volunteering)",
    "Sangha",
    "Sannidhi Pooja",
    "Sadhguru Darshan",
    "Devi Pournami Pooja",
    "Webinar",
    "MoM Sessions",
    "Free Yoga Sessions",
    "Other"
  ]);
  assert.deepEqual(data.EVENT_MODES, ["in-person","online","Online/In-person"]);
});

test("the public feed accepts the exact 18-column Events sheet headers", () => {
  assert.deepEqual(data.SHEET_COLUMNS, [
    "event_id","event_title","event_category","event_organizer",
    "event_start_date","event_end_date","event_timings","event_language",
    "event_audience","event_description","note","mode","status","poster_url",
    "featured","venue","register_link","map_link"
  ]);
  assert.equal(data.hasEventsCsvHeader('"event_id","event_title","event_start_date"'), true);
  assert.equal(data.hasEventsCsvHeader('"event_id","event_category","venue"'), false);
});

test("new sheet rows group into one multi-venue event and retain venue links", () => {
  const common = {
    event_id: "evt-monthly-satsang-2027-01-03-3yty",
    event_title: "In-person Monthly Satsang",
    event_category: "Sadhana Support",
    event_start_date: "03/01/27",
    event_end_date: "2027-01-03",
    event_timings: "7:30 - 9:45 AM",
    event_language: "English",
    event_audience: "Only Shambhavi Initiated",
    event_description: "Start the New Year with a powerful experience of Shambhavi!",
    note: "Please be seated at least 10 minutes early.",
    mode: "in-person",
    status: "published",
    poster_url: "https://static.sadhguru.org/d/46272/1711957856-image-5.png",
    featured: "yes"
  };
  const rows = [
    {...common,event_organizer:"Electronic City",venue:"Incture Technologies, Near Infosys Metro, Electronic City",register_link:"https://isha.sadhguru.org/in/en/program-details?id=1207769",map_link:"https://maps.app.goo.gl/W6hdpzawiumeRycw7"},
    {...common,event_organizer:"Singasandra",venue:"Salarpuria Cadenza Apartments, Near Kudlu Metro, Kudlu gate",register_link:"http://isha.sadhguru.org/in/en/program-details?id=1207782",map_link:"https://maps.app.goo.gl/wxDNFFdaWz6jSQ2z8"},
    {...common,event_organizer:"Chandapura",venue:"Little Millennium Preschool, Marsur Gate, Chandapura",register_link:"http://isha.sadhguru.org/in/en/program-details?id=1207781",map_link:"https://maps.app.goo.gl/CwWoL5V78zVsF8vc9"},
    {...common,event_organizer:"Singasandra",venue:"Prakriti Yoga Studio, Eagle Residential Layout, Begur-Koppa Road",register_link:"https://isha.sadhguru.org/in/en/program-details?id=1207772",map_link:"https://maps.app.goo.gl/UpmzWZ9DpiRE2FHJ6"}
  ];
  const [event] = data.groupEvents(rows);
  assert.equal(event.title, "In-person Monthly Satsang");
  assert.equal(event.category, "Sadhana Support");
  assert.equal(event.date, "2027-01-03");
  assert.equal(event.organizer, "Electronic City Sector");
  assert.deepEqual(event.organizers, ["Isha Electronic City","Isha Singasandra","Isha Chandapura"]);
  assert.equal(event.venues.length, 4);
  assert.equal(event.venues[0].registerLink, rows[0].register_link);
  assert.equal(event.venues[3].mapLink, rows[3].map_link);
  assert.equal(event.featured, true);
});

test("Sadhguru Darshan is a category and Online/In-person maps to the hybrid filter", () => {
  const [event] = data.groupEvents([{
    event_id: "sadhguru-darshan",
    event_title: "Sadhguru Darshan Livestream",
    event_category: "Sadhguru Darshan",
    event_organizer: "Electronic City Sector",
    event_start_date: "25/12/26",
    mode: "Online/In-person",
    status: "published",
    venue: "Incture Technologies, Near Infosys Metro, EC-1"
  }]);
  assert.equal(event.category, "Sadhguru Darshan");
  assert.equal(event.date, "2026-12-25");
  assert.equal(event.mode, "hybrid");
});

test("new sheet statuses draft, hidden and cancelled are kept off the public calendar", () => {
  const events = data.groupEvents([
    {event_id:"draft",event_title:"Draft event",event_start_date:"2027-01-03",status:"draft"},
    {event_id:"hidden",event_title:"Hidden event",event_start_date:"2027-01-03",status:"hidden"},
    {event_id:"cancelled",event_title:"Cancelled event",event_start_date:"2027-01-03",status:"cancelled"},
    {event_id:"published",event_title:"Published event",event_start_date:"2027-01-03",status:"published"}
  ]);
  assert.deepEqual(events.map(event => event.id), ["published"]);
});


test("spreadsheet exports neutralize formula-leading event text", () => {
  assert.equal(data.sanitizeSpreadsheetCell("=HYPERLINK(\"https://example.com\")"), "'=HYPERLINK(\"https://example.com\")");
  assert.equal(data.sanitizeSpreadsheetCell("  @SUM(A1:A2)"), "'@SUM(A1:A2)");
  assert.equal(data.sanitizeSpreadsheetCell("Normal event title"), "Normal event title");
  assert.equal(data.sanitizeSpreadsheetCell("Venue\twith\tseparators"), "Venue with separators");
});

test("past-event memories are grouped by event with date, venue and photo captions", () => {
  assert.match(homepage, /PAST EVENTS/);
  assert.match(homepage, /Moments from our community/);
  assert.match(appScript, /memory-photo-track/);
  assert.equal(memoryAlbums.length, 2);
  assert.equal(memoryAlbums[0].id, "world-meditation-day-2026-12-21");
  assert.equal(memoryAlbums[0].title, "World Meditation Day Celebrations");
  assert.equal(memoryAlbums[0].date_label, "21 December 2026");
  assert.equal(memoryAlbums[0].location, "The Rameshwaram Cafe, Bommasandra");
  assert.equal(memoryAlbums[0].photos.length, 4);
  for (const photo of memoryAlbums[0].photos) assert.match(photo.image_url, /^\.\/assets\/memories\/world-meditation-day-gallery-/);
});

test("Electronic City Weekend Karma Sadhana appears as a separate past-event album", () => {
  const album = memoryAlbums.find(item => item.id === "electronic-city-weekend-karma-sadhana-2026-12-19");
  assert.ok(album);
  assert.equal(album.title, "Electronic City Weekend Karma Sadhana");
  assert.equal(album.date_label, "19–20 December 2026");
  assert.equal(album.location, "Sadhguru Sannidhi Bengaluru");
  assert.match(album.caption, /35\+ meditators/);
  assert.match(album.caption, /Miracle of Mind/);
  assert.equal(album.photos.length, 4);
  for (const photo of album.photos) assert.match(photo.image_url, /^\.\/assets\/memories\/weekend-karma-sadhana-/);
});
