const { cities, categories, stores: sampleStores } = window.bookloopPrototypeData;
const directoryApi = document.body.dataset.directoryApi;
let stores = directoryApi ? [] : sampleStores;
let cityRequest;
const listingNotes = [".prototype-banner > span:last-child", ".data-credit", ".about-copy", ".map-note"]
  .map(selector => document.querySelector(selector));
const originalListingNotes = listingNotes.map(note => note?.innerHTML);
const cityButtons = [...document.querySelectorAll(".city-card")];
const explorer = document.querySelector("#explorer");
const explorerTitle = document.querySelector("#explorer-title");
const statusMessage = document.querySelector("#status");
const resultsCount = document.querySelector("#results-count");
const storeList = document.querySelector("#store-list");
const searchInput = document.querySelector("#search");
const changeCityButton = document.querySelector("#change-city");
const clearFiltersButton = document.querySelector("#clear-filters");
const categoryTabs = [...document.querySelectorAll(".vibe-tab")];
const vibeOptions = document.querySelector("#vibe-options");
const selectedVibes = document.querySelector("#selected-vibes");

const selectedTags = new Map(Object.keys(categories).map((category) => [category, new Set()]));
let activeCategory = "selection";
let activeCity;
let map;
let markersLayer;
const markersByStore = new Map();

function bookshopIcon() {
  return L.divIcon({
    className: "bookshop-pin",
    iconSize: [42, 48],
    iconAnchor: [21, 45],
    popupAnchor: [0, -42],
    html: `<svg viewBox="0 0 42 48" width="42" height="48" aria-hidden="true" focusable="false">
      <path class="bookshop-pin-back" d="M21 45C18 41 3 30 3 21a18 18 0 0 1 36 0c0 9-15 20-18 24Z" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="10" y="17" width="22" height="15" rx="2" fill="#fff9ee"/>
      <path d="M11 12h20l3 7c0 2-2 3-4 2-2 1-4 1-6 0-2 1-4 1-6 0-2 1-4 1-6 0-2 1-4 0-4-2Z" fill="#ff654d" stroke="#29233d" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="m16 13-1 5m6-5v5m5-5 1 5" stroke="#fff9ee" stroke-width="2" stroke-linecap="round"/>
      <path d="M21 25c-2-1.5-4-1.5-6-1v5c2-.5 4-.5 6 1 2-1.5 4-1.5 6-1v-5c-2-.5-4-.5-6 1Zm0 0v5" fill="none" stroke="#3e328f" stroke-width="1.2" stroke-linejoin="round"/>
    </svg>`,
  });
}

function getMap() {
  if (!map) {
    map = L.map("map", { scrollWheelZoom: false });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    markersLayer = L.featureGroup().addTo(map);
  }
  return map;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function tagsFor(store) {
  return Object.values(store.tags).flat();
}

function matchingStores() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const chosenCategories = [...selectedTags.entries()].filter(([, values]) => values.size > 0);

  return stores.filter((store) => {
    if (store.city !== activeCity) return false;
    if (query && !`${store.name} ${store.address} ${store.neighborhood}`.toLocaleLowerCase().includes(query)) {
      return false;
    }

    return chosenCategories.every(([category, selected]) =>
      [...selected].some((tag) => (store.tags[category] ?? []).includes(tag)),
    );
  });
}

function renderTagPills(store) {
  return tagsFor(store)
    .slice(0, 3)
    .map((tagId) => {
      const tag = Object.values(categories).flat().find((item) => item.id === tagId);
      return tag ? `<span class="store-tag">${tag.emoji} ${escapeHtml(tag.label)}</span>` : "";
    })
    .join("");
}

function renderStores() {
  if (!activeCity || cityRequest) return;

  const visibleStores = matchingStores();
  const cityStores = stores.filter((store) => store.city === activeCity);
  const hasFilters = searchInput.value.trim() || [...selectedTags.values()].some((values) => values.size);
  if (directoryApi) {
    const url = new URL(window.location.href);
    url.searchParams.set("city", activeCity);
    if (searchInput.value.trim()) url.searchParams.set("q", searchInput.value.trim());
    else url.searchParams.delete("q");
    url.searchParams.delete("tag");
    for (const values of selectedTags.values()) {
      for (const value of values) url.searchParams.append("tag", value);
    }
    window.history.replaceState(null, "", url);
  }
  const hasRealData = directoryApi && cityStores.some(store => !store.sample);
  if (directoryApi) updateListingNotes(hasRealData);
  resultsCount.textContent = directoryApi && (hasRealData || !cityStores.length)
    ? `${visibleStores.length}${hasFilters ? ` of ${cityStores.length}` : ""} bookshops`
    : hasFilters
    ? `${visibleStores.length} of ${cityStores.length} sample bookshops`
    : `${cityStores.length} sample bookshops to explore`;
  statusMessage.textContent = directoryApi && (hasRealData || !cityStores.length)
    ? (visibleStores.length ? "" : "No bookshops match. Try another combo or clear your filters.")
    : visibleStores.length
    ? "Demo matches only — sample shops and vibe tags aren’t real listings."
    : "No sample shops match those vibes. Try another combo or clear your filters.";
  storeList.replaceChildren();

  for (const store of visibleStores) {
    const item = document.createElement("li");
    item.className = "store-item";

    const button = document.createElement("button");
    button.className = "store-button";
    button.type = "button";
    button.dataset.storeId = store.id;
    const isSample = !directoryApi || store.sample;
    button.innerHTML = `
      <span class="store-card-heading"><span class="store-name">${escapeHtml(store.name)}</span>${isSample ? '<span class="sample-stamp">SAMPLE</span>' : ""}</span>
      <span class="store-address">${escapeHtml(isSample ? `${store.neighborhood} · sample neighborhood` : (store.address || store.neighborhood))}</span>
      <span class="store-tags">${renderTagPills(store)}</span>`;
    button.addEventListener("click", () => focusStore(store));
    item.append(button);
    storeList.append(item);
  }

  if (!markersLayer) return;
  markersLayer.clearLayers();
  markersByStore.clear();
  const icon = bookshopIcon();
  for (const store of visibleStores) {
    const marker = L.marker(store.location, { icon, title: store.name });
    marker.bindPopup(popupFor(store));
    marker.on("popupopen", () => selectStore(store.id));
    marker.addTo(markersLayer);
    marker.getElement().setAttribute("aria-label", store.name);
    markersByStore.set(store.id, marker);
  }

  if (visibleStores.length > 1) {
    getMap().fitBounds(markersLayer.getBounds().pad(0.18), { maxZoom: 14 });
  } else if (visibleStores.length === 1) {
    getMap().setView(visibleStores[0].location, 15);
  } else {
    getMap().setView(cities[activeCity].center, cities[activeCity].zoom);
  }
}

function updateListingNotes(hasRealData) {
  const notices = [
    "Listings marked as samples and the prototype events are fictional.",
    "Listings marked as samples are fictional.",
    "Explore bookshops and example vibe tags in Singapore, New York City, and Chicago.",
    'Map tiles © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  ];
  listingNotes.forEach((note, index) => {
    const copy = hasRealData ? notices[index] : originalListingNotes[index];
    if (note && note.innerHTML !== copy) note.innerHTML = copy;
  });
}

function popupFor(store) {
  const tags = tagsFor(store)
    .slice(0, 4)
    .map((tagId) => {
      const tag = Object.values(categories).flat().find((item) => item.id === tagId);
      return tag ? `<span class="popup-tag">${tag.emoji} ${escapeHtml(tag.label)}</span>` : "";
    })
    .join("");
  const isSample = !directoryApi || store.sample;
  return `
    <div class="store-popup">
      ${isSample ? '<span class="sample-stamp">SAMPLE LISTING</span>' : ""}
      <p class="popup-title">${escapeHtml(store.name)}</p>
      <div>${escapeHtml(isSample ? `${store.neighborhood} · fictional demo location` : (store.address || store.neighborhood))}</div>
      <div class="popup-tags">${tags}</div>
      ${store.href ? `<a class="primary-link popup-profile-link" href="${escapeHtml(store.href)}">View bookstore profile <span aria-hidden="true">↗</span></a>` : ""}
    </div>`;
}

function selectStore(storeId) {
  for (const [id, marker] of markersByStore) {
    const selected = id === storeId;
    marker.getElement().classList.toggle("bookshop-pin-selected", selected);
    marker.setZIndexOffset(selected ? 1000 : 0);
  }
  document.querySelectorAll(".store-button").forEach((button) => {
    if (button.dataset.storeId === storeId) {
      button.setAttribute("aria-current", "true");
    } else {
      button.removeAttribute("aria-current");
    }
  });
}

function focusStore(store) {
  if (!markersLayer) {
    if (store.href) window.location.assign(store.href);
    return;
  }
  getMap().setView(store.location, 16);
  selectStore(store.id);
  const marker = markersByStore.get(store.id);
  if (marker) marker.openPopup();
}

function renderVibeOptions() {
  vibeOptions.replaceChildren();
  vibeOptions.setAttribute("aria-labelledby", `tab-${activeCategory}`);
  for (const tag of categories[activeCategory]) {
    const button = document.createElement("button");
    const selected = selectedTags.get(activeCategory).has(tag.id);
    button.className = "vibe-chip";
    button.type = "button";
    button.dataset.tag = tag.id;
    button.setAttribute("aria-pressed", String(selected));
    button.innerHTML = `<span aria-hidden="true">${tag.emoji}</span> ${escapeHtml(tag.label)}<span class="chip-check" aria-hidden="true">${selected ? "✓" : "+"}</span>`;
    button.addEventListener("click", () => {
      const values = selectedTags.get(activeCategory);
      if (values.has(tag.id)) values.delete(tag.id);
      else values.add(tag.id);
      renderVibeOptions();
      renderSelectedVibes();
      renderStores();
    });
    vibeOptions.append(button);
  }
}

function renderSelectedVibes() {
  selectedVibes.replaceChildren();
  const selections = [];
  for (const [category, values] of selectedTags) {
    for (const tagId of values) {
      const tag = categories[category].find((item) => item.id === tagId);
      if (tag) selections.push({ category, tag });
    }
  }

  if (selections.length === 0) {
    const prompt = document.createElement("span");
    prompt.className = "selected-prompt";
    prompt.textContent = "Your picks will show up here";
    selectedVibes.append(prompt);
    return;
  }

  for (const { category, tag } of selections) {
    const chip = document.createElement("button");
    chip.className = "selected-chip";
    chip.type = "button";
    chip.setAttribute("aria-label", `Remove ${tag.label} filter`);
    chip.innerHTML = `${tag.emoji} ${escapeHtml(tag.label)} <span aria-hidden="true">×</span>`;
    chip.addEventListener("click", () => {
      selectedTags.get(category).delete(tag.id);
      renderVibeOptions();
      renderSelectedVibes();
      renderStores();
    });
    selectedVibes.append(chip);
  }
}

function setActiveCategory(category) {
  activeCategory = category;
  for (const tab of categoryTabs) {
    const selected = tab.dataset.category === category;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  renderVibeOptions();
}

async function loadCity(cityId, filters) {
  const city = Object.hasOwn(cities, cityId) ? cities[cityId] : null;
  if (!city) return;

  cityRequest?.abort();
  activeCity = cityId;
  for (const values of selectedTags.values()) values.clear();
  searchInput.value = "";
  searchInput.disabled = false;
  explorer.hidden = false;
  explorerTitle.textContent = `Bookshops in ${city.name}`;
  statusMessage.textContent = "";
  resultsCount.textContent = "Finding sample bookshops…";
  cityButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.city === cityId));
  });

  if (filters) {
    searchInput.value = filters.get("q") ?? "";
    for (const [category, values] of selectedTags) {
      for (const tag of filters.getAll("tag")) {
        if (categories[category].some(item => item.id === tag)) values.add(tag);
      }
    }
  }
  setActiveCategory("selection");
  renderSelectedVibes();
  if (typeof L !== "undefined") getMap().setView(city.center, city.zoom);
  markersLayer?.clearLayers();
  if (!filters) explorer.scrollIntoView({ behavior: "smooth", block: "start" });
  if (directoryApi) {
    const request = new AbortController();
    cityRequest = request;
    stores = [];
    storeList.replaceChildren();
    try {
      const response = await fetch(`${directoryApi}?city=${encodeURIComponent(cityId)}`, { signal: request.signal });
      if (!response.ok) throw new Error("Directory unavailable");
      const shops = await response.json();
      if (cityRequest !== request) return;
      stores = shops;
    } catch {
      if (cityRequest !== request) return;
      statusMessage.textContent = "Couldn’t load bookshops. Select the city again to retry.";
      resultsCount.textContent = "";
      return;
    } finally {
      if (cityRequest === request) cityRequest = undefined;
    }
  }
  renderStores();
}

cityButtons.forEach((button) => {
  button.addEventListener("click", () => loadCity(button.dataset.city));
});

categoryTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => setActiveCategory(tab.dataset.category));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const nextIndex = event.key === "Home"
      ? 0
      : event.key === "End"
        ? categoryTabs.length - 1
        : (index + (event.key === "ArrowRight" ? 1 : -1) + categoryTabs.length) % categoryTabs.length;
    categoryTabs[nextIndex].focus();
    setActiveCategory(categoryTabs[nextIndex].dataset.category);
  });
});

searchInput.addEventListener("input", renderStores);

clearFiltersButton.addEventListener("click", () => {
  for (const values of selectedTags.values()) values.clear();
  searchInput.value = "";
  renderVibeOptions();
  renderSelectedVibes();
  renderStores();
});

changeCityButton.addEventListener("click", () => {
  cityRequest?.abort();
  cityRequest = undefined;
  activeCity = undefined;
  explorer.hidden = true;
  markersLayer?.clearLayers();
  if (directoryApi) {
    updateListingNotes(false);
    const url = new URL(window.location.href);
    for (const key of ["city", "q", "tag"]) url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
  }
  for (const values of selectedTags.values()) values.clear();
  searchInput.value = "";
  searchInput.disabled = true;
  cityButtons.forEach((button) => button.setAttribute("aria-pressed", "false"));
  document.querySelector(".city-section").scrollIntoView({ behavior: "smooth", block: "start" });
});

window.addEventListener("resize", () => {
  if (activeCity && map) map.invalidateSize();
});

renderVibeOptions();
renderSelectedVibes();

if (directoryApi) {
  const filters = new URLSearchParams(window.location.search);
  if (filters.has("city")) loadCity(filters.get("city"), filters);
}
