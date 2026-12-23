import { CONFIG } from "../assets/js/config.js";
import { SHEET_COLUMNS, normalizeImageUrl, formatDate } from "../assets/js/data.js";

const $ = selector => document.querySelector(selector);
const form = $("#event-form");
const venueList = $("#venues-list");
const draftsKey = "isha-ecity-admin-drafts-v1";
let preparedRows = [];
let preparedId = "";

function clean(value) {
  return String(value == null ? "" : value).replace(/[\t\r\n]+/g, " ").trim();
}
function safeText(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);
}
function showToast(message) {
  const node = $("#admin-toast");
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => node.classList.remove("show"), 2800);
}
function slugify(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0,44) || "event";
}
function scopeName(value) {
  return ({local:"ECity sector",bengaluru:"Bengaluru",ashram:"Ashram",online:"Online",global:"Isha-wide"})[value] || "ECity sector";
}
function dateForPreview() {
  return $("#ongoing").checked ? "Ongoing" : formatDate({
    date: $("#date").value,
    endDate: $("#end-date").value,
    ongoing: false
  });
}
function addVenue(values) {
  const count = venueList.querySelectorAll(".venue-editor").length + 1;
  const item = document.createElement("div");
  item.className = "venue-editor";
  item.innerHTML = '<div class="venue-editor-head"><span>Location ' + count + '</span><button class="remove-venue" type="button">Remove ×</button></div>' +
    '<div class="venue-fields">' +
    '<div class="field full"><label>Venue name <span data-required-mark>*</span></label><input data-venue="name" placeholder="e.g. Incture Technologies"></div>' +
    '<div class="field"><label>Area / locality</label><input data-venue="area" placeholder="e.g. Electronic City Phase 1"></div>' +
    '<div class="field"><label>Center</label><input data-venue="center" list="known-centers" placeholder="e.g. Electronic City"></div>' +
    '<div class="field"><label>Registration link</label><input data-venue="registerLink" type="url" placeholder="https://…"></div>' +
    '<div class="field"><label>Google Maps link</label><input data-venue="mapLink" type="url" placeholder="https://maps.app.goo.gl/…"></div>' +
    '</div>';
  if (values) {
    item.querySelector('[data-venue="name"]').value = values.name || "";
    item.querySelector('[data-venue="area"]').value = values.area || "";
    item.querySelector('[data-venue="center"]').value = values.center || "";
    item.querySelector('[data-venue="registerLink"]').value = values.registerLink || values.register_link || "";
    item.querySelector('[data-venue="mapLink"]').value = values.mapLink || values.map_link || "";
  }
  venueList.append(item);
  updateVenueRequirements();
  item.querySelector(".remove-venue").addEventListener("click", () => {
    if (venueList.querySelectorAll(".venue-editor").length === 1) {
      showToast("Keep at least one location. You can leave the venue name blank only for an online offering.");
      return;
    }
    item.remove();
    renumberVenues();
    updatePreview();
  });
  item.addEventListener("input", updatePreview);
  renumberVenues();
}
function renumberVenues() {
  venueList.querySelectorAll(".venue-editor").forEach((item,index) => {
    item.querySelector(".venue-editor-head span").textContent = "Location " + (index+1);
  });
}
function readVenues() {
  return [...venueList.querySelectorAll(".venue-editor")].map(item => ({
    name: clean(item.querySelector('[data-venue="name"]').value),
    area: clean(item.querySelector('[data-venue="area"]').value),
    center: clean(item.querySelector('[data-venue="center"]').value),
    registerLink: clean(item.querySelector('[data-venue="registerLink"]').value),
    mapLink: clean(item.querySelector('[data-venue="mapLink"]').value)
  })).filter(venue => venue.name || venue.center || venue.registerLink || venue.mapLink);
}
function readPhotos() {
  return $("#photo-urls").value.split(/[|\n;]/).map(value => normalizeImageUrl(value)).filter(Boolean);
}
function readEvent() {
  const ongoing = $("#ongoing").checked;
  const title = clean($("#title").value);
  const date = $("#date").value;
  const id = clean($("#event-id").value) || "evt-" + slugify(title) + "-" + (date || "ongoing") + "-" + Date.now().toString(36).slice(-4);
  return {
    id, title, category: $("#category").value, date: ongoing ? "" : date,
    endDate: ongoing ? "" : $("#end-date").value, time: clean($("#time").value),
    language: $("#language").value, note: clean($("#note").value),
    scope: $("#scope").value, mode: $("#mode").value,
    audience: clean($("#audience").value) || "Open to all",
    description: clean($("#description").value), ongoing,
    status: $("#status").value, featured: $("#featured").checked,
    poster: normalizeImageUrl($("#poster-url").value),
    photos: readPhotos(), venues: readVenues()
  };
}
function updatePreview() {
  const event = readEvent();
  $("#preview-title").textContent = event.title || "Your event title";
  $("#preview-category").textContent = event.category || "Sangha";
  $("#preview-scope").textContent = scopeName(event.scope);
  $("#preview-date").textContent = dateForPreview();
  $("#preview-description").textContent = event.description || "A short description of what participants can expect will appear here.";
  const venue = event.venues[0];
  $("#preview-venue").textContent = venue ? "⌖ " + [venue.name, venue.area].filter(Boolean).join(", ") + (event.venues.length > 1 ? " +" + (event.venues.length-1) + " more" : "") : "⌖ Venue details appear here";
  const holder = $("#preview-poster");
  holder.innerHTML = event.poster
    ? '<img src="' + safeText(event.poster) + '" alt="Event poster preview">'
    : '<div class="preview-poster-art"><span>Isha ECity · ' + safeText(event.category) + '</span><strong>' + safeText(event.title || "Your event title") + '</strong><i>✳</i></div>';
  const posterPreview = $("#poster-preview");
  posterPreview.innerHTML = event.poster
    ? '<img src="' + safeText(event.poster) + '" alt="Poster preview">'
    : '<span class="poster-preview-symbol">✳</span><span>Poster preview will appear here</span>';
  holder.querySelector("img")?.addEventListener("error", () => {
    holder.innerHTML = '<div class="preview-poster-art"><span>Poster could not load</span><strong>' + safeText(event.title || "Your event title") + '</strong><i>✳</i></div>';
  }, { once:true });
  posterPreview.querySelector("img")?.addEventListener("error", () => {
    posterPreview.innerHTML = '<span class="poster-preview-symbol">✳</span><span>Could not load this image. Check the sharing settings.</span>';
  }, { once:true });
}
function rowFor(event, venue) {
  return {
    event_id: event.id,
    title: event.title,
    category: event.category,
    date: event.date,
    end_date: event.endDate,
    time: event.time,
    language: event.language,
    note: event.note,
    description: event.description,
    ongoing: event.ongoing ? "yes" : "no",
    venue_name: venue.name,
    area: venue.area,
    center: venue.center,
    register_link: venue.registerLink,
    map_link: venue.mapLink,
    status: event.status,
    poster_url: event.poster,
    photo_urls: event.photos.join("|"),
    featured: event.featured ? "yes" : "no",
    scope: event.scope,
    mode: event.mode,
    audience: event.audience
  };
}
function toTsv(rows) {
  return rows.map(row => SHEET_COLUMNS.map(column => clean(row[column])).join("\t")).join("\n");
}
function quoteCsv(value) {
  const text = String(value == null ? "" : value);
  return '"' + text.replace(/"/g,'""') + '"';
}
function toCsv(rows) {
  return [SHEET_COLUMNS.map(quoteCsv).join(",")]
    .concat(rows.map(row => SHEET_COLUMNS.map(column => quoteCsv(row[column])).join(","))).join("\r\n");
}
function updateVenueRequirements() {
  const online = $("#mode").value === "online";
  venueList.querySelectorAll('[data-venue="name"]').forEach(field => {
    field.required = !online;
    field.placeholder = online ? "Online venue (optional)" : "e.g. Incture Technologies";
    const marker = field.parentElement.querySelector("[data-required-mark]");
    if (marker) marker.hidden = online;
  });
}
function validateForm() {
  updateVenueRequirements();
  const ongoing = $("#ongoing").checked;
  $("#date").required = !ongoing;
  if (ongoing) { $("#date").value = ""; $("#end-date").value = ""; }
  if (!form.reportValidity()) return false;
  const start = $("#date").value;
  const end = $("#end-date").value;
  if (!ongoing && end && start && end < start) {
    $("#end-date").setCustomValidity("End date must be on or after the start date.");
    $("#end-date").reportValidity();
    $("#end-date").setCustomValidity("");
    return false;
  }
  for (const selector of ['[data-venue="registerLink"]','[data-venue="mapLink"]']) {
    for (const field of venueList.querySelectorAll(selector)) {
      if (!field.value.trim()) continue;
      try { const parsed = new URL(field.value); if (!["http:","https:"].includes(parsed.protocol)) throw new Error(); }
      catch (_) { field.setCustomValidity("Enter a complete http or https link."); field.reportValidity(); field.setCustomValidity(""); return false; }
    }
  }
  return true;
}
function prepareRows() {
  if (!validateForm()) return;
  const event = readEvent();
  if (!event.title) { $("#title").focus(); return; }
  if (!event.venues.length) event.venues.push({name:"Online",area:"",center:"Online",registerLink:"",mapLink:""});
  if (!event.venues[0].name && !event.venues[0].center) event.venues[0].name = "Online";
  preparedId = event.id;
  $("#event-id").value = event.id;
  preparedRows = event.venues.map(venue => rowFor(event, venue));
  $("#rows-output").value = toTsv(preparedRows);
  $("#publish-panel").hidden = false;
  $("#sheet-not-configured").hidden = Boolean(CONFIG.sheetEditorUrl);
  const openSheet = $("#open-sheet");
  if (CONFIG.sheetEditorUrl) {
    openSheet.href = CONFIG.sheetEditorUrl;
    openSheet.setAttribute("aria-disabled","false");
  } else {
    openSheet.href = "#";
    openSheet.setAttribute("aria-disabled","true");
  }
  $("#schema-warning").hidden = false;
  $("#publish-panel").scrollIntoView({behavior:"smooth",block:"start"});
  showToast(preparedRows.length + (preparedRows.length === 1 ? " spreadsheet row prepared" : " venue rows prepared"));
}
function saveDraft() {
  const event = readEvent();
  if (!event.title) { $("#title").focus(); showToast("Add an event name before saving a draft."); return; }
  const drafts = getDrafts();
  const existing = drafts.findIndex(item => item.id === event.id);
  event.savedAt = new Date().toISOString();
  if (existing >= 0) drafts[existing] = event; else drafts.unshift(event);
  localStorage.setItem(draftsKey, JSON.stringify(drafts.slice(0,30)));
  $("#event-id").value = event.id;
  renderDrafts();
  showToast("Draft saved on this device.");
}
function getDrafts() {
  try {
    const value = JSON.parse(localStorage.getItem(draftsKey) || "[]");
    return Array.isArray(value) ? value : [];
  } catch (_) { return []; }
}
function renderDrafts() {
  const drafts = getDrafts();
  $("#draft-count").textContent = String(drafts.length);
  $("#draft-list").innerHTML = drafts.length ? drafts.map(item =>
    '<div class="draft-row"><div><strong>' + safeText(item.title) + '</strong><small>' +
    safeText(item.date || "Ongoing") + " · " + safeText(item.category) + '</small></div><div class="draft-row-actions">' +
    '<button type="button" data-load-draft="' + safeText(item.id) + '">Open</button>' +
    '<button type="button" data-delete-draft="' + safeText(item.id) + '">Delete</button></div></div>'
  ).join("") : '<p class="draft-empty">No saved drafts yet.</p>';
}
function loadDraft(id) {
  const event = getDrafts().find(item => item.id === id);
  if (!event) return;
  $("#event-id").value = event.id || "";
  $("#title").value = event.title || "";
  $("#category").value = event.category || "Sangha";
  $("#scope").value = event.scope || "local";
  $("#mode").value = event.mode || "in-person";
  $("#audience").value = event.audience || "Open to all";
  $("#date").value = event.date || "";
  $("#end-date").value = event.endDate || "";
  $("#time").value = event.time || "";
  $("#language").value = event.language || "English";
  $("#note").value = event.note || "";
  $("#description").value = event.description || "";
  $("#ongoing").checked = Boolean(event.ongoing);
  $("#status").value = event.status || "draft";
  $("#featured").checked = Boolean(event.featured);
  $("#poster-url").value = event.poster || "";
  $("#photo-urls").value = (event.photos || []).join("\n");
  venueList.innerHTML = "";
  (event.venues && event.venues.length ? event.venues : [{}]).forEach(addVenue);
  $("#publish-panel").hidden = true;
  updateDateControls();
  updateVenueRequirements();
  updatePreview();
  window.scrollTo({top:0,behavior:"smooth"});
  showToast("Draft loaded.");
}
function updateDateControls() {
  const ongoing = $("#ongoing").checked;
  $("#date").disabled = ongoing;
  $("#end-date").disabled = ongoing;
  $("#date").required = !ongoing;
  if (ongoing) { $("#date").value = ""; $("#end-date").value = ""; }
}
function clearForm() {
  form.reset();
  $("#event-id").value = "";
  venueList.innerHTML = "";
  addVenue();
  $("#publish-panel").hidden = true;
  updateDateControls();
  updatePreview();
}
function bind() {
  $("#add-venue").addEventListener("click", () => addVenue());
  $("#prepare-publish").addEventListener("click", prepareRows);
  $("#save-draft").addEventListener("click", saveDraft);
  $("#clear-form").addEventListener("click", () => {
    if (form.querySelector("#title").value.trim() && !confirm("Clear the current event details?")) return;
    clearForm();
  });
  $("#ongoing").addEventListener("change", () => { updateDateControls(); updatePreview(); });
  $("#mode").addEventListener("change", () => { updateVenueRequirements(); updatePreview(); });
  form.addEventListener("input", updatePreview);
  form.addEventListener("change", updatePreview);
  $("#copy-rows").addEventListener("click", async () => {
    if (!preparedRows.length) return;
    try {
      await navigator.clipboard.writeText($("#rows-output").value);
      showToast("Rows copied. Paste them into the event sheet.");
    } catch (_) {
      $("#rows-output").focus();
      $("#rows-output").select();
      showToast("Rows selected. Copy and paste them into the event sheet.");
    }
  });
  $("#download-csv").addEventListener("click", () => {
    if (!preparedRows.length) return;
    const blob = new Blob(["\uFEFF" + toCsv(preparedRows)], {type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "isha-ecity-event-" + (preparedId || "new") + ".csv";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast("CSV downloaded with a header row.");
  });
  $("#draft-list").addEventListener("click", event => {
    const load = event.target.closest("[data-load-draft]");
    const remove = event.target.closest("[data-delete-draft]");
    if (load) loadDraft(load.dataset.loadDraft);
    if (remove) {
      const next = getDrafts().filter(item => item.id !== remove.dataset.deleteDraft);
      localStorage.setItem(draftsKey, JSON.stringify(next));
      renderDrafts();
      showToast("Draft deleted from this device.");
    }
  });
}
addVenue();
updateDateControls();
bind();
renderDrafts();
updatePreview();