/**
 * HakoStar — js/concert-detail.js
 * Logic untuk concert-detail.html: tampilkan detail event + slot per band + form beli tiket.
 * Sesuai API_CONTRACT.md §5.3 (GET /api/events/{id}) dan §5.4 (POST /api/tickets)
 * BR-1: total harga per transaksi tidak boleh > Rp 800.000 (validasi UX saja, backend validasi ulang)
 * BR-8: 1 transaksi hanya untuk 1 performance_slot
 */

const USE_MOCK = false;
const MAX_TRANSACTION = 800000;

const purchaseState = {
  eventId: null,
  event: null,
  selectedSlot: null,
  quantity: 1,
};

document.addEventListener("DOMContentLoaded", () => {
  initDarkMode();
  renderNavbarAuthState();

  const params = new URLSearchParams(window.location.search);
  purchaseState.eventId = params.get("id");

  if (!purchaseState.eventId) {
    window.location.href = "concerts.html";
    return;
  }

  loadEventDetail();

  const qtyMinusBtn = document.getElementById("qty-minus");
  const qtyPlusBtn = document.getElementById("qty-plus");
  const buyBtn = document.getElementById("buy-btn");

  if (qtyMinusBtn) qtyMinusBtn.addEventListener("click", () => changeQuantity(-1));
  if (qtyPlusBtn) qtyPlusBtn.addEventListener("click", () => changeQuantity(1));
  if (buyBtn) buyBtn.addEventListener("click", handlePurchase);
});

async function loadEventDetail() {
  const container = document.getElementById("event-detail-container");
  try {
    const res = await fetchEventDetail(purchaseState.eventId);
    purchaseState.event = res.data;
    renderEventDetail(res.data);
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="material-symbols-outlined">error</span>
        <p>${escapeHtml(err.message || "Konser tidak ditemukan.")}</p>
        <a href="concerts.html" class="btn btn-secondary btn-sm" style="margin-top:1rem;">Kembali ke daftar konser</a>
      </div>
    `;
  }
}

async function fetchEventDetail(id) {
  if (USE_MOCK) {
    await sleep(300);
    if (String(mockEventDetail.data.id) !== String(id)) {
      // tetap kembalikan mock (demo), tapi biasanya di sini backend akan 404 kalau id tidak cocok
    }
    return mockEventDetail;
  }
  return apiRequest(`events/${id}`);
}

function renderEventDetail(event) {
  document.title = `${event.title} — HakoStar`;

  const posterUrl = resolveAssetUrl(event.poster_path);
  document.getElementById("event-poster").src = posterUrl || "";
  if (!posterUrl) {
    document.getElementById("event-poster").classList.add("hidden");
    document.getElementById("event-poster-placeholder").classList.remove("hidden");
  }

  document.getElementById("event-status-badge").outerHTML = statusBadgeHtml(event.status).replace("<span", `<span id="event-status-badge"`);
  document.getElementById("event-title").textContent = event.title;
  document.getElementById("event-date").textContent = formatDateLong(event.event_date);
  if (event.venue_note) {
    document.getElementById("event-venue").textContent = event.venue_note;
  } else {
    document.getElementById("event-venue-wrap").classList.add("hidden");
  }

  const slotList = document.getElementById("slot-list");
  if (!event.slots || event.slots.length === 0) {
    slotList.innerHTML = `<p style="color: var(--text-muted);">Belum ada slot band untuk konser ini.</p>`;
    return;
  }

  slotList.innerHTML = event.slots.map(slotRowHtml).join("");

  slotList.querySelectorAll("[data-slot-id]").forEach(row => {
    row.addEventListener("click", () => selectSlot(row, event.slots));
  });

  // Auto-select slot pertama yang masih ada stok, kalau event masih upcoming/live
  const firstAvailable = event.slots.find(s => s.stock_available > 0);
  if (firstAvailable && event.status !== "past") {
    const row = slotList.querySelector(`[data-slot-id="${firstAvailable.id}"]`);
    if (row) selectSlot(row, event.slots);
  } else {
    updatePurchaseBox(event);
  }
}

function slotRowHtml(slot) {
  const logoUrl = resolveAssetUrl(slot.band.logo_path);
  const soldOut = slot.stock_available <= 0;
  const pctSold = Math.round(((slot.stock_total - slot.stock_available) / slot.stock_total) * 100);

  return `
    <div class="slot-row ${soldOut ? "" : "cursor-pointer"}" data-slot-id="${slot.id}" style="${soldOut ? "opacity:0.55; cursor:not-allowed;" : ""}">
      ${logoUrl
        ? `<img src="${logoUrl}" class="band-logo-circle" alt="${escapeHtml(slot.band.name)}">`
        : `<div class="band-logo-circle" style="display:flex;align-items:center;justify-content:center;color:var(--primary);">
             <span class="material-symbols-outlined" style="font-size:24px;">groups</span>
           </div>`
      }
      <div style="flex:1; min-width:0;">
        <div class="flex items-center justify-between gap-2">
          <h4 class="font-bold" style="color: var(--text-primary);">${escapeHtml(slot.band.name)}</h4>
          <span class="font-bold" style="color: var(--primary); white-space:nowrap;">${formatCurrency(slot.price)}</span>
        </div>
        <div class="text-sm mt-0.5" style="color: var(--text-secondary);">${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}</div>
        <div class="mt-2 flex items-center gap-2">
          <div class="stock-bar-track" style="flex:1;">
            <div class="stock-bar-fill" style="width:${pctSold}%;"></div>
          </div>
          <span class="text-xs" style="color: var(--text-muted); white-space:nowrap;">
            ${soldOut ? "Habis" : `${slot.stock_available} tersisa`}
          </span>
        </div>
      </div>
    </div>
  `;
}

function selectSlot(row, slots) {
  if (row.style.cursor === "not-allowed") return;

  document.querySelectorAll(".slot-row").forEach(r => r.classList.remove("selected"));
  row.classList.add("selected");

  const slotId = Number(row.dataset.slotId);
  purchaseState.selectedSlot = slots.find(s => s.id === slotId);
  purchaseState.quantity = 1;

  updatePurchaseBox(purchaseState.event);
}

function changeQuantity(delta) {
  if (!purchaseState.selectedSlot) return;
  const newQty = purchaseState.quantity + delta;
  const maxByStock = purchaseState.selectedSlot.stock_available;
  const maxByPrice = Math.floor(MAX_TRANSACTION / purchaseState.selectedSlot.price);
  const max = Math.min(maxByStock, maxByPrice);

  if (newQty >= 1 && newQty <= max) {
    purchaseState.quantity = newQty;
    updatePurchaseBox(purchaseState.event);
  }
}

function updatePurchaseBox(event) {
  const box = document.getElementById("purchase-summary");
  const slot = purchaseState.selectedSlot;

  if (!slot || event.status === "past") {
    box.querySelector("#purchase-empty")?.classList.remove("hidden");
    box.querySelector("#purchase-filled")?.classList.add("hidden");
    return;
  }

  box.querySelector("#purchase-empty")?.classList.add("hidden");
  box.querySelector("#purchase-filled")?.classList.remove("hidden");

  document.getElementById("summary-band-name").textContent = slot.band.name;
  document.getElementById("summary-time").textContent = `${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}`;
  document.getElementById("qty-value").textContent = purchaseState.quantity;

  const total = slot.price * purchaseState.quantity;
  document.getElementById("summary-total").textContent = formatCurrency(total);

  const buyBtn = document.getElementById("buy-btn");
  const warningEl = document.getElementById("purchase-warning");
  const maxByPrice = Math.floor(MAX_TRANSACTION / slot.price);
  const maxQty = Math.min(slot.stock_available, maxByPrice);

  document.getElementById("qty-plus").disabled = purchaseState.quantity >= maxQty;
  document.getElementById("qty-minus").disabled = purchaseState.quantity <= 1;

  if (total > MAX_TRANSACTION) {
    warningEl.textContent = `Total melebihi batas maksimum ${formatCurrency(MAX_TRANSACTION)} per transaksi.`;
    warningEl.classList.remove("hidden");
    buyBtn.disabled = true;
  } else if (slot.stock_available <= 0) {
    warningEl.textContent = "Stok tiket untuk slot ini sudah habis.";
    warningEl.classList.remove("hidden");
    buyBtn.disabled = true;
  } else {
    warningEl.classList.add("hidden");
    buyBtn.disabled = false;
  }
}

async function handlePurchase() {
  if (!requireAuth()) {
    showToast("Silakan login terlebih dahulu untuk membeli tiket.", "error");
    setTimeout(() => { window.location.href = "login.html"; }, 700);
    return;
  }

  const slot = purchaseState.selectedSlot;
  if (!slot) return;

  const buyBtn = document.getElementById("buy-btn");
  buyBtn.disabled = true;
  buyBtn.textContent = "Memproses...";

  try {
    if (USE_MOCK) {
      await sleep(500);
      showToast("Tiket berhasil dibeli! (mode demo)", "success");
      setTimeout(() => { window.location.href = "ticket-history.html"; }, 900);
      return;
    }

    const res = await apiRequest("tickets", {
      method: "POST",
      body: { performance_slot_id: slot.id, quantity: purchaseState.quantity },
    });

    showToast(`Tiket berhasil dibeli! Kode: ${res.data.ticket_code}`, "success");
    setTimeout(() => { window.location.href = "ticket-history.html"; }, 1200);
  } catch (err) {
    showToast(err.message || "Gagal membeli tiket.", "error");
    buyBtn.disabled = false;
    buyBtn.textContent = "Beli Tiket";
    // refresh slot data kalau stok berubah / konflik (409)
    if (err.status === 409) loadEventDetail();
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
