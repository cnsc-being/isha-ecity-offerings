const ROOT_URL = new URL("../", import.meta.url);
const toolsUrl = new URL("data/tools.json", ROOT_URL);
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function toolCard(tool) {
  const link = make("a", "tool-card");
  link.href = new URL(tool.href, ROOT_URL).href;
  link.setAttribute("aria-label", "Open " + tool.title);
  const top = make("div", "tool-card-top");
  top.append(make("span", "tool-symbol", tool.symbol || "✳"));
  top.append(make("span", "tool-status", tool.status === "available" ? "Available" : "In the works"));
  link.append(top);
  link.append(make("p", "tool-category", tool.category || "Community tool"));
  link.append(make("h3", "", tool.title));
  link.append(make("p", "", tool.description));
  const tags = make("div", "tool-tags");
  (tool.tags || []).forEach((tag) => tags.append(make("span", "", tag)));
  link.append(tags);
  link.append(make("span", "tool-open", "↗"));
  return link;
}
function renderTools(tools) {
  const featured = document.querySelector("#featured-tools");
  if (featured) {
    featured.replaceChildren();
    tools.filter((t) => t.featured && t.status === "available").forEach((t) => featured.append(toolCard(t)));
    if (!featured.children.length) featured.append(make("p", "empty-state", "New tools will appear here."));
  }
  const grid = document.querySelector("#tool-grid");
  if (grid) {
    const search = document.querySelector("#tool-search");
    const count = document.querySelector("#tool-count");
    const empty = document.querySelector("#tool-empty");
    const update = () => {
      const q = (search?.value || "").trim().toLowerCase();
      const found = tools.filter((t) => [t.title,t.category,t.description,...(t.tags||[])].join(" ").toLowerCase().includes(q));
      grid.replaceChildren();
      found.forEach((t) => grid.append(toolCard(t)));
      count.textContent = found.length + (found.length === 1 ? " tool" : " tools");
      empty.hidden = found.length > 0;
    };
    search?.addEventListener("input", update);
    update();
  }
}
function setupNavigation() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector("#site-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("open");
    }
  });
}
async function start() {
  setupNavigation();
  try {
    const response = await fetch(toolsUrl, { cache: "no-cache" });
    if (!response.ok) throw new Error("Unable to load the tool directory.");
    const data = await response.json();
    renderTools(Array.isArray(data.tools) ? data.tools : []);
  } catch (error) {
    document.querySelectorAll("#featured-tools, #tool-grid").forEach((el) => el.replaceChildren(make("p", "empty-state", "The tool directory is temporarily unavailable.")));
    console.error(error);
  }
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register(new URL("sw.js", ROOT_URL).href).catch((error) => console.warn("Offline support could not be registered.", error));
  }
}
start();
