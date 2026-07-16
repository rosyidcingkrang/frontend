/**
 * HakoStar — js/admin/events.js
 * Logic untuk admin/events.html: list + form create/edit event (dengan slot per band) + delete.
 * Sesuai API_CONTRACT.md §5.5 (GET/POST/PUT/DELETE /api/admin/events, POST /api/admin/events/{id}/poster)
 * BR-5: modal konfirmasi delete wajib tampilkan detail item spesifik (event atau slot).
 *
 * Set USE_MOCK = false setelah backend siap dan berjalan di BASE_URL (js/api.js).
 */

const USE_MOCK = false;

const state = {
  page: 1,
  perPage: 10,
  search: "",
  status: "",
};

let pendingPosterFile = null;
let slotRows = []; // { rowId, slotId|null, bandId, startTime, endTime, price, stockTotal }
let slotRowCounter = 0;

document.addEventListener("DOMContentLoaded", async () => {
  initDarkMode();
  if (!requireAuth()) return;

  const admin = await requireAdmin();
  if (!admin) return;

  document.getElementById("admin-username").textContent = admin.username;

  const logoutLink = document.getElementById("logout-link");
  if (logoutLink) logoutLink.addEventListener("click", (e) => { e.preventDefault(); handleLogout(); });

  const searchInput = document.getElementById("search-input");
  if (searchInput) {
    searchInput.addEventListener("input", debounce((e) => {
      state.search = e.target.value.trim();
      state.page = 1;
      loadEvents();
    }, 400));
  }

  const statusFilter = document.getElementById("status-filter");
  if (statusFilter) {
    statusFilter.addEventListener("change", (e) => {
      state.status = e.target.value;
      state.page = 1;
      loadEvents();
    });
  }

  document.getElementById("btn-add-event").addEventListener("click", () => openEventModal(null));
  document.getElementById("event-modal-close").addEventListener("click", closeEventModal);
  document.getElementById("event-modal-cancel").addEventListener("click", closeEventModal);
  document.getElementById("event-form").addEventListener("submit", handleEventSubmit);
  document.getElementById("btn-add-slot").addEventListener("click", () => addSlotRow(null));

  initPosterDropzone();

  loadEvents();
});

/* ---------------- List ---------------- */

async function loadEvents() {
  const tbody = document.getElementById("events-table-body");
  tbody.innerHTML = `<tr><td colspan="7" class="text-center py-6" style="color: var(--text-muted);">Memuat…</td></tr>`;

  try {
    const res = await fetchEvents();
    const events = res.data;

    if (events.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center py-6" style="color: var(--text-muted);">Belum ada event.</td></tr>`;
      document.getElementById("pagination").innerHTML = "";
      return;
    }

    tbody.innerHTML = events.map(eventRowHtml).join("");
    bindRowActions(events);

    renderPagination(document.getElementById("pagination"), res.meta, (page) => {
      state.page = page;
      loadEvents();
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-6" style="color: var(--error);">${escapeHtml(err.message || "Gagal memuat data event.")}</td></tr>`;
  }
}

async function fetchEvents() {
  if (USE_MOCK) {
    await sleep(300);
    return applyMockFilters(mockAdminEventList);
  }

  const params = new URLSearchParams({ page: state.page, per_page: state.perPage });
  if (state.search) params.set("search", state.search);
  if (state.status) params.set("status", state.status);
  return apiRequest(`admin/events?${params.toString()}`);
}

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
  return { success: true, data: paged, meta: { current_page: currentPage, per_page: state.perPage, total, last_page: lastPage } };
}

function eventRowHtml(event) {
  const posterUrl = resolveAssetUrl(event.poster_path);
  return `
    <tr data-event-id="${event.id}">
      <td>
        ${posterUrl
          ? `<img src="${posterUrl}" alt="${escapeHtml(event.title)}" style="width:40px;height:52px;border-radius:6px;object-fit:cover;">`
          : `<div style="width:40px;height:52px;border-radius:6px;background:var(--primary-soft);display:flex;align-items:center;justify-content:center;color:var(--primary);">
               <span class="material-symbols-outlined" style="font-size:18px;">image</span>
             </div>`}
      </td>
      <td>${escapeHtml(event.title)}</td>
      <td>${formatDate(event.event_date)}</td>
      <td>${escapeHtml(event.venue_note || "-")}</td>
      <td>${event.slot_count}</td>
      <td>${statusBadgeHtml(event.status)}</td>
      <td style="text-align:right; white-space:nowrap;">
        <button class="btn btn-ghost btn-icon btn-sm" data-action="edit" title="Edit">
          <span class="material-symbols-outlined" style="font-size:18px;">edit</span>
        </button>
        <button class="btn btn-ghost btn-icon btn-sm" data-action="delete" style="color: var(--error);" title="Hapus">
          <span class="material-symbols-outlined" style="font-size:18px;">delete</span>
        </button>
      </td>
    </tr>
  `;
}

function bindRowActions(events) {
  document.querySelectorAll('#events-table-body [data-action="edit"]').forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.closest("tr").dataset.eventId);
      openEventModal(id);
    });
  });

  document.querySelectorAll('#events-table-body [data-action="delete"]').forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.closest("tr").dataset.eventId);
      const event = events.find(e => e.id === id);
      confirmDeleteEvent(event);
    });
  });
}

/* ---------------- Delete Event (BR-5) ---------------- */

function confirmDeleteEvent(event) {
  confirmDeleteModal({
    title: "Hapus Event",
    detailHtml: `Event <strong>${escapeHtml(event.title)}</strong> (${formatDate(event.event_date)}) beserta seluruh slot line-up-nya akan dihapus permanen.`,
    onConfirm: async () => {
      try {
        if (USE_MOCK) {
          await sleep(400);
        } else {
          await apiRequest(`admin/events/${event.id}`, { method: "DELETE" });
        }
        showToast("Event berhasil dihapus.", "success");
        loadEvents();
      } catch (err) {
        showToast(err.message || "Gagal menghapus event.", "error");
        throw err;
      }
    },
  });
}

/* ---------------- Form Create/Edit ---------------- */

async function openEventModal(eventId) {
  const modal = document.getElementById("event-modal");
  const form = document.getElementById("event-form");
  form.reset();
  clearEventFormErrors();
  resetPosterDropzone();
  slotRows = [];
  slotRowCounter = 0;

  document.getElementById("event-modal-title").textContent = eventId ? "Edit Event" : "Tambah Event";
  document.getElementById("f-event-id").value = eventId || "";

  modal.classList.remove("hidden");

  if (eventId) {
    document.getElementById("slot-list").innerHTML = `<p style="color: var(--text-muted);">Memuat slot…</p>`;
    try {
      const detail = await fetchEventDetail(eventId);
      const event = detail.data;
      document.getElementById("f-title").value = event.title;
      document.getElementById("f-date").value = event.event_date;
      document.getElementById("f-venue").value = event.venue_note || "";

      if (event.poster_path) {
        const url = resolveAssetUrl(event.poster_path);
        document.getElementById("poster-preview").src = url;
        document.getElementById("poster-preview").classList.remove("hidden");
        document.getElementById("poster-dropzone-text").classList.add("hidden");
      }

      renderSlotList([]); // clear "memuat" placeholder
      (event.slots || []).forEach(slot => addSlotRow({
        slotId: slot.id,
        bandId: slot.band.id,
        startTime: slot.start_time?.slice(0, 5),
        endTime: slot.end_time?.slice(0, 5),
        price: slot.price,
        stockTotal: slot.stock_total,
      }));
    } catch (err) {
      showToast(err.message || "Gagal memuat detail event.", "error");
    }
  } else {
    renderSlotList([]);
    addSlotRow(null); // event baru wajib minimal 1 slot
  }
}

async function fetchEventDetail(id) {
  if (USE_MOCK) {
    await sleep(300);
    return mockAdminEventDetail[id] || { success: true, data: { id, title: "", event_date: "", venue_note: "", poster_path: null, slots: [] } };
  }
  return apiRequest(`admin/events/${id}`);
}

function closeEventModal() {
  document.getElementById("event-modal").classList.add("hidden");
  pendingPosterFile = null;
}

async function handleEventSubmit(e) {
  e.preventDefault();
  clearEventFormErrors();

  const id = document.getElementById("f-event-id").value;
  const title = document.getElementById("f-title").value.trim();
  const event_date = document.getElementById("f-date").value;
  const venue_note = document.getElementById("f-venue").value.trim();
  const submitBtn = document.getElementById("btn-save-event");

  let hasError = false;
  if (!title) {
    setEventFieldError("title", "Judul event wajib diisi.");
    hasError = true;
  }
  if (!event_date) {
    setEventFieldError("date", "Tanggal wajib diisi.");
    hasError = true;
  }
  if (slotRows.length === 0) {
    showToast("Minimal 1 slot band diperlukan.", "error");
    hasError = true;
  }
  if (hasError) return;

  const slots = slotRows.map(row => ({
    id: row.slotId || undefined,
    band_id: Number(row.bandId),
    start_time: row.startTime,
    end_time: row.endTime,
    price: Number(row.price),
    stock_total: Number(row.stockTotal),
  }));

  submitBtn.disabled = true;
  submitBtn.textContent = "Menyimpan...";

  const body = { title, event_date, venue_note, slots };

  try {
    let eventId = id;
    if (USE_MOCK) {
      await sleep(400);
      eventId = id || Date.now();
    } else if (id) {
      await apiRequest(`admin/events/${id}`, { method: "PUT", body });
    } else {
      const res = await apiRequest("admin/events", { method: "POST", body });
      eventId = res.data.id;
    }

    // Upload poster setelah event tersimpan (butuh id event), sesuai pola upload avatar di js/profile.js
    if (pendingPosterFile) {
      await uploadEventPoster(eventId, pendingPosterFile);
    }

    showToast(id ? "Event berhasil diperbarui." : "Event berhasil ditambahkan.", "success");
    closeEventModal();
    loadEvents();
  } catch (err) {
    if (err.errors) {
      Object.entries(err.errors).forEach(([field, messages]) => {
        setEventFieldError(field.replace("event_date", "date"), messages[0]);
      });
    }
    showToast(err.message || "Gagal menyimpan event.", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Simpan Event";
  }
}

function setEventFieldError(field, message) {
  const errEl = document.getElementById(`err-${field}`);
  if (errEl) errEl.textContent = message;
}

function clearEventFormErrors() {
  document.querySelectorAll("#event-form .form-error-text").forEach(el => { el.textContent = ""; });
}

/* ---------------- Slot rows (line-up dinamis) ---------------- */

function addSlotRow(existing) {
  const rowId = ++slotRowCounter;
  slotRows.push({
    rowId,
    slotId: existing?.slotId || null,
    bandId: existing?.bandId || "",
    startTime: existing?.startTime || "",
    endTime: existing?.endTime || "",
    price: existing?.price || "",
    stockTotal: existing?.stockTotal || "",
  });
  renderSlotList(slotRows);
}

function removeSlotRow(rowId) {
  const row = slotRows.find(r => r.rowId === rowId);
  if (!row) return;

  // Slot yang sudah tersimpan di backend (slotId ada) minta konfirmasi dulu (BR-5) —
  // slot baru yang belum disimpan bisa langsung dihapus dari form tanpa modal.
  if (row.slotId) {
    const bandOption = mockBandOptions.find(b => b.id === Number(row.bandId));
    confirmDeleteModal({
      title: "Hapus Slot Band",
      detailHtml: `Slot <strong>${escapeHtml(bandOption?.name || "band ini")}</strong> (${escapeHtml(row.startTime)}–${escapeHtml(row.endTime)}) akan dihapus dari line-up event ini.`,
      confirmLabel: "Hapus Slot",
      onConfirm: async () => {
        slotRows = slotRows.filter(r => r.rowId !== rowId);
        renderSlotList(slotRows);
      },
    });
  } else {
    slotRows = slotRows.filter(r => r.rowId !== rowId);
    renderSlotList(slotRows);
  }
}

function renderSlotList(rows) {
  const container = document.getElementById("slot-list");
  const hint = document.getElementById("slots-hint");

  if (rows.length === 0) {
    container.innerHTML = "";
    if (hint) hint.classList.remove("hidden");
    return;
  }
  if (hint) hint.classList.add("hidden");

  container.innerHTML = rows.map(slotRowFormHtml).join("");

  rows.forEach(row => {
    const rowEl = container.querySelector(`[data-row-id="${row.rowId}"]`);
    if (!rowEl) return;

    rowEl.querySelector("[data-field='bandId']").addEventListener("change", (e) => { row.bandId = e.target.value; });
    rowEl.querySelector("[data-field='startTime']").addEventListener("input", (e) => { row.startTime = e.target.value; });
    rowEl.querySelector("[data-field='endTime']").addEventListener("input", (e) => { row.endTime = e.target.value; });
    rowEl.querySelector("[data-field='price']").addEventListener("input", (e) => { row.price = e.target.value; });
    rowEl.querySelector("[data-field='stockTotal']").addEventListener("input", (e) => { row.stockTotal = e.target.value; });
    rowEl.querySelector("[data-action='remove-slot']").addEventListener("click", () => removeSlotRow(row.rowId));
  });
}

function slotRowFormHtml(row) {
  const bandOptionsHtml = mockBandOptions.map(b =>
    `<option value="${b.id}" ${Number(row.bandId) === b.id ? "selected" : ""}>${escapeHtml(b.name)}</option>`
  ).join("");

  return `
    <div class="card p-3 mb-2" data-row-id="${row.rowId}" style="border: 1px solid var(--border-color, #e5e7eb);">
      <div class="grid grid-cols-2 gap-2 mb-2">
        <select class="form-input" data-field="bandId" required>
          <option value="">Pilih band…</option>
          ${bandOptionsHtml}
        </select>
        <input type="number" class="form-input" data-field="price" placeholder="Harga (Rp)" min="0" value="${row.price}" required>
      </div>
      <div class="grid grid-cols-2 gap-2 mb-2">
        <input type="time" class="form-input" data-field="startTime" value="${row.startTime}" required>
        <input type="time" class="form-input" data-field="endTime" value="${row.endTime}" required>
      </div>
      <div class="flex items-center gap-2">
        <input type="number" class="form-input" data-field="stockTotal" placeholder="Stok tiket" min="1" value="${row.stockTotal}" required style="flex:1;">
        <button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="remove-slot" style="color: var(--error);" title="Hapus slot">
          <span class="material-symbols-outlined" style="font-size:18px;">delete</span>
        </button>
      </div>
    </div>
  `;
}

/* ---------------- Drag & Drop Poster Upload ---------------- */

function initPosterDropzone() {
  const dropzone = document.getElementById("poster-dropzone");
  const fileInput = document.getElementById("f-poster");

  dropzone.addEventListener("click", () => fileInput.click());

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });

  dropzone.addEventListener("dragleave", () => {
    dropzone.classList.remove("dragover");
  });

  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    const file = e.dataTransfer.files[0];
    if (file) handlePosterFile(file);
  });

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) handlePosterFile(file);
  });
}

function handlePosterFile(file) {
  const validTypes = ["image/jpeg", "image/png"];
  if (!validTypes.includes(file.type)) {
    showToast("Format file harus JPEG atau PNG.", "error");
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    showToast("Ukuran file maksimal 2MB.", "error");
    return;
  }

  pendingPosterFile = file;

  const reader = new FileReader();
  reader.onload = (evt) => {
    const preview = document.getElementById("poster-preview");
    preview.src = evt.target.result;
    preview.classList.remove("hidden");
    document.getElementById("poster-dropzone-text").classList.add("hidden");
  };
  reader.readAsDataURL(file);
}

function resetPosterDropzone() {
  pendingPosterFile = null;
  const preview = document.getElementById("poster-preview");
  preview.src = "";
  preview.classList.add("hidden");
  document.getElementById("poster-dropzone-text").classList.remove("hidden");
  document.getElementById("f-poster").value = "";
}

async function uploadEventPoster(eventId, file) {
  if (USE_MOCK) {
    await sleep(300);
    return;
  }
  const formData = new FormData();
  formData.append("poster", file);
  await apiRequest(`admin/events/${eventId}/poster`, { method: "POST", body: formData });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
