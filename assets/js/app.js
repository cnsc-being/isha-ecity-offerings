import { CONFIG } from "./config.js";
import { EVENT_CATEGORIES, EVENT_ORGANIZERS, EVENT_MODES, hasEventsCsvHeader, parseCsv, groupEvents, formatDate, isPastEvent, isUpcomingEvent, localIsoDate } from "./data.js";

const $ = selector => document.querySelector(selector);
const state = {
  events: [], view: "upcoming", category: "all", venue: "all", organizer: "all",
  mode: "all", language: "all", audience: "all", date: "", query: "",
  galleryEvent: null, galleryIndex: 0, dataNotice: ""
};
const today = localIsoDate();
const dialog = $("#event-dialog");
const lightbox = $("#lightbox");
const filterDialog = $("#filter-dialog");

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function safeUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch (_) { return ""; }
}
function slugCategory(value) {
  return String(value || "Sangha").toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
function organizerLabel(organizer) {
  if (organizer === "Multiple organisers") return "Multiple organisers";
  return organizer || "Organiser not specified";
}
function modeLabel(mode) {
  return ({"in-person":"in-person",online:"online",hybrid:"Online/In-person"})[mode || "in-person"] || "in-person";
}
function matchesOrganizer(event) {
  return state.organizer === "all" ||
    event.organizer === state.organizer ||
    (Array.isArray(event.organizers) && event.organizers.includes(state.organizer));
}
const nonUpcomingStatuses = new Set(["cancelled","canceled","complete","completed","closed"]);
function isEligibleUpcoming(event) {
  return isUpcomingEvent(event,today) && !nonUpcomingStatuses.has(event.status);
}

function dateObject(iso) {
  return new Date(iso + "T12:00:00");
}
function coversDate(event, iso) {
  return Boolean(event.date && event.date <= iso && (event.endDate || event.date) >= iso);
}
function venueLabel(event) {
  const named = event.venues.map(venue => venue.name).filter(Boolean);
  if (!named.length) return event.mode === "online" ? "Online" : "Venue to be shared";
  return named[0] + (named.length > 1 ? " +" + (named.length - 1) + " more" : "");
}
function mainRegisterLink(event) {
  const venue = event.venues.find(item => safeUrl(item.registerLink));
  return venue ? safeUrl(venue.registerLink) : "";
}
function emptyState(title, description) {
  return '<div class="empty-state"><span class="empty-symbol">✳</span><h3>' +
    escapeHtml(title) + '</h3><p>' + escapeHtml(description) + '</p></div>';
}
function toast(message) {
  const node = $("#toast");
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove("show"), 2600);
}

function renderStats() {
  const scoped = state.events.filter(matchesOrganizer);
  const upcoming = scoped.filter(isEligibleUpcoming);
  const organisers = new Set(scoped.flatMap(event => [event.organizer,...(event.organizers || [])]).filter(Boolean));
  const categories = new Set(scoped.map(event => event.category).filter(Boolean));
  $("#stat-upcoming").textContent = String(upcoming.length);
  $("#stat-centers").textContent = String(organisers.size);
  $("#stat-categories").textContent = String(categories.size);
}

function renderDateStrip() {
  const holder = $("#date-strip");
  const days = [];
  const base = dateObject(today);
  for (let offset = 0; offset < CONFIG.dateStripDays; offset++) {
    const date = new Date(base);
    date.setDate(base.getDate() + offset);
    days.push(localIsoDate(date));
  }
  holder.innerHTML = days.map((iso, offset) => {
    const date = dateObject(iso);
    const hasEvents = state.events.some(event => matchesOrganizer(event) && isEligibleUpcoming(event) && coversDate(event, iso));
    const selected = state.date === iso;
    const todayClass = iso === today ? " today" : "";
    return '<button type="button" class="date-chip' + (hasEvents ? " has-events" : "") +
      (selected ? " selected" : "") + todayClass + '" data-date="' + iso + '" aria-pressed="' + selected + '">' +
      '<span class="day-name">' + new Intl.DateTimeFormat("en-IN", {weekday:"short"}).format(date) + '</span>' +
      '<span class="day-number">' + date.getDate() + '</span>' +
      '<span class="month-name">' + (offset === 0 || date.getDate() === 1 ? new Intl.DateTimeFormat("en-IN", {month:"short"}).format(date) : "&nbsp;") + '</span>' +
      '<span class="event-dot"></span></button>';
  }).join("");
  const month = state.date ? dateObject(state.date) : base;
  $("#date-month").textContent = new Intl.DateTimeFormat("en-IN", {month:"long",year:"numeric"}).format(month);
  $("#clear-date").hidden = !state.date;
}

function renderOrganizerFilters() {
  // Show the complete sheet Lists values, even when a category has no current
  // published event. This keeps the filter vocabulary stable as events change.
  const organisers = EVENT_ORGANIZERS;
  const holder = $("#organizer-filters");
  holder.innerHTML = ['all',...organisers].map(value => {
    const label = value === "all" ? "All" : organizerLabel(value);
    const active = state.organizer === value;
    return '<button type="button" class="scope-chip' + (active ? " active" : "") +
      '" data-organizer="' + escapeHtml(value) + '" aria-pressed="' + active + '">' + escapeHtml(label) + '</button>';
  }).join("");
}
function renderFilters() {
  const scopedEvents = state.events.filter(matchesOrganizer);
  const categories = ["all", ...EVENT_CATEGORIES];
  $("#category-filters").innerHTML = categories.map(category => {
    const label = category === "all" ? "Everything" : category;
    return '<button type="button" class="filter-chip' + (state.category === category ? " active" : "") +
      '" data-category="' + escapeHtml(category) + '" aria-pressed="' + (state.category === category) + '">' +
      escapeHtml(label) + '</button>';
  }).join("");

  const venues = [...new Set(scopedEvents.flatMap(event => event.venues.map(venue => venue.name).filter(Boolean)))].sort();
  const languages = [...new Set(scopedEvents.map(event => event.language).filter(Boolean))].sort();
  const audiences = [...new Set(scopedEvents.map(event => event.audience).filter(Boolean))].sort();
  const fill = (selector, values, label, selected) => {
    const select = $(selector);
    select.innerHTML = '<option value="all">' + label + '</option>' +
      values.map(value => '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + '</option>').join("");
    select.value = values.includes(selected) ? selected : "all";
    return select.value;
  };
  state.venue = fill("#venue-filter",venues,"All venues",state.venue);
  const modeSelect = $("#mode-filter");
  const modeValues = EVENT_MODES.map(value => value === "Online/In-person" ? "hybrid" : value);
  modeSelect.innerHTML = '<option value="all">Any format</option>' +
    EVENT_MODES.map((value,index) => '<option value="' + modeValues[index] + '">' + escapeHtml(value) + '</option>').join("");
  if (!modeValues.includes(state.mode)) state.mode = "all";
  modeSelect.value = state.mode;
  state.language = fill("#language-filter",languages,"Any language",state.language);
  state.audience = fill("#audience-filter",audiences,"Any audience",state.audience);
  updateFilterCount();
  renderActiveFilters();
}

function activeFilterItems() {
  const items = [];
  if (state.date) items.push({key:"date",label:new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short"}).format(dateObject(state.date))});
  if (state.organizer !== "all") items.push({key:"organizer",label:organizerLabel(state.organizer)});
  if (state.category !== "all") items.push({key:"category",label:state.category});
  if (state.venue !== "all") items.push({key:"venue",label:state.venue});
  if (state.mode !== "all") items.push({key:"mode",label:modeLabel(state.mode)});
  if (state.language !== "all") items.push({key:"language",label:state.language});
  if (state.audience !== "all") items.push({key:"audience",label:state.audience});
  if (state.query) items.push({key:"query",label:'“' + state.query + '”'});
  return items;
}
function updateFilterCount() {
  const count = [state.venue !== "all",state.mode !== "all",state.language !== "all",state.audience !== "all",Boolean(state.query)].filter(Boolean).length;
  const badge = $("#filter-count");
  badge.textContent = String(count);
  badge.hidden = count === 0;
}
function renderActiveFilters() {
  $("#active-filters").innerHTML = activeFilterItems().map(item =>
    '<button class="active-filter" type="button" data-clear-filter="' + item.key + '">' +
    escapeHtml(item.label) + ' <span>×</span></button>'
  ).join("");
}

function driveImageFallbacks(source) {
  try {
    const url = new URL(source);
    if (url.hostname !== "drive.google.com" && url.hostname !== "drive.usercontent.google.com") return [];
    const id = url.searchParams.get("id") || url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || "";
    if (!id) return [];
    const encoded = encodeURIComponent(id);
    return [
      "https://lh3.googleusercontent.com/d/" + encoded + "=w1600",
      "https://drive.google.com/uc?export=view&id=" + encoded
    ];
  } catch (_) {
    return [];
  }
}

function attachPosterFallback(image, fallback) {
  if (!image) return;
  let attempts = driveImageFallbacks(image.dataset.originalSrc || image.src);
  image.addEventListener("error", function retryPoster() {
    const next = attempts.shift();
    if (next && next !== image.src) {
      image.src = next;
      return;
    }
    image.hidden = true;
    if (fallback) fallback.hidden = false;
  });
}

function eventCard(event) {
  const poster = event.poster
    ? '<img data-poster data-original-src="' + escapeHtml(event.poster) + '" src="' + escapeHtml(event.poster) + '" alt="Poster for ' + escapeHtml(event.title) + '" loading="lazy"><div class="poster-fallback" hidden><span class="poster-kicker">Isha ECity · Offering</span><span class="poster-title">' + escapeHtml(event.title) + '</span></div>'
    : '<div class="poster-fallback"><span class="poster-kicker">Isha ECity · ' + escapeHtml(event.category) + '</span><span class="poster-title">' + escapeHtml(event.title) + '</span></div>';
  const register = mainRegisterLink(event);
  const multipleLocations = event.venues.length > 1;
  const registrationAction = multipleLocations
    ? '<button class="card-register" type="button" data-open-event="' + escapeHtml(event.id) + '">Choose location <span>↗</span></button>'
    : (register
      ? '<a class="card-register" href="' + escapeHtml(register) + '" target="_blank" rel="noopener noreferrer">Register <span>↗</span></a>'
      : '<button class="card-register" type="button" data-open-event="' + escapeHtml(event.id) + '">Know more <span>→</span></button>');
  const cardPlace = multipleLocations ? event.venues.length + ' locations · choose yours' : venueLabel(event);
  const date = formatDate(event);
  return '<article class="event-card">' +
    '<div class="event-poster">' + poster +
      '<span class="card-category">' + escapeHtml(event.category) + '</span>' +
      (event.featured ? '<span class="featured-label">Featured</span>' : '') +
    '</div><div class="event-body">' +
      '<div class="event-meta"><span class="scope-label">' + escapeHtml(organizerLabel(event.organizer)) + '</span><span>' + escapeHtml(date) + '</span>' +
      (event.time ? '<span class="meta-sep"></span><span>' + escapeHtml(event.time) + '</span>' : '') + '</div>' +
      '<h4>' + escapeHtml(event.title) + '</h4>' +
      (event.description ? '<p class="event-desc">' + escapeHtml(event.description) + '</p>' : '') +
      '<div class="event-venue"><span class="pin">⌖</span><span>' + escapeHtml(cardPlace) + '</span></div>' +
      '<div class="card-actions"><button class="card-link" type="button" data-open-event="' + escapeHtml(event.id) + '">Event details ↗</button>' +
      registrationAction +
      '</div></div></article>';
}

function matchesFilters(event) {
  if (state.view === "upcoming" && !isEligibleUpcoming(event)) return false;
  if (!matchesOrganizer(event)) return false;
  if (state.category !== "all" && event.category !== state.category) return false;
  if (state.mode !== "all" && event.mode !== state.mode) return false;
  if (state.language !== "all" && event.language !== state.language) return false;
  if (state.audience !== "all" && event.audience !== state.audience) return false;
  if (state.venue !== "all" && !event.venues.some(venue => venue.name === state.venue)) return false;
  if (state.date && !coversDate(event, state.date)) return false;
  if (state.query) {
    const haystack = [event.title,event.category,event.description,event.note,event.language,event.audience,event.organizer,...(event.organizers || []),event.mode,
      ...event.venues.map(venue => venue.name)].join(" ").toLowerCase();
    if (!haystack.includes(state.query.toLowerCase())) return false;
  }
  return true;
}

function renderEvents() {
  const events = state.events.filter(matchesFilters).sort((a,b) => {
    const dateA = a.date || "9999-99-99", dateB = b.date || "9999-99-99";
    if (state.view === "all") return dateB.localeCompare(dateA);
    return dateA.localeCompare(dateB);
  });
  $("#results-title").textContent = state.view === "all" ? "All events" : (state.date ? "On this day" : "Coming up");
  $("#results-count").textContent = events.length + (events.length === 1 ? " offering" : " offerings");
  const eyebrow = $("#results-eyebrow"); if (eyebrow) eyebrow.textContent = state.date ? "A DAY TO LOOK FORWARD TO" : "YOUR NEXT STEPS";
  $("#events-grid").innerHTML = events.length
    ? events.map(eventCard).join("")
    : emptyState("Nothing to show just yet", state.view === "upcoming"
      ? "Try another date or clear a filter to see more offerings."
      : "There are no events matching these filters.");
  $("#load-error").hidden = Boolean(state.events.length);
  $("#load-error").textContent = "";
  document.querySelectorAll("[data-poster]").forEach(image => {
    attachPosterFallback(image,image.parentElement.querySelector(".poster-fallback"));
  });
}

function renderArchive() {
  const past = state.events.filter(event => matchesOrganizer(event) && isPastEvent(event,today) && event.photos.length)
    .sort((a,b) => (b.endDate || b.date).localeCompare(a.endDate || a.date));
  const section = $("#memories");
  section.hidden = past.length === 0;
  $("#archive-count").textContent = past.length ? past.length + (past.length === 1 ? " memory" : " memories") : "";
  $("#gallery-grid").innerHTML = past.map(event => {
    const cover = event.photos[0];
    const countLabel = event.photos.length + (event.photos.length === 1 ? " photo" : " photos");
    return '<button class="gallery-card" type="button" data-open-gallery="' + escapeHtml(event.id) + '">' +
      '<div class="gallery-cover"><img src="' + escapeHtml(cover) + '" alt="' + escapeHtml(event.title) + '" loading="lazy">' +
      '<span class="gallery-photo-count">' + escapeHtml(countLabel) + '</span></div>' +
      '<div class="gallery-info"><span class="gallery-date">' + escapeHtml(formatDate(event)) + '</span>' +
      '<h3>' + escapeHtml(event.title) + '</h3><p>' + escapeHtml(venueLabel(event)) + '</p></div></button>';
  }).join("");
}

function openEvent(id) {
  const event = state.events.find(item => item.id === id);
  if (!event) return;
  const venueRows = event.venues.map(venue => {
    const name = venue.name || (event.mode === "online" ? "Online" : "Venue to be shared");
    const map = venue.name ? (safeUrl(venue.mapLink) || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(venue.name)) : "";
    const register = safeUrl(venue.registerLink);
    return '<div class="venue-row"><div><strong>' + escapeHtml(name) + '</strong></div><div class="venue-actions">' +
      (map ? '<a href="' + escapeHtml(map) + '" target="_blank" rel="noopener noreferrer">Map ↗</a>' : '') +
      (register ? '<a href="' + escapeHtml(register) + '" target="_blank" rel="noopener noreferrer">Register ↗</a>' : '') +
      '</div></div>';
  }).join("");
  const venues = venueRows || '<div class="venue-row"><div><strong>' +
    (event.mode === "online" ? "Online offering" : "Venue to be shared") +
    '</strong></div></div>';
  const multiLocationNote = event.venues.length > 1
    ? '<p class="dialog-venue-hint">This offering is happening at ' + event.venues.length + ' venues. Choose the venue that works best for you, then use its registration link.</p>'
    : "";
  const gallery = event.photos.length ? '<div class="dialog-gallery"><h3>Event moments</h3><div class="dialog-gallery-grid">' +
    event.photos.slice(0,8).map((photo,index) => '<button type="button" data-dialog-photo="' + index + '" aria-label="View photo ' + (index+1) + '"><img src="' + escapeHtml(photo) + '" alt="" loading="lazy"></button>').join("") +
    '</div></div>' : "";
  const poster = event.poster ? '<img class="dialog-poster" data-dialog-poster data-original-src="' + escapeHtml(event.poster) + '" src="' + escapeHtml(event.poster) + '" alt="Poster for ' + escapeHtml(event.title) + '">' : "";
  $( "#dialog-content").innerHTML = poster + '<div class="dialog-content">' +
    '<div class="dialog-kicker">' + escapeHtml(event.category) + (event.featured ? " · Featured" : "") + '</div>' +
    '<h2 id="dialog-title">' + escapeHtml(event.title) + '</h2>' +
    '<div class="dialog-meta"><span>' + escapeHtml(formatDate(event)) + '</span>' +
    (event.time ? '<span>' + escapeHtml(event.time) + '</span>' : '') +
    (event.language ? '<span>' + escapeHtml(event.language) + '</span>' : '') +
    '<span>' + escapeHtml(organizerLabel(event.organizer)) + '</span><span>' + escapeHtml(modeLabel(event.mode)) + '</span></div>' +
    (event.audience ? '<div class="dialog-audience">For: ' + escapeHtml(event.audience) + '</div>' : '') +
    (event.note ? '<div class="dialog-note">' + escapeHtml(event.note) + '</div>' : '') +
    (event.description ? '<p class="dialog-description">' + escapeHtml(event.description) + '</p>' : '') +
    '<div class="dialog-share-row"><button type="button" class="dialog-share" data-share-event="' + escapeHtml(event.id) + '">Share this event ↗</button></div>' +
    '<div class="dialog-venues"><h3>' + (event.venues.length > 1 ? 'Choose a venue' : event.mode === "online" ? 'Join online' : 'Venue & registration') + '</h3>' + multiLocationNote + venues + '</div>' +
    gallery + '</div>';
  attachPosterFallback($("#dialog-content [data-dialog-poster]"),null);
  dialog.showModal();
  dialog.querySelectorAll("[data-dialog-photo]").forEach(button => {
    button.addEventListener("click", () => openLightbox(event, Number(button.dataset.dialogPhoto)));
  });
}

async function shareEvent(id) {
  const event = state.events.find(item => item.id === id);
  if (!event) return;
  const url = new URL(window.location.href);
  url.searchParams.set("event", event.id);
  url.hash = "offerings";
  const details = [event.title,formatDate(event),event.time,organizerLabel(event.organizer),venueLabel(event)].filter(Boolean).join(" · ");
  try {
    if (navigator.share) await navigator.share({title:event.title,text:details,url:url.href});
    else if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url.href);
      toast("Event link copied. Share it with your community.");
    } else window.prompt("Copy this event link",url.href);
  } catch (error) {
    if (error && error.name !== "AbortError") toast("Couldn't share this event. Please try again.");
  }
}
function updateOrganizerControls() {
  document.querySelectorAll("[data-organizer]").forEach(button => {
    const active = button.dataset.organizer === state.organizer;
    button.classList.toggle("active",active);
    button.setAttribute("aria-pressed",String(active));
  });
}
function renderAll() {
  updateOrganizerControls();
  renderOrganizerFilters();
  renderFilters();
  renderDateStrip();
  renderEvents();
  renderArchive();
}
function setOrganizer(organizer) {
  state.organizer = organizer;
  state.category = "all"; state.venue = "all"; state.mode = "all";
  state.language = "all"; state.audience = "all"; state.date = ""; state.query = "";
  $("#event-search").value = "";
  renderAll();
}
function resetFilters() {
  state.organizer = "all"; state.category = "all"; state.venue = "all"; state.mode = "all";
  state.language = "all"; state.audience = "all"; state.date = ""; state.query = "";
  $("#event-search").value = "";
  renderAll();
}
function clearOneFilter(key) {
  if (key === "date") state.date = "";
  if (key === "organizer") state.organizer = "all";
  if (key === "category") state.category = "all";
  if (key === "venue") state.venue = "all";
  if (key === "mode") state.mode = "all";
  if (key === "language") state.language = "all";
  if (key === "audience") state.audience = "all";
  if (key === "query") { state.query = ""; $("#event-search").value = ""; }
  renderAll();
}

function openLightbox(event, index) {
  const photos = event.photos.length ? event.photos : (event.poster ? [event.poster] : []);
  if (!photos.length) return;
  state.galleryEvent = event;
  state.galleryIndex = Math.min(Math.max(index,0), photos.length-1);
  renderLightbox();
  lightbox.showModal();
}
function renderLightbox() {
  if (!state.galleryEvent) return;
  const event = state.galleryEvent;
  const photos = event.photos.length ? event.photos : [event.poster];
  $("#lightbox-image").src = photos[state.galleryIndex];
  $("#lightbox-image").alt = event.title + " — photo " + (state.galleryIndex+1);
  $("#lightbox-caption").textContent = event.title + " · " + (state.galleryIndex+1) + " / " + photos.length;
  $(".lightbox-prev").disabled = photos.length < 2;
  $(".lightbox-next").disabled = photos.length < 2;
}
function stepLightbox(direction) {
  if (!state.galleryEvent) return;
  const event = state.galleryEvent;
  const count = event.photos.length || (event.poster ? 1 : 0);
  state.galleryIndex = (state.galleryIndex + direction + count) % count;
  renderLightbox();
}

function setView(view) {
  state.view = view;
  document.querySelectorAll("[data-view]").forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle("active",active);
    button.setAttribute("aria-selected",String(active));
  });
  if (view === "all" && state.date) state.date = "";
  renderDateStrip(); renderEvents(); renderActiveFilters();
}
function scrollRail(selector,direction) {
  const rail = $(selector);
  if (!rail) return;
  rail.scrollBy({left:direction * Math.max(rail.clientWidth * .78,280),behavior:"smooth"});
}

function bindInteractions() {
  $("#organizer-filters").addEventListener("click",event => {
    const button = event.target.closest("[data-organizer]");
    if (button) setOrganizer(button.dataset.organizer);
  });
  $("#date-strip").addEventListener("click",event => {
    const button = event.target.closest("[data-date]");
    if (!button) return;
    state.date = state.date === button.dataset.date ? "" : button.dataset.date;
    if (state.date) setView("upcoming");
    renderDateStrip(); renderEvents(); renderActiveFilters();
  });
  $("#today-jump").addEventListener("click",() => {
    state.date = today;
    setView("upcoming");
    renderDateStrip(); renderEvents(); renderActiveFilters();
    document.querySelector('[data-date="' + today + '"]')?.scrollIntoView({behavior:"smooth",block:"nearest",inline:"center"});
  });
  $("#category-filters").addEventListener("click",event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    state.category = button.dataset.category;
    renderFilters(); renderEvents();
  });
  $("#active-filters").addEventListener("click",event => {
    const button = event.target.closest("[data-clear-filter]");
    if (button) clearOneFilter(button.dataset.clearFilter);
  });
  $("#filters-open").addEventListener("click",() => filterDialog.showModal());
  $("#filters-close").addEventListener("click",() => filterDialog.close());
  $("#filters-done").addEventListener("click",() => filterDialog.close());
  $("#filters-reset").addEventListener("click",resetFilters);
  $("#venue-filter").addEventListener("change",event => { state.venue=event.target.value; renderEvents(); renderActiveFilters(); updateFilterCount(); });
  $("#mode-filter").addEventListener("change",event => { state.mode=event.target.value; renderEvents(); renderActiveFilters(); updateFilterCount(); });
  $("#language-filter").addEventListener("change",event => { state.language=event.target.value; renderEvents(); renderActiveFilters(); updateFilterCount(); });
  $("#audience-filter").addEventListener("change",event => { state.audience=event.target.value; renderEvents(); renderActiveFilters(); updateFilterCount(); });
  $("#event-search").addEventListener("input",event => { state.query=event.target.value.trim(); renderEvents(); renderActiveFilters(); updateFilterCount(); });
  $("#clear-date").addEventListener("click",() => { state.date=""; renderDateStrip(); renderEvents(); renderActiveFilters(); });
  document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click",() => setView(button.dataset.view)));
  $("#events-grid").addEventListener("click",event => {
    const button=event.target.closest("[data-open-event]");
    if(button) openEvent(button.dataset.openEvent);
  });
  $("#gallery-grid").addEventListener("click",event => {
    const button=event.target.closest("[data-open-gallery]");
    const eventItem = button && state.events.find(item => item.id === button.dataset.openGallery);
    if(eventItem) openLightbox(eventItem,0);
  });
  $("#dialog-content").addEventListener("click",event => {
    const button=event.target.closest("[data-share-event]");
    if(button) shareEvent(button.dataset.shareEvent);
  });
  dialog.querySelector(".dialog-close").addEventListener("click",() => dialog.close());
  dialog.addEventListener("click",event => { if(event.target===dialog) dialog.close(); });
  lightbox.querySelector(".dialog-close").addEventListener("click",() => lightbox.close());
  lightbox.addEventListener("click",event => { if(event.target===lightbox) lightbox.close(); });
  $(".lightbox-prev").addEventListener("click",() => stepLightbox(-1));
  $(".lightbox-next").addEventListener("click",() => stepLightbox(1));
  $("#events-prev").addEventListener("click",() => scrollRail("#events-grid",-1));
  $("#events-next").addEventListener("click",() => scrollRail("#events-grid",1));
  $("#memory-prev").addEventListener("click",() => scrollRail("#gallery-grid",-1));
  $("#memory-next").addEventListener("click",() => scrollRail("#gallery-grid",1));
  document.addEventListener("keydown",event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==="k") {
      event.preventDefault();
      if(!filterDialog.open) filterDialog.showModal();
      $("#event-search").focus();
    } else if(event.key==="Escape" && lightbox.open) lightbox.close();
    else if(lightbox.open && event.key==="ArrowLeft") stepLightbox(-1);
    else if(lightbox.open && event.key==="ArrowRight") stepLightbox(1);
  });
}

async function loadEvents() {
  const status = $("#data-status");
  const cacheKey = "isha-ecity-events-cache-v4";
  try {
    const response = await fetch(CONFIG.eventsCsvUrl,{cache:"no-store"});
    if (!response.ok) throw new Error("The published event sheet returned " + response.status);
    const csv = await response.text();
    if (!hasEventsCsvHeader(csv)) throw new Error("The published source did not return an event CSV.");
    const rows = parseCsv(csv);
    const nextEvents = groupEvents(rows);
    if (rows.length && !rows.some(row => String(row.event_title || row.title || row.event || "").trim())) throw new Error("The event CSV contains no usable event titles.");
    state.events = nextEvents;
    try { localStorage.setItem(cacheKey,JSON.stringify(state.events)); } catch (_) {}
    status.innerHTML = "<i></i> Live calendar";
    status.classList.remove("is-error","is-cached","is-loading");
    status.classList.add("is-live");
    if (!state.events.length) state.dataNotice = "The live sheet is connected, but it does not contain any published events yet.";
  } catch (error) {
    let cached = [];
    try {
      const saved = JSON.parse(localStorage.getItem(cacheKey) || "[]");
      if (Array.isArray(saved)) cached = saved;
    } catch (_) {}
    state.events = cached;
    if (cached.length) {
      status.innerHTML = "<i></i> Saved calendar";
      status.classList.remove("is-error","is-live","is-loading");
      status.classList.add("is-cached");
      state.dataNotice = "You're viewing the last saved calendar. Live updates are temporarily unavailable.";
    } else {
      status.innerHTML = "<i></i> Calendar unavailable";
      status.classList.remove("is-live","is-cached","is-loading");
      status.classList.add("is-error");
      state.dataNotice = "We couldn't load the live event calendar. Please check your connection or try again.";
    }
  }
  renderStats();
  renderDateStrip();
  renderFilters();
  renderEvents();
  renderArchive();
  if (state.dataNotice) {
    $("#load-error").hidden = false;
    $("#load-error").textContent = state.dataNotice;
  }
  const linkedEvent = new URLSearchParams(window.location.search).get("event");
  if (linkedEvent) openEvent(linkedEvent);
}

bindInteractions();
loadEvents();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
