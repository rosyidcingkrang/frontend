/**
 * HakoStar — js/admin/dashboard.js
 * Logic untuk admin/dashboard.html: 4 stat card + tabel event terbaru.
 * Sesuai API_CONTRACT.md §5.5–§5.7 (dihitung dari GET /api/admin/events, /admin/bands, /admin/users).
 *
 * Catatan: field total_tickets masih menunggu keputusan endpoint backend
 * (GET /api/admin/stats, sedang dikoordinasikan). Untuk sementara pakai mock dulu,
 * sambil menunggu konfirmasi field ini dari sisi backend sebelum di-hardcode ke logic asli.
 *
 * Set USE_MOCK = false setelah backend siap dan berjalan di BASE_URL (js/api.js).
 */

const USE_MOCK = false;

document.addEventListener("DOMContentLoaded", async () => {
  initDarkMode();
  if (!requireAuth()) return;

  const admin = await requireAdmin();
  if (!admin) return;

  document.getElementById("admin-username").textContent = admin.username;

  const logoutLink = document.getElementById("logout-link");
  if (logoutLink) logoutLink.addEventListener("click", (e) => { e.preventDefault(); handleLogout(); });

  loadDashboard();
});

async function loadDashboard() {
  try {
    const [statsRes, recentRes] = await fetchDashboardData();
    renderStats(statsRes);
    renderRecentEvents(recentRes.data);
  } catch (err) {
    showToast(err.message || "Gagal memuat data dashboard.", "error");
  }
}

async function fetchDashboardData() {
  if (USE_MOCK) {
    await sleep(300);
    return [mockAdminStats, mockRecentEvents];
  }

  // total_tickets masih menunggu konfirmasi endpoint GET /api/admin/stats dari backend.
  // Sementara diagregasi dari 3 endpoint admin yang sudah pasti ada di kontrak.
  const [eventsRes, bandsRes, usersRes] = await Promise.all([
    apiRequest("admin/events?per_page=5"),
    apiRequest("admin/bands?per_page=1"),
    apiRequest("admin/users?per_page=1"),
  ]);

  const stats = {
    total_events: eventsRes.meta.total,
    total_bands: bandsRes.meta.total,
    total_users: usersRes.meta.total,
    total_tickets: null, // menunggu keputusan endpoint backend
  };

  return [stats, eventsRes];
}

function renderStats(stats) {
  document.getElementById("stat-events").textContent = stats.total_events ?? "-";
  document.getElementById("stat-bands").textContent = stats.total_bands ?? "-";
  document.getElementById("stat-users").textContent = stats.total_users ?? "-";
  document.getElementById("stat-tickets").textContent = stats.total_tickets ?? "-";
}

function renderRecentEvents(events) {
  const tbody = document.getElementById("recent-events-body");
  if (!events || events.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center py-6" style="color: var(--text-muted);">Belum ada event.</td></tr>`;
    return;
  }

  tbody.innerHTML = events.slice(0, 5).map(event => `
    <tr>
      <td>${escapeHtml(event.title)}</td>
      <td>${formatDate(event.event_date)}</td>
      <td>${escapeHtml(event.venue_note || "-")}</td>
      <td>${statusBadgeHtml(event.status)}</td>
    </tr>
  `).join("");
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
