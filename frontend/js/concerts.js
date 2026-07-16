/**
 * HakoStar — js/concerts.js
 * Logic untuk concerts.html: list event + filter (search, status) + pagination.
 * Sesuai API_CONTRACT.md §5.3 GET /api/events
 *
 * Set USE_MOCK = false setelah backend siap dan berjalan di BASE_URL (js/api.js).
 */

const USE_MOCK = false;

const state = {
  page: 1,
  perPage: 9,
  search: "",
  status: "", // "" | live | upcoming | past
};

document.addEventListener("DOMContentLoaded", () => {
  initDarkMode();
  renderNavbarAuthState();

  const searchInput = document.getElementById("search-input");
  const filterChips = document.querySelectorAll("[data-status-filter]");

  if (searchInput) {
    searchInput.addEventListener("input", debounce((e) => {
      state.search = e.target.value.trim();
      state.page = 1;
      loadEvents();
    }, 400));
  }

  filterChips.forEach(chip => {
    chip.addEventListener("click", () => {
      filterChips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      state.status = chip.dataset.statusFilter;
      state.page = 1;
      loadEvents();
    });
  });

  loadEvents();
});

async function loadEvents() {
  const listContainer = document.getElementById("event-list");
  const emptyState = document.getElementById("empty-state");
  const resultCount = document.getElementById("result-count");
  const paginationContainer = document.getElementById("pagination");

  renderSkeletons(listContainer);
  emptyState.classList.add("hidden");

  try {
    const res = await fetchEvents();
    const events = res.data;

    resultCount.textContent = `${res.meta.total} Konser`;

    if (events.length === 0) {
      listContainer.innerHTML = "";
      emptyState.classList.remove("hidden");
      paginationContainer.innerHTML = "";
      return;
    }

    listContainer.innerHTML = events.map(eventCardHtml).join("");
    renderPagination(paginationContainer, res.meta, (page) => {
      state.page = page;
      loadEvents();
      window.scrollTo({ top: listContainer.offsetTop - 100, behavior: "smooth" });
    });
  } catch (err) {
    listContainer.innerHTML = "";
    emptyState.classList.remove("hidden");
    emptyState.querySelector("p").textContent = err.message || "Gagal memuat data konser.";
  }
}

async function fetchEvents() {
  if (USE_MOCK) {
    await sleep(350); // simulasi latency
    return applyMockFilters(mockEventList);
  }

  const params = new URLSearchParams({
    page: state.page,
    per_page: state.perPage,
  });
  if (state.search) params.set("search", state.search);
  if (state.status) params.set("status", state.status);

  return apiRequest(`events?${params.toString()}`);
}

/** applyMockFilters — filter mock data secara lokal supaya UI filter/search/pagination bisa dites tanpa backend */
function applyMockFilters(mock) {
  let items = [...mock.data];

  if (state.search) {
    const q = state.search.toLowerCase();
    items = items.filter(e => e.title.toLowerCase().includes(q));
  }
  if (state.status) {
    items = items.filter(e => e.status === state.status);
  }

  const total = items.length;
  const lastPage = Math.max(1, Math.ceil(total / state.perPage));
  const currentPage = Math.min(state.page, lastPage);
  const start = (currentPage - 1) * state.perPage;
  const paged = items.slice(start, start + state.perPage);

  return {
    success: true,
    data: paged,
    meta: { current_page: currentPage, per_page: state.perPage, total, last_page: lastPage },
  };
}

function eventCardHtml(event) {
  const posterUrl = resolveAssetUrl(event.poster_path);
  const posterHtml = posterUrl
    ? `<img src="${posterUrl}" alt="${escapeHtml(event.title)}" class="event-card-poster">`
    : `<div class="event-card-poster placeholder"><span class="material-symbols-outlined">music_note</span></div>`;

  return `
    <a href="concert-detail.html?id=${event.id}" class="card card-hover fade-in" style="overflow:hidden; display:flex; flex-direction:column;">
      ${posterHtml}
      <div style="padding: 1rem 1.1rem 1.25rem;">
        <div class="flex items-center justify-between gap-2 mb-2">
          ${statusBadgeHtml(event.status)}
          <span class="text-xs" style="color: var(--text-muted);">${event.slot_count} slot band</span>
        </div>
        <h3 class="font-bold text-base mb-1" style="color: var(--text-primary); font-family: var(--font-heading);">${escapeHtml(event.title)}</h3>
        <div class="flex items-center gap-1.5 text-sm" style="color: var(--text-secondary);">
          <span class="material-symbols-outlined" style="font-size:16px;">calendar_month</span>
          ${formatDate(event.event_date)}
        </div>
        ${event.venue_note ? `
        <div class="flex items-center gap-1.5 text-sm mt-1" style="color: var(--text-secondary);">
          <span class="material-symbols-outlined" style="font-size:16px;">location_on</span>
          ${escapeHtml(event.venue_note)}
        </div>` : ""}
      </div>
    </a>
  `;
}

function renderSkeletons(container) {
  container.innerHTML = Array(state.perPage).fill(`<div class="skeleton skeleton-card"></div>`).join("");
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
