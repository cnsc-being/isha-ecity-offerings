export const EVENT_CATEGORIES = [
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
];

export function normalizeCategory(value, title = "") {
  const raw = String(value || "").trim();
  if (EVENT_CATEGORIES.includes(raw)) return raw;

  const key = raw.toLowerCase().replace(/[’']/g, "").replace(/&/g, "and").replace(/\s+/g, " ");
  const legacyAliases = {
    "sadhana":"Sadhana Support",
    "sadhana support":"Sadhana Support",
    "inner engineering":"Inner Engineering (Program)",
    "inner engineering (program)":"Inner Engineering (Program)",
    "hatha yoga":"Hatha Yoga (Program)",
    "hatha yoga (program)":"Hatha Yoga (Program)",
    "guru pooja":"Guru Pooja (Program)",
    "guru puja":"Guru Pooja (Program)",
    "guru pooja (program)":"Guru Pooja (Program)",
    "karma sadhana":"Karma Sadhana (Volunteering)",
    "seva":"Karma Sadhana (Volunteering)",
    "volunteering":"Karma Sadhana (Volunteering)",
    "karma sadhana (volunteering)":"Karma Sadhana (Volunteering)",
    "sangha":"Sangha",
    "community":"Sangha",
    "celebration":"Sangha",
    "sannidhi pooja":"Sannidhi Pooja",
    "sannidhi puja":"Sannidhi Pooja",
    "sadhguru darshan":"Sadhguru Darshan",
    "devi pournami pooja":"Devi Pournami Pooja",
    "devi pournami puja":"Devi Pournami Pooja",
    "webinar":"Webinar",
    "mom":"MoM Sessions",
    "miracle of mind":"MoM Sessions",
    "mom sessions":"MoM Sessions",
    "free yoga":"Free Yoga Sessions",
    "free yoga sessions":"Free Yoga Sessions"
  };

  // Explicit sheet categories take precedence over title guesses.
  // Only broad/legacy buckets such as "Program" are inferred from the title.
  if (legacyAliases[key]) return legacyAliases[key];

  const name = String(title || "").toLowerCase();
  if (/inner engineering|\bie\b/.test(name)) return "Inner Engineering (Program)";
  if (/hatha yoga|surya kriya|yogasana|bhuta shuddhi/.test(name)) return "Hatha Yoga (Program)";
  if (/guru pooja|guru puja/.test(name)) return "Guru Pooja (Program)";
  if (/sannidhi pooja|sannidhi puja/.test(name)) return "Sannidhi Pooja";
  if (/devi pournami|devi pournama|pournami pooja|purnima pooja/.test(name)) return "Devi Pournami Pooja";
  if (/miracle of mind|\bmom\b|7[- ]minute meditation/.test(name)) return "MoM Sessions";
  if (/free yoga/.test(name)) return "Free Yoga Sessions";
  if (/webinar|online session|virtual session/.test(name)) return "Webinar";
  if (/monthly satsang|satsang|get[- ]together|community gathering|sangha|celebration|music and dance/.test(name)) return "Sangha";
  if (/karma sadhana|volunteer|\bseva\b/.test(name)) return "Karma Sadhana (Volunteering)";
  if (/sadhana support|sadhana|deep dive|practice support|kriya support/.test(name)) return "Sadhana Support";

  return raw ? "Other" : "Sangha";
}

export const SHEET_COLUMNS = [
  "event_id",
  "event_title",
  "event_category",
  "event_organizer",
  "event_start_date",
  "event_end_date",
  "event_timings",
  "event_language",
  "event_audience",
  "event_description",
  "note",
  "mode",
  "status",
  "poster_url",
  "featured",
  "venue",
  "register_link",
  "map_link"
];

export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  const input = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"') {
        if (input[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(field); field = ""; }
    else if (char === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else field += char;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  if (!rows.length) return [];
  const headers = rows[0].map(keyName);
  return rows.slice(1).filter(values => values.some(value => String(value || "").trim())).map(values => {
    const record = {};
    headers.forEach((header, index) => { record[header] = String(values[index] || "").trim(); });
    return record;
  });
}

export function hasEventsCsvHeader(text) {
  const firstLine = String(text || "").replace(/^\uFEFF/,"").split(/\r?\n/,1)[0] || "";
  const headers = firstLine.split(",").map(value =>
    value.replace(/^"|"$/g,"").trim().toLowerCase().replace(/[\s-]+/g,"_")
  );
  const hasTitle = headers.includes("event_title") || headers.includes("title") || headers.includes("event");
  const hasStartDate = headers.includes("event_start_date") || headers.includes("start_date") || headers.includes("date");
  return hasTitle && hasStartDate;
}

export function keyName(value) {
  return String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
}

export function sanitizeSpreadsheetCell(value) {
  const text = String(value == null ? "" : value).replace(/[\t\r\n]+/g," ").trim();
  return /^[=+@-]/.test(text) ? "'" + text : text;
}

export function normalizeSheetTime(value) {
  const raw = String(value == null ? "" : value).trim();
  if (!raw) return "";
  // Google Sheets exports time-only cells as a fraction of one day (for example 0.75 = 6:00 PM).
  if (/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(raw)) {
    const fraction = Number(raw);
    const minutes = Math.round(fraction * 24 * 60) % (24 * 60);
    const hour24 = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const hour12 = hour24 % 12 || 12;
    return hour12 + ":" + String(minute).padStart(2,"0") + " " + (hour24 >= 12 ? "PM" : "AM");
  }
  return raw;
}

export function normalizeDate(value) {
  const text = String(value || "").trim();
  if (!text) return "";

  const toIso = (year, month, day) => {
    const y = Number(year), m = Number(month), d = Number(day);
    if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) ||
        y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return "";
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return "";
    return String(y).padStart(4,"0") + "-" + String(m).padStart(2,"0") + "-" + String(d).padStart(2,"0");
  };

  // ISO date or timestamp. Preserve the calendar date rather than shifting it by timezone.
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/);
  if (match) return toIso(match[1],match[2],match[3]);

  // Google Sheets locale is day/month/year (for example 03/01/27 or 25/12/2026).
  match = text.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2}|\d{4})$/);
  if (match) {
    const year = match[3].length === 2 ? (Number(match[3]) <= 69 ? 2000 + Number(match[3]) : 1900 + Number(match[3])) : Number(match[3]);
    return toIso(year,match[2],match[1]);
  }

  const months = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  match = text.match(/^(?:[A-Za-z]{3,9},?\s+)?(\d{1,2})\s+([A-Za-z]{3,9}),?\s+(\d{4})$/);
  if (match) return toIso(match[3],months[match[2].slice(0,3).toLowerCase()],match[1]);
  match = text.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/);
  if (match) return toIso(match[3],months[match[1].slice(0,3).toLowerCase()],match[2]);

  // Google Sheets may export a date serial if the cell format is lost.
  if (/^\d{5}(?:\.0+)?$/.test(text)) {
    const serial = Number(text);
    if (serial >= 20000 && serial <= 100000) {
      const date = new Date(Date.UTC(1899,11,30) + serial * 86400000);
      return toIso(date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate());
    }
  }
  return "";
}

export function parseImageList(value) {
  const text = String(value || "").trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed.map(item => normalizeImageUrl(item)).filter(Boolean);
  } catch (_) {}
  return text.split(/[|\n;]/).map(item => normalizeImageUrl(item)).filter(Boolean);
}

export function normalizeImageUrl(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  try {
    const url = new URL(text);
    if (!["http:", "https:"].includes(url.protocol)) return "";
    if (url.hostname === "drive.google.com") {
      const id = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || url.searchParams.get("id");
      if (id) return "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w1600";
    }
    return url.href;
  } catch (_) { return ""; }
}

function truthy(value) {
  return /^(yes|true|1|y|on)$/i.test(String(value || "").trim());
}

export const EVENT_ORGANIZERS = [
  "Electronic City Sector",
  "Isha Electronic City",
  "Isha Singasandra",
  "Isha Chandapura",
  "Sadhguru Sannidhi Bengaluru (SSB)",
  "Isha Yoga Center Coimbatore (IYC)"
];

// Exact values from the Lists tab. The public UI uses "hybrid" internally,
// but displays and exports the sheet value "Online/In-person".
export const EVENT_MODES = [
  "in-person",
  "online",
  "Online/In-person"
];

const LOCAL_CENTRE_ORGANIZERS = new Set([
  "Electronic City Sector",
  "Isha Electronic City",
  "Isha Singasandra",
  "Isha Chandapura"
]);

export function normalizeOrganizer(value, row = {}) {
  const raw = String(value || "").trim();
  const key = raw.toLowerCase().replace(/[’']/g, "").replace(/[()]/g, "").replace(/\s+/g, " ").trim();
  const aliases = {
    "electronic city sector":"Electronic City Sector",
    "sector":"Electronic City Sector",
    "ecity sector":"Electronic City Sector",
    "electronic city":"Isha Electronic City",
    "ecity":"Isha Electronic City",
    "ecity center":"Isha Electronic City",
    "isha electronic city":"Isha Electronic City",
    "singasandra":"Isha Singasandra",
    "singasandra center":"Isha Singasandra",
    "isha singasandra":"Isha Singasandra",
    "chandapura":"Isha Chandapura",
    "chandapura center":"Isha Chandapura",
    "isha chandapura":"Isha Chandapura",
    "sadhguru sannidhi":"Sadhguru Sannidhi Bengaluru (SSB)",
    "sadhguru sannidhi bengaluru":"Sadhguru Sannidhi Bengaluru (SSB)",
    "ssb":"Sadhguru Sannidhi Bengaluru (SSB)",
    "sadhguru sannidhi bengaluru ssb":"Sadhguru Sannidhi Bengaluru (SSB)",
    "isha yoga center":"Isha Yoga Center Coimbatore (IYC)",
    "isha yoga center coimbatore":"Isha Yoga Center Coimbatore (IYC)",
    "iyc":"Isha Yoga Center Coimbatore (IYC)",
    "isha yoga center coimbatore iyc":"Isha Yoga Center Coimbatore (IYC)"
  };
  if (EVENT_ORGANIZERS.includes(raw)) return raw;
  if (aliases[key]) return aliases[key];

  // Older feeds used centre names in a separate centre column.
  const oldCenter = String(row.center || "").toLowerCase().trim();
  if (/sadhguru\s*sannidhi|\bssb\b/.test(oldCenter)) return "Sadhguru Sannidhi Bengaluru (SSB)";
  if (/isha\s*yoga\s*center|\biyc\b|coimbatore/.test(oldCenter)) return "Isha Yoga Center Coimbatore (IYC)";
  if (/singasandra/.test(oldCenter)) return "Isha Singasandra";
  if (/chandapura/.test(oldCenter)) return "Isha Chandapura";
  if (/electronic\s*city\s*sector/.test(oldCenter)) return "Electronic City Sector";
  if (/electronic\s*city|\becity\b/.test(oldCenter)) return "Isha Electronic City";
  if (/begur/.test(oldCenter)) return "Electronic City Sector";
  if (String(row.scope || "").toLowerCase() === "local") return "Electronic City Sector";
  return raw;
}

export function normalizeMode(value, _scope, row = {}) {
  const text = String(value || "").trim().toLowerCase().replace(/_/g, "-").replace(/\s+/g, "");
  if (["online","virtual"].includes(text)) return "online";
  if (["hybrid","both","online/in-person","in-person/online","online+in-person"].includes(text)) return "hybrid";
  if (["in-person","inperson","onsite","on-site"].includes(text)) return "in-person";
  const category = String(row.event_category || row.category || "").toLowerCase();
  const title = String(row.event_title || row.title || "").toLowerCase();
  return /webinar|livestream|live stream/.test(category + " " + title) ? "online" : "in-person";
}

export function groupEvents(rows) {
  const grouped = new Map();
  rows.forEach(row => {
    const title = row.event_title || row.title || row.event || "";
    if (!title) return;
    const rawDate = row.event_start_date || row.date || row.start_date || "";
    const date = normalizeDate(rawDate);
    const dateWarning = Boolean(String(rawDate).trim()) && !date;
    const rawEndDate = row.event_end_date || row.end_date || "";
    const parsedEndDate = normalizeDate(rawEndDate);
    const endDate = parsedEndDate && date && parsedEndDate >= date ? parsedEndDate : "";
    const id = row.event_id || row.id || (title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + date);
    const rawMode = row.mode || row.format || "";
    if (!grouped.has(id)) {
      grouped.set(id, {
        id,
        title,
        category: normalizeCategory(row.event_category || row.category || row.cat || "", title),
        date,
        dateWarning,
        endDate,
        time: normalizeSheetTime(row.event_timings || row.time || ""),
        language: row.event_language || row.language || row.lang || "",
        note: row.note || "",
        description: row.event_description || row.description || row.desc || "",
        ongoing: false,
        status: String(row.status || "published").trim().toLowerCase(),
        poster: normalizeImageUrl(row.poster_url || row.poster || ""),
        photos: [],
        featured: truthy(row.featured),
        organizer: "",
        organizers: [],
        _explicitOrganizers: new Set(),
        _legacyOrganizers: new Set(),
        mode: normalizeMode(rawMode, "", row),
        audience: row.event_audience || row.audience || row.eligibility || "Open to all",
        venues: []
      });
    }
    const event = grouped.get(id);
    if (!event.date && date) {
      event.date = date;
      event.dateWarning = false;
    } else if (event.date && date && event.date !== date) {
      event.dateWarning = true;
    } else if (dateWarning) {
      event.dateWarning = true;
    }
    if (!event.endDate && endDate) event.endDate = endDate;
    if (!event.time && (row.event_timings || row.time)) event.time = normalizeSheetTime(row.event_timings || row.time);
    if (!event.language && (row.event_language || row.language || row.lang)) event.language = row.event_language || row.language || row.lang;
    if (!event.description && (row.event_description || row.description || row.desc)) event.description = row.event_description || row.description || row.desc;
    const explicitOrganizer = row.event_organizer || row.organizer || row.organiser;
    if (explicitOrganizer) {
      event._explicitOrganizers.add(normalizeOrganizer(explicitOrganizer, row));
    } else if (!event._explicitOrganizers.size) {
      const legacyOrganizer = normalizeOrganizer("", row);
      if (legacyOrganizer) event._legacyOrganizers.add(legacyOrganizer);
    }

    const venueName = row.venue || row.venue_name || "";
    const registerLink = row.register_link || row.link || "";
    const mapLink = row.map_link || row.map || "";
    if (venueName || registerLink || mapLink) {
      const venue = { name: venueName, registerLink, mapLink };
      const duplicate = event.venues.some(item => item.name === venue.name && item.registerLink === venue.registerLink);
      if (!duplicate) event.venues.push(venue);
    }
    if (!event.poster && row.poster_url) event.poster = normalizeImageUrl(row.poster_url);
    if (truthy(row.featured)) event.featured = true;
    if (rawMode) {
      const nextMode = normalizeMode(rawMode, "", row);
      if (nextMode !== event.mode) event.mode = "hybrid";
    }
  });

  return [...grouped.values()]
    .filter(event => !["draft", "hidden", "private", "unpublished", "cancelled", "canceled"].includes(event.status))
    .map(event => {
      const explicitOrganizers = [...event._explicitOrganizers].filter(Boolean);
      const legacyOrganizers = [...event._legacyOrganizers].filter(Boolean);
      event.organizers = explicitOrganizers.length ? explicitOrganizers : legacyOrganizers;
      if (event.organizers.length === 1) {
        event.organizer = event.organizers[0];
      } else if (event.organizers.length > 1 && event.organizers.every(value => LOCAL_CENTRE_ORGANIZERS.has(value))) {
        // A multi-centre local offering belongs to the Electronic City Sector as a whole.
        event.organizer = "Electronic City Sector";
      } else if (event.organizers.length > 1) {
        event.organizer = "Multiple organisers";
        event.organizerConflict = true;
      } else {
        event.organizer = "";
      }
      delete event._explicitOrganizers;
      delete event._legacyOrganizers;
      if (!event.venues.length && event.mode !== "online") event.venues.push({ name: "", registerLink: "", mapLink: "" });
      return event;
    });
}

export function eventEndDate(event) {
  if (!event.date) return "";
  // A malformed end date before the start date must not expire a future event.
  return event.endDate && event.endDate >= event.date ? event.endDate : event.date;
}

export function isPastEvent(event, today) {
  const endDate = eventEndDate(event);
  if (!event.date || event.dateWarning || !endDate) return false;
  // A fixed start/end date always wins over the ongoing flag.
  return endDate < (today || localIsoDate());
}

export function isUpcomingEvent(event, today) {
  if (event.dateWarning) return false;
  if (!event.date) return Boolean(event.ongoing);
  return eventEndDate(event) >= (today || localIsoDate());
}

export function localIsoDate(date) {
  const current = date || new Date();
  return current.getFullYear() + "-" + String(current.getMonth() + 1).padStart(2, "0") + "-" + String(current.getDate()).padStart(2, "0");
}

export function formatDate(event, options) {
  if (event.dateWarning) return "Date needs checking";
  if (event.ongoing && !event.date) return "Ongoing";
  if (!event.date) return "Date to be announced";
  const start = new Date(event.date + "T12:00:00");
  if (!Number.isFinite(start.getTime())) return event.date;
  const end = event.endDate ? new Date(event.endDate + "T12:00:00") : null;
  const dateOptions = options || { weekday: "short", day: "numeric", month: "short" };
  const first = new Intl.DateTimeFormat("en-IN", dateOptions).format(start);
  if (!end || event.endDate === event.date || !Number.isFinite(end.getTime())) return first;
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return new Intl.DateTimeFormat("en-IN", { day: "numeric" }).format(start) + "–" +
      new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(end);
  }
  return first + " – " + new Intl.DateTimeFormat("en-IN", dateOptions).format(end);
}