/**
 * HakoStar — js/api.js
 * Wrapper fetch terpusat. Semua halaman lain bergantung ke file ini.
 * Sesuai API_CONTRACT.md §1.1–1.3
 */

const BASE_URL = "https://backend-production.up.railway.app";

/**
 * apiRequest — panggil endpoint backend.
 * @param {string} endpoint - path setelah /api, mis. "events" atau "tickets/5/download"
 * @param {object} options
 * @param {string} options.method - GET/POST/PUT/DELETE (default GET)
 * @param {object|FormData|null} options.body - body request
 * @param {boolean} options.isBlob - true jika response yang diharapkan adalah file binary (mis. download tiket)
 * @param {boolean} options.silent401 - jika true, tidak tampilkan alert saat SESSION_EXPIRED (dipakai saat cek awal halaman)
 */
async function apiRequest(endpoint, { method = "GET", body = null, isBlob = false, silent401 = false } = {}) {
  const url = `${BASE_URL}/${endpoint.replace(/^\/+/, "")}`;

  const headers = { Accept: "application/json" };
  const token = localStorage.getItem("hakostar_token");
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const options = { method, headers };

  if (body instanceof FormData) {
    options.body = body; // jangan set Content-Type, browser yang atur boundary
  } else if (body !== null && body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(url, options);
  } catch (networkErr) {
    throw new ApiError("Tidak dapat terhubung ke server. Pastikan backend berjalan.", 0, null);
  }

  // 401 — token invalid/expired (§1.3)
  if (res.status === 401) {
    let data = null;
    try { data = await res.json(); } catch (e) { /* body kosong/non-JSON */ }

    localStorage.removeItem("hakostar_token");
    localStorage.removeItem("hakostar_user");

    const isSessionExpired = data && data.message === "SESSION_EXPIRED";
    if (!silent401) {
      showToast(isSessionExpired ? "Sesi kamu sudah berakhir. Silakan login ulang." : "Silakan login terlebih dahulu.", "error");
    }

    if (!location.pathname.endsWith("login.html")) {
      setTimeout(() => { window.location.href = getRelativePath("login.html"); }, 400);
    }
    throw new ApiError(data?.message || "Unauthorized", 401, data);
  }

  // Response file binary (download tiket)
  if (isBlob) {
    if (!res.ok) {
      let errData = {};
      try { errData = await res.json(); } catch (e) { /* ignore */ }
      throw new ApiError(errData.message || "Gagal mengunduh file", res.status, errData);
    }
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/);
    const filename = match ? match[1] : "ticket.jpg";
    return { blob, filename };
  }

  let data;
  try {
    data = await res.json();
  } catch (e) {
    throw new ApiError("Response server tidak valid", res.status, null);
  }

  if (!res.ok || data.success === false) {
    throw new ApiError(data.message || "Terjadi kesalahan", res.status, data);
  }

  return data;
}

/** Error khusus API supaya caller bisa cek .status dan .errors (validasi 422) */
class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.errors = data?.errors || null;
  }
}

/**
 * requireAuth — cek token ada di localStorage (cek ringan sisi client).
 * Panggil di awal tiap halaman privat. Validasi sesungguhnya tetap di backend tiap request.
 * @param {boolean} adminOnly - jika true, redirect kalau bukan admin (perlu data user dari GET /me)
 */
function requireAuth() {
  const token = localStorage.getItem("hakostar_token");
  if (!token) {
    window.location.href = getRelativePath("login.html");
    return false;
  }
  return true;
}

/** getCurrentUser — ambil user tersimpan di localStorage (hasil login/me terakhir) */
function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("hakostar_user") || "null");
  } catch (e) {
    return null;
  }
}

/**
 * requireAdmin — panggil setelah requireAuth() di halaman admin/*.
 * Melakukan GET /me untuk validasi role terbaru dari server (bukan cuma percaya localStorage),
 * redirect keluar kalau bukan admin.
 */
async function requireAdmin() {
  if (!requireAuth()) return false;
  try {
    const res = await apiRequest("me");
    localStorage.setItem("hakostar_user", JSON.stringify(res.data));
    if (res.data.role !== "admin") {
      showToast("Halaman ini khusus admin.", "error");
      setTimeout(() => { window.location.href = getRelativePath("index.html"); }, 600);
      return false;
    }
    return res.data;
  } catch (e) {
    return false;
  }
}

/** getRelativePath — bantu redirect konsisten baik dipanggil dari root maupun dari admin/ */
function getRelativePath(page) {
  const inAdmin = location.pathname.includes("/admin/");
  if (page.startsWith("admin/")) {
    return inAdmin ? page.replace("admin/", "") : page;
  }
  return inAdmin ? `../${page}` : page;
}

/** showToast — notifikasi ringan pojok bawah. Butuh <div id="toast"></div> di HTML. */
function showToast(message, type = "success") {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => {
    toast.className = "toast";
  }, 3000);
}

/** downloadBlob — trigger download file dari Blob (dipakai untuk tiket JPEG) */
function downloadBlobFile(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
