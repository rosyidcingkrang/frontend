/**
 * HakoStar — js/admin/users.js
 * Logic untuk admin/users.html: list + form edit + delete user.
 * Sesuai API_CONTRACT.md §5.7 (GET/PUT/DELETE /api/admin/users)
 * BR-5: modal konfirmasi delete wajib tampilkan detail item spesifik.
 *
 * Set USE_MOCK = false setelah backend siap dan berjalan di BASE_URL (js/api.js).
 */

const USE_MOCK = false;

const state = {
  page: 1,
  perPage: 10,
  search: "",
};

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
      loadUsers();
    }, 400));
  }

  document.getElementById("user-modal-close").addEventListener("click", closeUserModal);
  document.getElementById("user-modal-cancel").addEventListener("click", closeUserModal);
  document.getElementById("user-form").addEventListener("submit", handleUserSubmit);

  loadUsers();
});

/* ---------------- List ---------------- */

async function loadUsers() {
  const tbody = document.getElementById("users-table-body");
  tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6" style="color: var(--text-muted);">Memuat…</td></tr>`;

  try {
    const res = await fetchUsers();
    const users = res.data;

    if (users.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6" style="color: var(--text-muted);">Belum ada user.</td></tr>`;
      document.getElementById("pagination").innerHTML = "";
      return;
    }

    tbody.innerHTML = users.map(userRowHtml).join("");
    bindRowActions(users);

    renderPagination(document.getElementById("pagination"), res.meta, (page) => {
      state.page = page;
      loadUsers();
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6" style="color: var(--error);">${escapeHtml(err.message || "Gagal memuat data user.")}</td></tr>`;
  }
}

async function fetchUsers() {
  if (USE_MOCK) {
    await sleep(300);
    return applyMockFilters(mockAdminUserList);
  }

  const params = new URLSearchParams({ page: state.page, per_page: state.perPage });
  if (state.search) params.set("search", state.search);
  return apiRequest(`admin/users?${params.toString()}`);
}

function applyMockFilters(mock) {
  let items = [...mock.data];
  if (state.search) {
    const q = state.search.toLowerCase();
    items = items.filter(u => u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }
  const total = items.length;
  const lastPage = Math.max(1, Math.ceil(total / state.perPage));
  const currentPage = Math.min(state.page, lastPage);
  const start = (currentPage - 1) * state.perPage;
  const paged = items.slice(start, start + state.perPage);
  return { success: true, data: paged, meta: { current_page: currentPage, per_page: state.perPage, total, last_page: lastPage } };
}

function userRowHtml(user) {
  return `
    <tr data-user-id="${user.id}">
      <td>${escapeHtml(user.username)}</td>
      <td>${escapeHtml(user.email)}</td>
      <td>${escapeHtml(user.full_name || "-")}</td>
      <td>${formatDate(user.created_at)}</td>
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

function bindRowActions(users) {
  document.querySelectorAll('#users-table-body [data-action="edit"]').forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.closest("tr").dataset.userId);
      const user = users.find(u => u.id === id);
      openUserModal(user);
    });
  });

  document.querySelectorAll('#users-table-body [data-action="delete"]').forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.closest("tr").dataset.userId);
      const user = users.find(u => u.id === id);
      confirmDeleteUser(user);
    });
  });
}

/* ---------------- Delete (BR-5) ---------------- */

function confirmDeleteUser(user) {
  confirmDeleteModal({
    title: "Hapus User",
    detailHtml: `User <strong>${escapeHtml(user.username)}</strong> (${escapeHtml(user.email)}) akan dihapus permanen beserta seluruh riwayat tiketnya.`,
    onConfirm: async () => {
      try {
        if (USE_MOCK) {
          await sleep(400);
        } else {
          await apiRequest(`admin/users/${user.id}`, { method: "DELETE" });
        }
        showToast("User berhasil dihapus.", "success");
        loadUsers();
      } catch (err) {
        showToast(err.message || "Gagal menghapus user.", "error");
        throw err;
      }
    },
  });
}

/* ---------------- Form Edit ---------------- */

function openUserModal(user) {
  const modal = document.getElementById("user-modal");
  const form = document.getElementById("user-form");
  form.reset();
  clearUserFormErrors();

  document.getElementById("f-user-id").value = user.id;
  document.getElementById("f-username").value = user.username;
  document.getElementById("f-email").value = user.email;

  modal.classList.remove("hidden");
}

function closeUserModal() {
  document.getElementById("user-modal").classList.add("hidden");
}

async function handleUserSubmit(e) {
  e.preventDefault();
  clearUserFormErrors();

  const id = document.getElementById("f-user-id").value;
  const username = document.getElementById("f-username").value.trim();
  const email = document.getElementById("f-email").value.trim();
  const submitBtn = document.getElementById("btn-save-user");

  let hasError = false;
  if (username.length < 3 || username.length > 20) {
    setUserFieldError("username", "Username harus 3-20 karakter.");
    hasError = true;
  }
  if (!email) {
    setUserFieldError("email", "Email wajib diisi.");
    hasError = true;
  }
  if (hasError) return;

  submitBtn.disabled = true;
  submitBtn.textContent = "Menyimpan...";

  try {
    if (USE_MOCK) {
      await sleep(400);
    } else {
      await apiRequest(`admin/users/${id}`, { method: "PUT", body: { username, email } });
    }
    showToast("User berhasil diperbarui.", "success");
    closeUserModal();
    loadUsers();
  } catch (err) {
    if (err.errors) {
      Object.entries(err.errors).forEach(([field, messages]) => {
        setUserFieldError(field, messages[0]);
      });
    }
    showToast(err.message || "Gagal menyimpan user.", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Simpan";
  }
}

function setUserFieldError(field, message) {
  const errEl = document.getElementById(`err-${field}`);
  if (errEl) errEl.textContent = message;
}

function clearUserFormErrors() {
  document.querySelectorAll("#user-form .form-error-text").forEach(el => { el.textContent = ""; });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
