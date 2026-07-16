/**
 * HakoStar — js/admin/bands.js
 * Logic untuk admin/bands.html: list + form create/edit + delete band.
 * Sesuai API_CONTRACT.md §5.6 (GET/POST/PUT/DELETE /api/admin/bands, POST /api/admin/bands/{id}/logo)
 * BR-2: hapus band yang sedang tampil di event upcoming/live -> 409 dari backend, tampilkan pesan asli.
 * BR-5: modal konfirmasi delete wajib tampilkan detail item, bukan "Anda yakin?" generik.
 *
 * Set USE_MOCK = false setelah backend siap dan berjalan di BASE_URL (js/api.js).
 */

const USE_MOCK = false;

const state = {
  page: 1,
  perPage: 10,
  search: "",
};

let pendingLogoFile = null;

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
      loadBands();
    }, 400));
  }

  document.getElementById("btn-add-band").addEventListener("click", () => openBandModal(null));
  document.getElementById("band-modal-close").addEventListener("click", closeBandModal);
  document.getElementById("band-modal-cancel").addEventListener("click", closeBandModal);
  document.getElementById("band-form").addEventListener("submit", handleBandSubmit);

  initLogoDropzone();

  loadBands();
});

/* ---------------- List ---------------- */

async function loadBands() {
  const tbody = document.getElementById("bands-table-body");
  tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6" style="color: var(--text-muted);">Memuat…</td></tr>`;

  try {
    const res = await fetchBands();
    const bands = res.data;

    if (bands.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6" style="color: var(--text-muted);">Belum ada band.</td></tr>`;
      document.getElementById("pagination").innerHTML = "";
      return;
    }

    tbody.innerHTML = bands.map(bandRowHtml).join("");
    bindRowActions(bands);

    renderPagination(document.getElementById("pagination"), res.meta, (page) => {
      state.page = page;
      loadBands();
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6" style="color: var(--error);">${escapeHtml(err.message || "Gagal memuat data band.")}</td></tr>`;
  }
}

async function fetchBands() {
  if (USE_MOCK) {
    await sleep(300);
    return applyMockFilters(mockAdminBandList);
  }

  const params = new URLSearchParams({ page: state.page, per_page: state.perPage });
  if (state.search) params.set("search", state.search);
  return apiRequest(`admin/bands?${params.toString()}`);
}

function applyMockFilters(mock) {
  let items = [...mock.data];
  if (state.search) {
    const q = state.search.toLowerCase();
    items = items.filter(b => b.name.toLowerCase().includes(q));
  }
  const total = items.length;
  const lastPage = Math.max(1, Math.ceil(total / state.perPage));
  const currentPage = Math.min(state.page, lastPage);
  const start = (currentPage - 1) * state.perPage;
  const paged = items.slice(start, start + state.perPage);
  return { success: true, data: paged, meta: { current_page: currentPage, per_page: state.perPage, total, last_page: lastPage } };
}

function bandRowHtml(band) {
  const logoUrl = resolveAssetUrl(band.logo_path);
  return `
    <tr data-band-id="${band.id}">
      <td>
        ${logoUrl
          ? `<img src="${logoUrl}" alt="${escapeHtml(band.name)}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;">`
          : `<div style="width:36px;height:36px;border-radius:50%;background:var(--primary-soft);display:flex;align-items:center;justify-content:center;color:var(--primary);">
               <span class="material-symbols-outlined" style="font-size:18px;">groups</span>
             </div>`}
      </td>
      <td>${escapeHtml(band.name)}</td>
      <td>${escapeHtml(band.genre || "-")}</td>
      <td style="max-width:280px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(band.description || "-")}</td>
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

function bindRowActions(bands) {
  document.querySelectorAll('#bands-table-body [data-action="edit"]').forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.closest("tr").dataset.bandId);
      const band = bands.find(b => b.id === id);
      openBandModal(band);
    });
  });

  document.querySelectorAll('#bands-table-body [data-action="delete"]').forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.closest("tr").dataset.bandId);
      const band = bands.find(b => b.id === id);
      confirmDeleteBand(band);
    });
  });
}

/* ---------------- Delete (BR-5, BR-2) ---------------- */

function confirmDeleteBand(band) {
  confirmDeleteModal({
    title: "Hapus Band",
    detailHtml: `Band <strong>${escapeHtml(band.name)}</strong> akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`,
    onConfirm: async () => {
      try {
        if (USE_MOCK) {
          await sleep(400);
        } else {
          await apiRequest(`admin/bands/${band.id}`, { method: "DELETE" });
        }
        showToast("Band berhasil dihapus.", "success");
        loadBands();
      } catch (err) {
        // BR-2: kalau band sedang tampil di event upcoming/live, backend balas 409
        // dengan pesan spesifik — tampilkan apa adanya, jangan diganti pesan generik.
        showToast(err.message || "Gagal menghapus band.", "error");
        throw err; // biar tombol modal kembali aktif (lihat confirmDeleteModal di utils.js)
      }
    },
  });
}

/* ---------------- Form Create/Edit ---------------- */

function openBandModal(band) {
  const modal = document.getElementById("band-modal");
  const form = document.getElementById("band-form");
  form.reset();
  clearBandFormErrors();
  resetLogoDropzone();

  document.getElementById("band-modal-title").textContent = band ? "Edit Band" : "Tambah Band";
  document.getElementById("f-band-id").value = band ? band.id : "";
  document.getElementById("f-name").value = band ? band.name : "";
  document.getElementById("f-genre").value = band ? (band.genre || "") : "";
  document.getElementById("f-description").value = band ? (band.description || "") : "";

  if (band && band.logo_path) {
    const url = resolveAssetUrl(band.logo_path);
    document.getElementById("logo-preview").src = url;
    document.getElementById("logo-preview").classList.remove("hidden");
    document.getElementById("logo-dropzone-text").classList.add("hidden");
  }

  modal.classList.remove("hidden");
}

function closeBandModal() {
  document.getElementById("band-modal").classList.add("hidden");
  pendingLogoFile = null;
}

async function handleBandSubmit(e) {
  e.preventDefault();
  clearBandFormErrors();

  const id = document.getElementById("f-band-id").value;
  const name = document.getElementById("f-name").value.trim();
  const genre = document.getElementById("f-genre").value.trim();
  const description = document.getElementById("f-description").value.trim();
  const submitBtn = document.getElementById("btn-save-band");

  if (!name) {
    setBandFieldError("name", "Nama band wajib diisi.");
    return;
  }
  if (name.length > 15) {
    setBandFieldError("name", "Nama band maksimal 15 karakter.");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Menyimpan...";

  const body = { name, genre, description };

  try {
    let bandId = id;
    if (USE_MOCK) {
      await sleep(400);
      bandId = id || Date.now();
    } else if (id) {
      await apiRequest(`admin/bands/${id}`, { method: "PUT", body });
    } else {
      const res = await apiRequest("admin/bands", { method: "POST", body });
      bandId = res.data.id;
    }

    // Upload logo setelah band tersimpan (butuh id band), sesuai pola upload avatar di js/profile.js
    if (pendingLogoFile) {
      await uploadBandLogo(bandId, pendingLogoFile);
    }

    showToast(id ? "Band berhasil diperbarui." : "Band berhasil ditambahkan.", "success");
    closeBandModal();
    loadBands();
  } catch (err) {
    if (err.errors) {
      Object.entries(err.errors).forEach(([field, messages]) => {
        setBandFieldError(field, messages[0]);
      });
    }
    showToast(err.message || "Gagal menyimpan band.", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Simpan Band";
  }
}

function setBandFieldError(field, message) {
  const errEl = document.getElementById(`err-${field}`);
  if (errEl) errEl.textContent = message;
}

function clearBandFormErrors() {
  document.querySelectorAll("#band-form .form-error-text").forEach(el => { el.textContent = ""; });
}

/* ---------------- Drag & Drop Logo Upload ---------------- */

function initLogoDropzone() {
  const dropzone = document.getElementById("logo-dropzone");
  const fileInput = document.getElementById("f-logo");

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
    if (file) handleLogoFile(file);
  });

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) handleLogoFile(file);
  });
}

function handleLogoFile(file) {
  const validTypes = ["image/jpeg", "image/png"];
  if (!validTypes.includes(file.type)) {
    showToast("Format file harus JPEG atau PNG.", "error");
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    showToast("Ukuran file maksimal 2MB.", "error");
    return;
  }

  pendingLogoFile = file;

  const reader = new FileReader();
  reader.onload = (evt) => {
    const preview = document.getElementById("logo-preview");
    preview.src = evt.target.result;
    preview.classList.remove("hidden");
    document.getElementById("logo-dropzone-text").classList.add("hidden");
  };
  reader.readAsDataURL(file);
}

function resetLogoDropzone() {
  pendingLogoFile = null;
  const preview = document.getElementById("logo-preview");
  preview.src = "";
  preview.classList.add("hidden");
  document.getElementById("logo-dropzone-text").classList.remove("hidden");
  document.getElementById("f-logo").value = "";
}

async function uploadBandLogo(bandId, file) {
  if (USE_MOCK) {
    await sleep(300);
    return;
  }
  const formData = new FormData();
  formData.append("logo", file);
  await apiRequest(`admin/bands/${bandId}/logo`, { method: "POST", body: formData });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
