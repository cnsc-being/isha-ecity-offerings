import { CONFIG } from "./config.js";
import { EVENT_CATEGORIES, EVENT_ORGANIZERS, EVENT_MODES, hasEventsCsvHeader, parseCsv, groupEvents, formatDate, isUpcomingEvent, localIsoDate } from "./data.js";
const $=selector=>document.querySelector(selector);
const state={events:[],memories:[],view:"upcoming",category:"all",organizer:"all",mode:"all",date:"",query:"",dataNotice:""};
const today=localIsoDate(),dialog=$("#event-dialog");
let memoryTimer=null;
function escapeHtml(value){return String(value==null?"":value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function safeUrl(value){try{const url=new URL(String(value||""),window.location.href);return ["https:","http:"].includes(url.protocol)?url.href:"";}catch(_){return "";}}
function organizerLabel(value){return value||"Organiser not specified";}
function modeLabel(value){return ({"in-person":"in-person",online:"online",hybrid:"Online/In-person"})[value||"in-person"]||"in-person";}
function matchesOrganizer(event){return state.organizer==="all"||event.organizer===state.organizer||(Array.isArray(event.organizers)&&event.organizers.includes(state.organizer));}
const blockedStatuses=new Set(["cancelled","canceled","complete","completed","closed"]);
function eligibleUpcoming(event){return isUpcomingEvent(event,today)&&!blockedStatuses.has(event.status);}
function dateObject(iso){return new Date(iso+"T12:00:00");}
function coversDate(event,iso){return Boolean(event.date&&event.date<=iso&&(event.endDate||event.date)>=iso);}
function venueLabel(event){const names=event.venues.map(v=>v.name).filter(Boolean);if(!names.length)return event.mode==="online"?"Online":"Venue to be shared";return names.length>1?names.length+" locations":names[0];}
function toast(message){const node=$("#toast");node.textContent=message;node.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>node.classList.remove("show"),2600);}
function renderDateStrip(){
 const holder=$("#date-strip"),base=dateObject(today),days=[];
 for(let offset=0;offset<CONFIG.dateStripDays;offset++){const d=new Date(base);d.setDate(base.getDate()+offset);days.push(localIsoDate(d));}
 holder.innerHTML=days.map((iso,offset)=>{
  const d=dateObject(iso),has=state.events.some(e=>matchesOrganizer(e)&&eligibleUpcoming(e)&&coversDate(e,iso)),selected=state.date===iso;
  return '<button type="button" class="date-chip'+(has?" has-events":"")+(selected?" selected":"")+(iso===today?" today":"")+'" data-date="'+iso+'" aria-pressed="'+selected+'"><span class="day-name">'+new Intl.DateTimeFormat("en-IN",{weekday:"short"}).format(d)+'</span><span class="day-number">'+d.getDate()+'</span><span class="month-name">'+(offset===0||d.getDate()===1?new Intl.DateTimeFormat("en-IN",{month:"short"}).format(d):"&nbsp;")+'</span><span class="event-dot"></span></button>';
 }).join("");
 const shown=state.date?dateObject(state.date):base;
 $("#date-month").textContent=new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric"}).format(shown);
 $("#clear-date").hidden=!state.date;
}
function fillSelect(selector,values,allLabel,selected){
 const select=$(selector),opts=values.map(label=>({label,value:selector==="#mode-filter"&&label==="Online/In-person"?"hybrid":label}));
 select.innerHTML='<option value="all">'+escapeHtml(allLabel)+'</option>'+opts.map(o=>'<option value="'+escapeHtml(o.value)+'">'+escapeHtml(o.label)+'</option>').join("");
 select.value=opts.some(o=>o.value===selected)?selected:"all";return select.value;
}
function renderFilters(){
 state.organizer=fillSelect("#centre-filter",EVENT_ORGANIZERS,"All centres",state.organizer);
 state.category=fillSelect("#category-filter",EVENT_CATEGORIES,"All categories",state.category);
 state.mode=fillSelect("#mode-filter",EVENT_MODES,"Any format",state.mode);
 renderActiveFilters();
}
function activeFilterItems(){
 const a=[];
 if(state.organizer!=="all")a.push({key:"organizer",label:organizerLabel(state.organizer)});
 if(state.category!=="all")a.push({key:"category",label:state.category});
 if(state.mode!=="all")a.push({key:"mode",label:modeLabel(state.mode)});
 if(state.date)a.push({key:"date",label:new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short"}).format(dateObject(state.date))});
 if(state.query)a.push({key:"query",label:'“'+state.query+'”'});
 return a;
}
function renderActiveFilters(){
 const items=activeFilterItems();
 $("#active-filters").innerHTML=items.map(x=>'<button class="active-filter" type="button" data-clear-filter="'+x.key+'">'+escapeHtml(x.label)+' <span>×</span></button>').join("")+(items.length>1?'<button class="clear-all-filters" type="button" data-clear-filter="all">Clear all</button>':"");
 $("#clear-search").hidden=!state.query;
}
function attachPosterFallback(img){
 if(!img)return;
 img.addEventListener("error",()=>{const fallback=img.parentElement.querySelector(".poster-fallback");img.hidden=true;if(fallback)fallback.hidden=false;},{once:true});
}
function eventCard(event){
 const poster=event.poster?'<img data-poster src="'+escapeHtml(event.poster)+'" alt="Poster for '+escapeHtml(event.title)+'" loading="lazy"><div class="poster-fallback" hidden><span>'+escapeHtml(event.category)+'</span><strong>'+escapeHtml(event.title)+'</strong></div>':'<div class="poster-fallback"><span>'+escapeHtml(event.category)+'</span><strong>'+escapeHtml(event.title)+'</strong></div>';
 return '<article class="event-card"><div class="event-poster">'+poster+'<span class="card-category">'+escapeHtml(event.category)+'</span>'+(event.featured?'<span class="featured-label">Featured</span>':"")+'</div><div class="event-body"><div class="event-meta"><span class="event-organizer">'+escapeHtml(organizerLabel(event.organizer))+'</span><span>'+escapeHtml(formatDate(event))+'</span>'+(event.time?'<span>'+escapeHtml(event.time)+'</span>':"")+(event.language?'<span>'+escapeHtml(event.language)+'</span>':"")+'<span>'+escapeHtml(modeLabel(event.mode))+'</span></div><h3>'+escapeHtml(event.title)+'</h3>'+(event.description?'<p class="event-desc">'+escapeHtml(event.description)+'</p>':"")+(event.note?'<p class="event-note">'+escapeHtml(event.note)+'</p>':"")+'<div class="event-card-bottom"><span class="event-venue"><span aria-hidden="true">⌖</span>'+escapeHtml(venueLabel(event))+'</span><button class="card-register" type="button" data-open-event="'+escapeHtml(event.id)+'">'+(event.venues.length>1?"Choose location":"View details & register")+' ↗</button></div></div></article>';
}
function matchesFilters(event){
 if(state.view==="upcoming"&&!eligibleUpcoming(event))return false;
 if(!matchesOrganizer(event))return false;
 if(state.category!=="all"&&event.category!==state.category)return false;
 if(state.mode!=="all"&&event.mode!==state.mode)return false;
 if(state.date&&!coversDate(event,state.date))return false;
 if(state.query){const h=[event.title,event.category,event.description,event.note,event.language,event.audience,event.organizer,...(event.organizers||[]),event.mode,...event.venues.map(v=>v.name)].join(" ").toLowerCase();if(!h.includes(state.query.toLowerCase()))return false;}
 return true;
}
function renderEvents(){
 const events=state.events.filter(matchesFilters).sort((a,b)=>{const da=a.date||"9999-99-99",db=b.date||"9999-99-99";return state.view==="all"?db.localeCompare(da):da.localeCompare(db);});
 $("#results-title").textContent=state.view==="all"?"All offerings":(state.date?"On this day":"Upcoming offerings");
 $("#results-count").textContent=events.length+(events.length===1?" offering":" offerings");
 $("#events-grid").innerHTML=events.length?events.map(eventCard).join(""):'<div class="empty-state"><h3>Nothing to show just yet</h3><p>Try another date or clear a filter to see more offerings.</p></div>';
 document.querySelectorAll("#events-grid [data-poster]").forEach(attachPosterFallback);
}
function openEvent(id){
 const e=state.events.find(x=>x.id===id);if(!e)return;
 const rows=e.venues.map(v=>{
  const name=v.name||(e.mode==="online"?"Online":"Venue to be shared"),map=v.name?(safeUrl(v.mapLink)||"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(v.name)):"",reg=safeUrl(v.registerLink);
  return '<div class="venue-row"><div><strong>'+escapeHtml(name)+'</strong></div><div class="venue-actions">'+(map?'<a href="'+escapeHtml(map)+'" target="_blank" rel="noopener noreferrer">Map ↗</a>':"")+(reg?'<a href="'+escapeHtml(reg)+'" target="_blank" rel="noopener noreferrer">Register ↗</a>':"")+'</div></div>';
 }).join("");
 const venues=rows||'<div class="venue-row"><div><strong>'+(e.mode==="online"?"Online offering":"Venue to be shared")+'</strong></div></div>';
 const multi=e.venues.length>1?'<p class="dialog-venue-hint">This offering is happening at '+e.venues.length+' venues. Choose the venue that works best for you, then use its registration link.</p>':"";
 const poster=e.poster?'<img class="dialog-poster" src="'+escapeHtml(e.poster)+'" alt="Poster for '+escapeHtml(e.title)+'">':"";
 $("#dialog-content").innerHTML=poster+'<div class="dialog-content"><div class="dialog-kicker">'+escapeHtml(e.category)+(e.featured?" · Featured":"")+'</div><h2 id="dialog-title">'+escapeHtml(e.title)+'</h2><div class="dialog-meta"><span>'+escapeHtml(formatDate(e))+'</span>'+(e.time?'<span>'+escapeHtml(e.time)+'</span>':"")+(e.language?'<span>'+escapeHtml(e.language)+'</span>':"")+'<span>'+escapeHtml(organizerLabel(e.organizer))+'</span><span>'+escapeHtml(modeLabel(e.mode))+'</span></div>'+(e.audience?'<div class="dialog-audience">For: '+escapeHtml(e.audience)+'</div>':"")+(e.note?'<div class="dialog-note">'+escapeHtml(e.note)+'</div>':"")+(e.description?'<p class="dialog-description">'+escapeHtml(e.description)+'</p>':"")+'<div class="dialog-share-row"><button type="button" class="dialog-share" data-share-event="'+escapeHtml(e.id)+'">Share this event ↗</button></div><div class="dialog-venues"><h3>'+(e.venues.length>1?"Choose a venue":e.mode==="online"?"Join online":"Venue & registration")+'</h3>'+multi+venues+'</div></div>';
 dialog.showModal();
}
async function shareEvent(id){
 const e=state.events.find(x=>x.id===id);if(!e)return;
 const url=new URL(window.location.href);url.searchParams.set("event",e.id);url.hash="offerings";
 const shareText=[e.title,formatDate(e),e.time,organizerLabel(e.organizer),venueLabel(e)].filter(Boolean).join(" · ");
 try{if(navigator.share)await navigator.share({title:e.title,text:shareText,url:url.href});else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url.href);toast("Event link copied. Share it with your community.");}else window.prompt("Copy this event link",url.href);}
 catch(error){if(error&&error.name!=="AbortError")toast("Couldn't share this event. Please try again.");}
}
function renderMemories(){
 const section=$("#memories"),track=$("#memory-track");
 if(memoryTimer){clearInterval(memoryTimer);memoryTimer=null;}
 const albums=state.memories.map(item=>Array.isArray(item.photos)?item:{...item,photos:item.image_url?[item]:[]})
  .map(album=>({...album,photos:album.photos.filter(photo=>safeUrl(photo.image_url))}))
  .filter(album=>album.photos.length);
 section.hidden=albums.length===0;
 track.innerHTML=albums.map(album=>
  '<article class="memory-album">'+
   '<div class="memory-album-heading"><div>'+
    (album.label?'<span class="memory-label">'+escapeHtml(album.label)+'</span>':"")+
    '<h3>'+escapeHtml(album.title||"Past event")+'</h3>'+
    '<div class="memory-meta">'+(album.date_label?'<span>'+escapeHtml(album.date_label)+'</span>':"")+
     (album.location?'<span>'+escapeHtml(album.location)+'</span>':"")+'</div>'+
   '</div></div>'+
   (album.caption?'<p class="memory-album-caption">'+escapeHtml(album.caption)+'</p>':"")+
   '<div class="memory-photo-track" aria-label="Photos from '+escapeHtml(album.title||"past event")+'">'+
    album.photos.map(photo=>'<figure class="memory-photo-card"><div class="memory-photo"><img src="'+escapeHtml(safeUrl(photo.image_url))+'" alt="'+escapeHtml(photo.alt||album.title||"Isha community moment")+'" loading="lazy"></div>'+
     (photo.caption?'<figcaption>'+escapeHtml(photo.caption)+'</figcaption>':"")+'</figure>').join("")+
   '</div></article>'
 ).join("");
 const photoTracks=[...track.querySelectorAll(".memory-photo-track")].filter(item=>item.children.length>2);
 if(photoTracks.length&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
  let paused=false;
  track.onmouseenter=()=>paused=true;track.onmouseleave=()=>paused=false;
  track.onfocusin=()=>paused=true;track.onfocusout=()=>paused=false;
  memoryTimer=setInterval(()=>{
   if(paused)return;
   photoTracks.forEach(photoTrack=>{
    const max=photoTrack.scrollWidth-photoTrack.clientWidth;
    if(max<=0)return;
    if(photoTrack.scrollLeft>=max-12)photoTrack.scrollTo({left:0,behavior:"smooth"});
    else photoTrack.scrollBy({left:Math.min(280,max-photoTrack.scrollLeft),behavior:"smooth"});
   });
  },4200);
 }
}
async function loadMemories(){try{const r=await fetch("./assets/data/memories.json",{cache:"no-store"});if(!r.ok)throw new Error("Gallery unavailable");const j=await r.json();state.memories=Array.isArray(j)?j:[];}catch(_){state.memories=[];}renderMemories();}
function renderAll(){renderFilters();renderDateStrip();renderEvents();}
function resetFilters(){state.organizer="all";state.category="all";state.mode="all";state.date="";state.query="";$("#search-filter").value="";renderAll();}
function clearOneFilter(key){
 if(key==="organizer")state.organizer="all";if(key==="category")state.category="all";if(key==="mode")state.mode="all";if(key==="date")state.date="";
 if(key==="query"){state.query="";$("#search-filter").value="";}if(key==="all"){resetFilters();return;}renderAll();
}
function setView(view){state.view=view;document.querySelectorAll("[data-view]").forEach(b=>{const active=b.dataset.view===view;b.classList.toggle("active",active);b.setAttribute("aria-selected",String(active));});if(view==="all"&&state.date)state.date="";renderDateStrip();renderEvents();renderActiveFilters();}
function bindInteractions(){
 $("#centre-filter").addEventListener("change",e=>{state.organizer=e.target.value;state.date="";renderAll();});
 $("#category-filter").addEventListener("change",e=>{state.category=e.target.value;renderEvents();renderActiveFilters();});
 $("#mode-filter").addEventListener("change",e=>{state.mode=e.target.value;renderEvents();renderActiveFilters();});
 $("#search-filter").addEventListener("input",e=>{state.query=e.target.value.trim();renderEvents();renderActiveFilters();});
 $("#clear-search").addEventListener("click",()=>{state.query="";$("#search-filter").value="";renderEvents();renderActiveFilters();$("#search-filter").focus();});
 $("#active-filters").addEventListener("click",e=>{const b=e.target.closest("[data-clear-filter]");if(b)clearOneFilter(b.dataset.clearFilter);});
 $("#date-strip").addEventListener("click",e=>{const b=e.target.closest("[data-date]");if(!b)return;state.date=state.date===b.dataset.date?"":b.dataset.date;if(state.date)setView("upcoming");renderDateStrip();renderEvents();renderActiveFilters();});
 $("#today-jump").addEventListener("click",()=>{state.date=today;setView("upcoming");renderDateStrip();renderEvents();renderActiveFilters();document.querySelector('[data-date="'+today+'"]')?.scrollIntoView({behavior:"smooth",block:"nearest",inline:"center"});});
 $("#clear-date").addEventListener("click",()=>{state.date="";renderDateStrip();renderEvents();renderActiveFilters();});
 document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
 $("#events-grid").addEventListener("click",e=>{const b=e.target.closest("[data-open-event]");if(b)openEvent(b.dataset.openEvent);});
 $("#dialog-content").addEventListener("click",e=>{const b=e.target.closest("[data-share-event]");if(b)shareEvent(b.dataset.shareEvent);});
 dialog.querySelector(".dialog-close").addEventListener("click",()=>dialog.close());dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
 document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#search-filter").focus();}});
}
async function loadEvents(){
 const status=$("#data-status"),cacheKey="isha-ecity-events-cache-v5";
 try{
  const r=await fetch(CONFIG.eventsCsvUrl,{cache:"no-store"});if(!r.ok)throw new Error("The published event sheet returned "+r.status);
  const csv=await r.text();if(!hasEventsCsvHeader(csv))throw new Error("The published source did not return an event CSV.");
  const rows=parseCsv(csv),events=groupEvents(rows);if(rows.length&&!rows.some(row=>String(row.event_title||row.title||row.event||"").trim()))throw new Error("The event CSV contains no usable event titles.");
  state.events=events;try{localStorage.setItem(cacheKey,JSON.stringify(events));}catch(_){}status.textContent="Live calendar";
 }catch(error){
  let cached=[];try{const saved=JSON.parse(localStorage.getItem(cacheKey)||"[]");if(Array.isArray(saved))cached=saved;}catch(_){}
  state.events=cached;state.dataNotice=cached.length?"You're viewing the last saved calendar. Live updates are temporarily unavailable.":"We couldn't load the live event calendar. Please check your connection or try again.";status.textContent=cached.length?"Saved calendar":"Calendar unavailable";
 }
 renderAll();$("#load-error").hidden=!state.dataNotice;$("#load-error").textContent=state.dataNotice||"";
 const linked=new URLSearchParams(window.location.search).get("event");if(linked)openEvent(linked);
}
bindInteractions();loadEvents();loadMemories();
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
