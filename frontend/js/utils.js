/**
 * HakoStar — js/utils.js
 * Fungsi bantu yang dipakai berulang di banyak halaman.
 */

/** formatDate — "2026-07-20" -> "20 Jul 2026" */
function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

/** formatDateLong — "2026-07-20" -> "Senin, 20 Juli 2026" */
function formatDateLong(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** formatDateTime — ISO string dengan offset -> "20 Jul 2026, 10:15 WIB" */
function formatDateTime(isoString) {
  if (!isoString) return "-";
  const date = new Date(isoString);
  const datePart = date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  const timePart = date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  return `${datePart}, ${timePart} WIB`;
}

/** formatTime — "18:00" atau ISO -> "18:00 WIB" */
function formatTime(timeString) {
  if (!timeString) return "-";
  // Sudah format HH:mm polos dari backend (field TIME)
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(timeString)) {
    return `${timeString.slice(0, 5)} WIB`;
  }
  const date = new Date(timeString);
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
}

/** formatCurrency — 150000 -> "Rp150.000" */
function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num);
}

/** debounce — dipakai untuk input search supaya tidak fetch tiap ketikan */
function debounce(fn, delay = 400) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/** statusBadgeHtml — render badge status event (live/upcoming/past) */
function statusBadgeHtml(status) {
  const map = {
    live: `<span class="badge badge-live">Live</span>`,
    upcoming: `<span class="badge badge-upcoming">Upcoming</span>`,
    past: `<span class="badge badge-past">Selesai</span>`,
  };
  return map[status] || "";
}

/** escapeHtml — cegah HTML injection saat render teks dari user/API ke innerHTML */
function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** resolveAssetUrl — path dari backend seperti "/storage/logos/3.jpg" perlu domain backend, bukan domain frontend */
function resolveAssetUrl(path) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  const backendOrigin = BASE_URL.replace(/\/api\/?$/, "");
  return `${backendOrigin}${path}`;
}

/* ---------------- Dark Mode ---------------- */

function initDarkMode() {
  const saved = localStorage.getItem("hakostar_theme");
  if (saved === "dark") {
    document.documentElement.classList.add("dark-mode");
  }
  const toggleBtn = document.getElementById("theme-toggle");
  if (toggleBtn) {
    updateThemeIcon(toggleBtn);
    toggleBtn.addEventListener("click", () => {
      document.documentElement.classList.toggle("dark-mode");
      const isDark = document.documentElement.classList.contains("dark-mode");
      localStorage.setItem("hakostar_theme", isDark ? "dark" : "light");
      updateThemeIcon(toggleBtn);
    });
  }
}

function updateThemeIcon(btn) {
  const isDark = document.documentElement.classList.contains("dark-mode");
  const icon = btn.querySelector(".material-symbols-outlined");
  if (icon) icon.textContent = isDark ? "light_mode" : "dark_mode";
}

/* ---------------- Navbar rendering (dipakai di semua halaman publik) ---------------- */

function renderNavbarAuthState() {
  const user = getCurrentUser();
  const guestEls = document.querySelectorAll("[data-nav-guest]");
  const userEls = document.querySelectorAll("[data-nav-user]");
  const adminEls = document.querySelectorAll("[data-nav-admin]");
  const usernameEls = document.querySelectorAll("[data-nav-username]");

  if (user) {
    guestEls.forEach(el => el.classList.add("hidden"));
    userEls.forEach(el => el.classList.remove("hidden"));
    usernameEls.forEach(el => { el.textContent = user.username; });
    adminEls.forEach(el => el.classList.toggle("hidden", user.role !== "admin"));
  } else {
    guestEls.forEach(el => el.classList.remove("hidden"));
    userEls.forEach(el => el.classList.add("hidden"));
    adminEls.forEach(el => el.classList.add("hidden"));
  }
}

async function handleLogout() {
  try {
    await apiRequest("logout", { method: "POST" });
  } catch (e) {
    // tetap lanjut hapus token lokal walau request gagal
  }
  localStorage.removeItem("hakostar_token");
  localStorage.removeItem("hakostar_user");
  window.location.href = getRelativePath("index.html");
}

/* ---------------- Modal konfirmasi delete (BR-5) ---------------- */

/**
 * confirmDeleteModal — tampilkan modal konfirmasi sebelum aksi delete.
 * @param {string} title - judul modal
 * @param {string} detailHtml - detail spesifik item (nama, tanggal, dsb)
 * @param {function} onConfirm - dipanggil kalau user klik "Hapus"
 */
function confirmDeleteModal({ title, detailHtml, confirmLabel = "Hapus", onConfirm }) {
  const existing = document.getElementById("confirm-modal");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "confirm-modal";
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal-box">
      <div class="flex items-start gap-3 mb-4">
        <span class="material-symbols-outlined" style="color: var(--error); font-size: 28px;">warning</span>
        <div>
          <h3 class="text-lg font-bold" style="color: var(--text-primary);">${escapeHtml(title)}</h3>
          <div class="text-sm mt-1" style="color: var(--text-secondary);">${detailHtml}</div>
        </div>
      </div>
      <div class="flex justify-end gap-2 mt-6">
        <button class="btn btn-secondary btn-sm" id="confirm-modal-cancel">Batal</button>
        <button class="btn btn-danger btn-sm" id="confirm-modal-confirm">${escapeHtml(confirmLabel)}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.getElementById("confirm-modal-cancel").addEventListener("click", close);
  document.getElementById("confirm-modal-confirm").addEventListener("click", async () => {
    const btn = document.getElementById("confirm-modal-confirm");
    btn.disabled = true;
    btn.textContent = "Memproses...";
    try {
      await onConfirm();
      close();
    } catch (e) {
      btn.disabled = false;
      btn.textContent = confirmLabel;
      // error toast sudah ditangani caller/apiRequest
    }
  });
}

/* ---------------- Pagination renderer ---------------- */

/**
 * renderPagination — render tombol halaman ke sebuah container.
 * @param {HTMLElement} container
 * @param {object} meta - {current_page, per_page, total, last_page}
 * @param {function} onPageChange - dipanggil dengan nomor halaman baru
 */
function renderPagination(container, meta, onPageChange) {
  if (!container) return;
  const { current_page, last_page } = meta;
  if (last_page <= 1) {
    container.innerHTML = "";
    return;
  }

  let html = "";
  html += `<button class="page-btn" data-page="${current_page - 1}" ${current_page === 1 ? "disabled" : ""}>
    <span class="material-symbols-outlined" style="font-size:18px;">chevron_left</span>
  </button>`;

  const pages = getPageRange(current_page, last_page);
  pages.forEach(p => {
    if (p === "...") {
      html += `<span class="page-btn" style="border:none; background:transparent;">…</span>`;
    } else {
      html += `<button class="page-btn ${p === current_page ? "active" : ""}" data-page="${p}">${p}</button>`;
    }
  });

  html += `<button class="page-btn" data-page="${current_page + 1}" ${current_page === last_page ? "disabled" : ""}>
    <span class="material-symbols-outlined" style="font-size:18px;">chevron_right</span>
  </button>`;

  container.innerHTML = html;
  container.querySelectorAll("button[data-page]").forEach(btn => {
    btn.addEventListener("click", () => {
      const page = Number(btn.dataset.page);
      if (page >= 1 && page <= last_page) onPageChange(page);
    });
  });
}

function getPageRange(current, last) {
  const delta = 1;
  const range = [];
  for (let i = Math.max(1, current - delta); i <= Math.min(last, current + delta); i++) {
    range.push(i);
  }
  if (range[0] > 1) {
    if (range[0] > 2) range.unshift("...");
    range.unshift(1);
  }
  if (range[range.length - 1] < last) {
    if (range[range.length - 1] < last - 1) range.push("...");
    range.push(last);
  }
  return range;
}
