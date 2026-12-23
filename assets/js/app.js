import { CONFIG } from "./config.js";
import { parseCsv, groupEvents, formatDate, isPastEvent, localIsoDate } from "./data.js";

const $ = selector => document.querySelector(selector);
const state = {
  events: [], view: "upcoming", category: "all", center: "all", scope: "local",
  date: "", query: "", galleryEvent: null, galleryIndex: 0, dataNotice: ""
};
const today = localIsoDate();
const dialog = $("#event-dialog");
const lightbox = $("#lightbox");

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
function scopeLabel(scope) {
  return ({local:"ECity sector",bengaluru:"Bengaluru",ashram:"Ashram",online:"Online",global:"Isha-wide"})[scope || "local"] || "ECity sector";
}
function modeLabel(mode) {
  return ({"in-person":"In person",online:"Online",hybrid:"Hybrid"})[mode || "in-person"] || "In person";
}
function matchesScope(event) {
  return state.scope === "all" || (event.scope || "local") === state.scope;
}
function dateObject(iso) {
  return new Date(iso + "T12:00:00");
}
function coversDate(event, iso) {
  return Boolean(event.date && event.date <= iso && (event.endDate || event.date) >= iso);
}
function venueLabel(event) {
  const first = event.venues[0];
  if (!first) return "Details to be shared";
  const location = [first.name, first.area].filter(Boolean).join(", ");
  return location + (event.venues.length > 1 ? " +" + (event.venues.length - 1) + " more" : "");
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
  const scoped = state.events.filter(matchesScope);
  const upcoming = scoped.filter(event => !isPastEvent(event, today) && !["cancelled", "complete", "completed"].includes(event.status));
  const centers = new Set(scoped.flatMap(event => event.venues.map(venue => venue.center || venue.name).filter(Boolean)));
  const categories = new Set(scoped.map(event => event.category).filter(Boolean));
  $("#stat-upcoming").textContent = String(upcoming.length);
  $("#stat-centers").textContent = String(centers.size);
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
  holder.innerHTML = days.map(iso => {
    const date = dateObject(iso);
    const hasEvents = state.events.some(event => matchesScope(event) && coversDate(event, iso) && !isPastEvent(event, today));
    const selected = state.date === iso;
    const todayClass = iso === today ? " today" : "";
    return '<button type="button" class="date-chip' + (hasEvents ? " has-events" : "") +
      (selected ? " selected" : "") + todayClass + '" data-date="' + iso + '" aria-pressed="' + selected + '">' +
      '<span class="day-name">' + new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(date) + '</span>' +
      '<span class="day-number">' + date.getDate() + '</span>' +
      '<span class="month-name">' + (offset === 0 || date.getDate() === 1 ? new Intl.DateTimeFormat("en-IN", { month: "short" }).format(date) : "&nbsp;") + '</span>' +
      '<span class="event-dot"></span></button>';
  }).join("");
  $("#clear-date").hidden = !state.date;
}

function renderFilters() {
  const scopedEvents = state.events.filter(matchesScope);
  const categories = ["all", ...new Set(scopedEvents.map(event => event.category).filter(Boolean))];
  $("#category-filters").innerHTML = categories.map(category => {
    const label = category === "all" ? "All categories" : category;
    return '<button type="button" class="filter-chip' + (state.category === category ? " active" : "") +
      '" data-category="' + escapeHtml(category) + '" aria-pressed="' + (state.category === category) + '">' +
      escapeHtml(label) + '</button>';
  }).join("");

  const centers = [...new Set(scopedEvents.flatMap(event => event.venues.map(venue => venue.center || venue.name)).filter(Boolean))].sort();
  const select = $("#center-filter");
  const previous = state.center;
  select.innerHTML = '<option value="all">All centers</option>' + centers.map(center =>
    '<option value="' + escapeHtml(center) + '">' + escapeHtml(center) + '</option>'
  ).join("");
  select.value = centers.includes(previous) ? previous : "all";
  state.center = select.value;
}

function eventCard(event) {
  const poster = event.poster
    ? '<img data-poster src="' + escapeHtml(event.poster) + '" alt="Poster for ' + escapeHtml(event.title) + '" loading="lazy"><div class="poster-fallback" hidden><span class="poster-kicker">Isha ECity · Offering</span><span class="poster-title">' + escapeHtml(event.title) + '</span></div>'
    : '<div class="poster-fallback"><span class="poster-kicker">Isha ECity · ' + escapeHtml(event.category) + '</span><span class="poster-title">' + escapeHtml(event.title) + '</span></div>';
  const register = mainRegisterLink(event);
  const date = formatDate(event);
  return '<article class="event-card">' +
    '<div class="event-poster">' + poster +
      '<span class="card-category">' + escapeHtml(event.category) + '</span>' +
      (event.featured ? '<span class="featured-label">Featured</span>' : '') +
    '</div><div class="event-body">' +
      '<div class="event-meta"><span class="scope-label">' + escapeHtml(scopeLabel(event.scope)) + '</span><span>' + escapeHtml(date) + '</span>' +
      (event.time ? '<span class="meta-sep"></span><span>' + escapeHtml(event.time) + '</span>' : '') + '</div>' +
      '<h4>' + escapeHtml(event.title) + '</h4>' +
      (event.description ? '<p class="event-desc">' + escapeHtml(event.description) + '</p>' : '') +
      '<div class="event-venue"><span class="pin">⌖</span><span>' + escapeHtml(venueLabel(event)) + '</span></div>' +
      '<div class="card-actions"><button class="card-link" type="button" data-open-event="' + escapeHtml(event.id) + '">Event details ↗</button>' +
      (register ? '<a class="card-register" href="' + escapeHtml(register) + '" target="_blank" rel="noopener noreferrer">Register <span>↗</span></a>' : '<button class="card-register" type="button" data-open-event="' + escapeHtml(event.id) + '">Know more <span>→</span></button>') +
      '</div></div></article>';
}

function matchesFilters(event) {
  const past = isPastEvent(event, today);
  if (state.view === "upcoming" && past) return false;
  if (!matchesScope(event)) return false;
  if (state.category !== "all" && event.category !== state.category) return false;
  if (state.center !== "all" && !event.venues.some(venue => (venue.center || venue.name) === state.center)) return false;
  if (state.date && !coversDate(event, state.date)) return false;
  if (state.query) {
    const haystack = [event.title, event.category, event.description, event.note,
      ...event.venues.flatMap(venue => [venue.name, venue.area, venue.center])].join(" ").toLowerCase();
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
  $("#events-grid").innerHTML = events.length
    ? events.map(eventCard).join("")
    : emptyState("Nothing to show just yet", state.view === "upcoming"
      ? "Try another date or clear a filter to see more offerings."
      : "There are no events matching these filters.");
  $("#load-error").hidden = Boolean(state.events.length);
  $("#load-error").textContent = "";
  document.querySelectorAll("[data-poster]").forEach(image => {
    image.addEventListener("error", () => {
      image.hidden = true;
      const fallback = image.parentElement.querySelector(".poster-fallback");
      if (fallback) fallback.hidden = false;
    }, { once: true });
  });
}

function renderArchive() {
  const past = state.events.filter(event => matchesScope(event) && isPastEvent(event, today) && (event.photos.length || event.poster))
    .sort((a,b) => (b.endDate || b.date).localeCompare(a.endDate || a.date));
  $("#archive-count").textContent = past.length ? past.length + " memories" : "Community archive";
  $("#gallery-grid").innerHTML = past.length ? past.map(event => {
    const cover = event.photos[0] || event.poster;
    const countLabel = event.photos.length ? event.photos.length + (event.photos.length === 1 ? " photo" : " photos") : "Event poster";
    const location = venueLabel(event);
    return '<button class="gallery-card" type="button" data-open-gallery="' + escapeHtml(event.id) + '">' +
      '<div class="gallery-cover"><img src="' + escapeHtml(cover) + '" alt="' + escapeHtml(event.title) + '" loading="lazy">' +
      '<span class="gallery-photo-count">' + escapeHtml(countLabel) + '</span></div>' +
      '<div class="gallery-info"><span class="gallery-date">' + escapeHtml(formatDate(event)) + '</span>' +
      '<h3>' + escapeHtml(event.title) + '</h3><p>' + escapeHtml(location) + '</p></div></button>';
  }).join("") : '<div class="gallery-empty"><span class="gallery-empty-icon">✳</span><h3>Memories belong here.</h3>' +
    '<p>Photos from completed programs will appear here. Add an album in the publishing workspace and it will show up automatically.</p></div>';
}

function openEvent(id) {
  const event = state.events.find(item => item.id === id);
  if (!event) return;
  const venues = event.venues.map(venue => {
    const map = safeUrl(venue.mapLink) || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([venue.name, venue.area, venue.center].filter(Boolean).join(", "));
    const register = safeUrl(venue.registerLink);
    return '<div class="venue-row"><div><strong>' + escapeHtml(venue.name) + '</strong><small>' +
      escapeHtml([venue.area, venue.center].filter(Boolean).join(" · ")) + '</small></div><div class="venue-actions">' +
      '<a href="' + escapeHtml(map) + '" target="_blank" rel="noopener noreferrer">Map ↗</a>' +
      (register ? '<a href="' + escapeHtml(register) + '" target="_blank" rel="noopener noreferrer">Register ↗</a>' : '') +
      '</div></div>';
  }).join("");
  const gallery = event.photos.length ? '<div class="dialog-gallery"><h3>Event moments</h3><div class="dialog-gallery-grid">' +
    event.photos.slice(0,8).map((photo,index) => '<button type="button" data-dialog-photo="' + index + '" aria-label="View photo ' + (index+1) + '"><img src="' + escapeHtml(photo) + '" alt="" loading="lazy"></button>').join("") +
    '</div></div>' : "";
  const poster = event.poster ? '<img class="dialog-poster" src="' + escapeHtml(event.poster) + '" alt="Poster for ' + escapeHtml(event.title) + '">' : "";
  $("#dialog-content").innerHTML = poster + '<div class="dialog-content">' +
    '<div class="dialog-kicker">' + escapeHtml(event.category) + (event.featured ? " · Featured" : "") + '</div>' +
    '<h2 id="dialog-title">' + escapeHtml(event.title) + '</h2>' +
    '<div class="dialog-meta"><span>' + escapeHtml(formatDate(event)) + '</span>' +
    (event.time ? '<span>' + escapeHtml(event.time) + '</span>' : '') +
    (event.language ? '<span>' + escapeHtml(event.language) + '</span>' : '') +
    '<span>' + escapeHtml(scopeLabel(event.scope)) + '</span><span>' + escapeHtml(modeLabel(event.mode)) + '</span></div>' +
    (event.audience ? '<div class="dialog-audience">For: ' + escapeHtml(event.audience) + '</div>' : '') +
    (event.note ? '<div class="dialog-note">' + escapeHtml(event.note) + '</div>' : '') +
    (event.description ? '<p class="dialog-description">' + escapeHtml(event.description) + '</p>' : '') +
    '<div class="dialog-share-row"><button type="button" class="dialog-share" data-share-event="' + escapeHtml(event.id) + '">Share this event ↗</button></div>' +
    '<div class="dialog-venues"><h3>Locations & registration</h3>' + venues + '</div>' +
    gallery + '</div>';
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
  const details = [event.title,formatDate(event),event.time,venueLabel(event),scopeLabel(event.scope)].filter(Boolean).join(" · ");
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
function setScope(scope) {
  state.scope = scope;
  state.category = "all";
  state.center = "all";
  state.date = "";
  document.querySelectorAll("[data-scope]").forEach(button => {
    const active = button.dataset.scope === scope;
    button.classList.toggle("active",active);
    button.setAttribute("aria-pressed",String(active));
  });
  renderStats();
  renderFilters();
  renderDateStrip();
  renderEvents();
  renderArchive();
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
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  if (view === "all" && state.date) {
    state.date = "";
    renderDateStrip();
  }
  renderEvents();
}

function bindInteractions() {
  $("#scope-switch").addEventListener("click", event => {
    const button = event.target.closest("[data-scope]");
    if (button) setScope(button.dataset.scope);
  });
  $("#dialog-content").addEventListener("click", event => {
    const button = event.target.closest("[data-share-event]");
    if (button) shareEvent(button.dataset.shareEvent);
  });
  $("#date-strip").addEventListener("click", event => {
    const button = event.target.closest("[data-date]");
    if (!button) return;
    state.date = state.date === button.dataset.date ? "" : button.dataset.date;
    if (state.date) setView("upcoming");
    renderDateStrip();
    renderEvents();
  });
  $("#category-filters").addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    state.category = button.dataset.category;
    renderFilters();
    renderEvents();
  });
  $("#center-filter").addEventListener("change", event => { state.center = event.target.value; renderEvents(); });
  $("#event-search").addEventListener("input", event => { state.query = event.target.value.trim(); renderEvents(); });
  $("#reset-filters").addEventListener("click", () => {
    state.category = "all"; state.center = "all"; state.date = ""; state.query = "";
    $("#event-search").value = "";
    renderFilters(); renderDateStrip(); renderEvents();
  });
  $("#clear-date").addEventListener("click", () => { state.date = ""; renderDateStrip(); renderEvents(); });
  document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
  $("#events-grid").addEventListener("click", event => {
    const button = event.target.closest("[data-open-event]");
    if (button) openEvent(button.dataset.openEvent);
  });
  $("#gallery-grid").addEventListener("click", event => {
    const button = event.target.closest("[data-open-gallery]");
    if (button) openEvent(button.dataset.openGallery);
  });
  $(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  lightbox.querySelector(".dialog-close").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", event => { if (event.target === lightbox) lightbox.close(); });
  $(".lightbox-prev").addEventListener("click", () => stepLightbox(-1));
  $(".lightbox-next").addEventListener("click", () => stepLightbox(1));
  $(".menu-toggle").addEventListener("click", () => {
    const nav = $("#mobile-nav");
    const opened = $(".menu-toggle").getAttribute("aria-expanded") === "true";
    $(".menu-toggle").setAttribute("aria-expanded", String(!opened));
    nav.hidden = opened;
  });
  $("#mobile-nav").querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    $("#mobile-nav").hidden = true;
    $(".menu-toggle").setAttribute("aria-expanded", "false");
  }));
  document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault(); $("#event-search").focus();
    } else if (event.key === "Escape" && lightbox.open) {
      lightbox.close();
    } else if (lightbox.open && event.key === "ArrowLeft") stepLightbox(-1);
    else if (lightbox.open && event.key === "ArrowRight") stepLightbox(1);
  });
}

async function loadEvents() {
  const status = $("#data-status");
  const cacheKey = "isha-ecity-events-cache-v2";
  try {
    const response = await fetch(CONFIG.eventsCsvUrl,{cache:"no-store"});
    if (!response.ok) throw new Error("The published event sheet returned " + response.status);
    const csv = await response.text();
    state.events = groupEvents(parseCsv(csv));
    try { localStorage.setItem(cacheKey,JSON.stringify(state.events)); } catch (_) {}
    status.innerHTML = "<i></i> Live calendar";
    status.classList.remove("is-error","is-cached");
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
      status.classList.remove("is-error","is-live");
      status.classList.add("is-cached");
      state.dataNotice = "You're viewing the last saved calendar. Live updates are temporarily unavailable.";
    } else {
      status.innerHTML = "<i></i> Calendar unavailable";
      status.classList.remove("is-live","is-cached");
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
