/**
 * HakoStar — js/ticket-history.js
 * Logic untuk ticket-history.html: riwayat pembelian tiket + download JPEG.
 * Sesuai API_CONTRACT.md §5.4 (GET /api/tickets/history, GET /api/tickets/{id}/download)
 */

const USE_MOCK = false;

const historyState = {
  page: 1,
  perPage: 10,
};

document.addEventListener("DOMContentLoaded", async () => {
  initDarkMode();
  if (!requireAuth()) return;
  renderNavbarAuthState();

  await loadHistory();
});

async function loadHistory() {
  const listContainer = document.getElementById("ticket-list");
  const emptyState = document.getElementById("empty-state");
  const paginationContainer = document.getElementById("pagination");

  listContainer.innerHTML = Array(3).fill(`<div class="skeleton" style="height:100px; border-radius: var(--radius-lg);"></div>`).join("");
  emptyState.classList.add("hidden");

  try {
    const res = await fetchHistory();

    if (res.data.length === 0) {
      listContainer.innerHTML = "";
      emptyState.classList.remove("hidden");
      paginationContainer.innerHTML = "";
      return;
    }

    listContainer.innerHTML = res.data.map(ticketCardHtml).join("");

    listContainer.querySelectorAll("[data-download-id]").forEach(btn => {
      btn.addEventListener("click", () => handleDownload(btn));
    });

    renderPagination(paginationContainer, res.meta, (page) => {
      historyState.page = page;
      loadHistory();
    });
  } catch (err) {
    listContainer.innerHTML = "";
    emptyState.classList.remove("hidden");
    emptyState.querySelector("p").textContent = err.message || "Gagal memuat riwayat tiket.";
  }
}

async function fetchHistory() {
  if (USE_MOCK) {
    await sleep(300);
    return mockTicketHistory;
  }
  const params = new URLSearchParams({ page: historyState.page, per_page: historyState.perPage });
  return apiRequest(`tickets/history?${params.toString()}`);
}

function ticketCardHtml(ticket) {
  return `
    <div class="ticket-card fade-in">
      <div class="ticket-card-stub"></div>
      <div class="ticket-card-body">
        <div style="min-width:0;">
          <div class="flex items-center gap-2 flex-wrap mb-1">
            <span class="ticket-code-tag">${escapeHtml(ticket.ticket_code)}</span>
          </div>
          <h4 class="font-bold" style="color: var(--text-primary);">${escapeHtml(ticket.event_title)}</h4>
          <div class="text-sm mt-1" style="color: var(--text-secondary);">
            ${escapeHtml(ticket.band_name)} · ${formatDate(ticket.event_date)}, ${formatTime(ticket.start_time)}
          </div>
          <div class="text-xs mt-1" style="color: var(--text-muted);">
            Dibeli ${formatDateTime(ticket.purchased_at)}
          </div>
        </div>
        <div style="text-align:right; flex-shrink:0;">
          <div class="text-sm" style="color: var(--text-secondary);">${ticket.quantity}x tiket</div>
          <div class="font-bold text-lg mb-2" style="color: var(--primary); font-family: var(--font-heading);">
            ${formatCurrency(ticket.total_price)}
          </div>
          <button class="btn btn-secondary btn-sm" data-download-id="${ticket.ticket_id}" data-ticket-code="${escapeHtml(ticket.ticket_code)}">
            <span class="material-symbols-outlined" style="font-size:16px;">download</span>
            Unduh Tiket
          </button>
        </div>
      </div>
    </div>
  `;
}

async function handleDownload(btn) {
  const ticketId = btn.dataset.downloadId;
  const originalHtml = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="material-symbols-outlined" style="font-size:16px;">hourglass_top</span> Mengunduh...`;

  try {
    if (USE_MOCK) {
      await sleep(500);
      showToast("Mode demo: unduh tiket hanya aktif setelah terhubung ke backend.", "error");
      return;
    }

    const { blob, filename } = await apiRequest(`tickets/${ticketId}/download`, { isBlob: true });
    downloadBlobFile(blob, filename);
    showToast("Tiket berhasil diunduh.", "success");
  } catch (err) {
    showToast(err.message || "Gagal mengunduh tiket.", "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
