export const EVENT_CATEGORIES = [
  "Sadhana Support",
  "Inner Engineering (Program)",
  "Hatha Yoga (Program)",
  "Guru Pooja (Program)",
  "Karma Sadhana (Volunteering)",
  "Sangha",
  "Sannidhi Pooja",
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
  "event_id", "title", "category", "date", "end_date", "time", "language",
  "note", "description", "ongoing", "venue_name", "area", "center",
  "register_link", "map_link", "status", "poster_url", "photo_urls", "featured",
  "scope", "mode", "audience", "organizer"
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
  return (headers.includes("title") || headers.includes("event")) &&
    (headers.includes("date") || headers.includes("start_date"));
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

  // Google Sheets locale is day/month/year (for example 25/12/2026).
  match = text.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (match) return toIso(match[3],match[2],match[1]);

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

export function normalizeScope(value, row = {}) {
  const text = String(value || "").trim().toLowerCase();
  const place = [row.venue_name,row.venue,row.area,row.center,row.location].filter(Boolean).join(" ").toLowerCase();

  // The two ashrams are both ashram destinations, even when older rows say Bengaluru.
  if (/sadhguru\s*sannidhi|\bssb\b|isha yoga center|\biyc\b|coimbatore/.test(place)) return "ashram";
  if (/online|webinar|virtual|zoom|livestream|live stream/.test(place)) return "online";

  const aliases = {
    local:"local", ecity:"local", "e-city":"local", "electronic city":"local", "electronic city sector":"local", sector:"local",
    bengaluru:"bengaluru", bangalore:"bengaluru", city:"bengaluru",
    ashram:"ashram", coimbatore:"ashram", "sadhguru sannidhi":"ashram", ssb:"ashram", iyc:"ashram",
    online:"online", webinar:"online", virtual:"online",
    global:"global", national:"global", "india-wide":"global", "isha-wide":"global"
  };
  if (aliases[text]) return aliases[text];
  if (/electronic city|ecity|singasandra|chandapura|begur/.test(place)) return "local";
  if (/bengaluru|bangalore/.test(place)) return "bengaluru";
  if (/national|india-wide|international|global/.test(place)) return "global";
  return "local";
}

export const EVENT_ORGANIZERS = [
  "Electronic City Sector",
  "ECity Center",
  "Singasandra Center",
  "Chandapura Center",
  "Begur Sub-center",
  "Sadhguru Sannidhi Bengaluru (SSB)",
  "Isha Yoga Center Coimbatore (IYC)",
  "Other / Joint"
];

export function normalizeOrganizer(value, row = {}) {
  const raw = String(value || "").trim();
  const key = raw.toLowerCase().replace(/[’']/g, "").replace(/[()]/g, "").replace(/\s+/g, " ").trim();
  const aliases = {
    "electronic city sector":"Electronic City Sector",
    "sector":"Electronic City Sector",
    "ecity sector":"Electronic City Sector",
    "electronic city":"ECity Center",
    "ecity":"ECity Center",
    "ecity center":"ECity Center",
    "singasandra":"Singasandra Center",
    "singasandra center":"Singasandra Center",
    "chandapura":"Chandapura Center",
    "chandapura center":"Chandapura Center",
    "begur":"Begur Sub-center",
    "begur sub center":"Begur Sub-center",
    "sadhguru sannidhi":"Sadhguru Sannidhi Bengaluru (SSB)",
    "sadhguru sannidhi bengaluru":"Sadhguru Sannidhi Bengaluru (SSB)",
    "ssb":"Sadhguru Sannidhi Bengaluru (SSB)",
    "sadhguru sannidhi bengaluru ssb":"Sadhguru Sannidhi Bengaluru (SSB)",
    "isha yoga center":"Isha Yoga Center Coimbatore (IYC)",
    "isha yoga center coimbatore":"Isha Yoga Center Coimbatore (IYC)",
    "iyc":"Isha Yoga Center Coimbatore (IYC)",
    "isha yoga center coimbatore iyc":"Isha Yoga Center Coimbatore (IYC)",
    "other":"Other / Joint",
    "joint":"Other / Joint",
    "other / joint":"Other / Joint"
  };
  if (EVENT_ORGANIZERS.includes(raw)) return raw;
  if (aliases[key]) return aliases[key];

  // Backward compatibility: only the old centre field represented the organiser.
  // Venue names are deliberately never used to infer who organised an event.
  const oldCenter = String(row.center || "").toLowerCase().trim();
  if (/sadhguru\s*sannidhi|\bssb\b/.test(oldCenter)) return "Sadhguru Sannidhi Bengaluru (SSB)";
  if (/isha\s*yoga\s*center|\biyc\b|coimbatore/.test(oldCenter)) return "Isha Yoga Center Coimbatore (IYC)";
  if (/begur/.test(oldCenter)) return "Begur Sub-center";
  if (/singasandra/.test(oldCenter)) return "Singasandra Center";
  if (/chandapura/.test(oldCenter)) return "Chandapura Center";
  if (/electronic\s*city\s*sector/.test(oldCenter)) return "Electronic City Sector";
  if (/electronic\s*city|\becity\b/.test(oldCenter)) return "ECity Center";
  if (/^(other|joint|other \/ joint)$/.test(oldCenter)) return "Other / Joint";

  // Legacy local scope was used for the Electronic City Sector as a whole.
  if (String(row.scope || "").toLowerCase() === "local") return "Electronic City Sector";
  return "Other / Joint";
}

export function normalizeMode(value, scope, row = {}) {
  const text = String(value || "").trim().toLowerCase().replace(/_/g, "-");
  if (["online","virtual"].includes(text)) return "online";
  if (["hybrid","both"].includes(text)) return "hybrid";
  if (["in-person","in person","onsite","on-site"].includes(text)) return "in-person";
  const place = [row.venue_name,row.venue,row.area,row.center,row.location].filter(Boolean).join(" ").toLowerCase();
  return scope === "online" || /online|webinar|virtual|zoom|livestream|live stream/.test(place) ? "online" : "in-person";
}

export function groupEvents(rows) {
  const grouped = new Map();
  rows.forEach(row => {
    const title = row.title || row.event || "";
    if (!title) return;
    const rawDate = row.date || row.start_date || "";
    const date = normalizeDate(rawDate);
    const dateWarning = Boolean(String(rawDate).trim()) && !date;
    const rawEndDate = row.end_date || "";
    const parsedEndDate = normalizeDate(rawEndDate);
    const endDate = parsedEndDate && date && parsedEndDate >= date ? parsedEndDate : "";
    const id = row.event_id || row.id || (title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + date);
    if (!grouped.has(id)) {
      grouped.set(id, {
        id, title, category: normalizeCategory(row.category || row.cat || "", title),
        date, dateWarning, endDate,
        time: normalizeSheetTime(row.time || ""), language: row.language || row.lang || "",
        note: row.note || "", description: row.description || row.desc || "",
        ongoing: truthy(row.ongoing), status: String(row.status || "published").trim().toLowerCase(),
        poster: normalizeImageUrl(row.poster_url || row.poster || ""),
        photos: parseImageList(row.photo_urls || row.photos || row.gallery_photos || ""),
        featured: truthy(row.featured),
        organizer: "Other / Joint",
        _explicitOrganizers: new Set(),
        _legacyOrganizers: new Set(),
        scope: normalizeScope(row.scope || row.reach || row.region, row),
        mode: normalizeMode(row.mode || row.format, normalizeScope(row.scope || row.reach || row.region, row), row),
        audience: row.audience || row.eligibility || "Open to all",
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
    if (!event.time && row.time) event.time = normalizeSheetTime(row.time);
    if (!event.language && (row.language || row.lang)) event.language = row.language || row.lang;
    const explicitOrganizer = row.organizer || row.organiser;
    if (explicitOrganizer) {
      event._explicitOrganizers.add(normalizeOrganizer(explicitOrganizer, row));
    } else if (!event._explicitOrganizers.size) {
      event._legacyOrganizers.add(normalizeOrganizer("", row));
    }

    const venueName = row.venue_name || row.venue || "";
    const registerLink = row.register_link || row.link || "";
    const mapLink = row.map_link || row.map || "";
    if (venueName || registerLink || mapLink) {
      const venue = { name: venueName, registerLink, mapLink };
      const duplicate = event.venues.some(item => item.name === venue.name && item.registerLink === venue.registerLink);
      if (!duplicate) event.venues.push(venue);
    }
    if (!event.poster && row.poster_url) event.poster = normalizeImageUrl(row.poster_url);
    if (!event.photos.length && (row.photo_urls || row.photos)) event.photos = parseImageList(row.photo_urls || row.photos);
    if (truthy(row.featured)) event.featured = true;
  });
  return [...grouped.values()]
    .filter(event => !["draft", "hidden", "private", "unpublished", "cancelled", "canceled"].includes(event.status))
    .map(event => {
      const explicitOrganizers = [...event._explicitOrganizers];
      if (explicitOrganizers.length === 1) {
        event.organizer = explicitOrganizers[0];
      } else if (explicitOrganizers.length > 1) {
        event.organizer = "Other / Joint";
        event.organizerConflict = true;
      } else {
        const legacy = [...event._legacyOrganizers];
        const sectorCenters = new Set([
          "Electronic City Sector","ECity Center","Singasandra Center",
          "Chandapura Center","Begur Sub-center"
        ]);
        event.organizer = legacy.length > 1 && legacy.every(value => sectorCenters.has(value))
          ? "Electronic City Sector"
          : (legacy.length === 1 ? legacy[0] : "Other / Joint");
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