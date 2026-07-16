/**
 * HakoStar — js/profile.js
 * Logic untuk profile.html: lihat & edit profil, upload avatar.
 * Sesuai API_CONTRACT.md §5.2 (GET /me, PUT /me/profile, POST /me/avatar)
 */

const USE_MOCK = false;

const mockMe = {
  success: true,
  data: {
    id: 12,
    username: "yumeko123",
    email: "yumeko@example.com",
    role: "user",
    profile: { full_name: "Yumeko Saito", phone: "081234567890", avatar_path: null },
  },
};

document.addEventListener("DOMContentLoaded", async () => {
  initDarkMode();
  if (!requireAuth()) return;
  renderNavbarAuthState();

  await loadProfile();

  const form = document.getElementById("profile-form");
  if (form) form.addEventListener("submit", handleProfileUpdate);

  const avatarInput = document.getElementById("avatar-input");
  if (avatarInput) avatarInput.addEventListener("change", handleAvatarUpload);

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) logoutBtn.addEventListener("click", handleLogout);
});

async function loadProfile() {
  try {
    const res = USE_MOCK ? await mockDelay(mockMe) : await apiRequest("me");
    renderProfile(res.data);
    localStorage.setItem("hakostar_user", JSON.stringify(res.data));
  } catch (err) {
    showToast(err.message || "Gagal memuat profil.", "error");
  }
}

function renderProfile(user) {
  document.getElementById("profile-username").textContent = user.username;
  document.getElementById("profile-email").textContent = user.email;

  const avatarUrl = resolveAssetUrl(user.profile?.avatar_path);
  const avatarImg = document.getElementById("avatar-img");
  if (avatarUrl) {
    avatarImg.src = avatarUrl;
  } else {
    avatarImg.src = generateInitialsAvatar(user.username);
  }

  document.getElementById("full_name").value = user.profile?.full_name || "";
  document.getElementById("phone").value = user.profile?.phone || "";

  const roleBadge = document.getElementById("role-badge");
  if (roleBadge && user.role === "admin") {
    roleBadge.classList.remove("hidden");
  }
}

async function handleProfileUpdate(e) {
  e.preventDefault();
  const form = e.target;
  const submitBtn = form.querySelector("button[type='submit']");

  const full_name = form.querySelector("#full_name").value.trim();
  const phone = form.querySelector("#phone").value.trim();

  const body = {};
  if (full_name) body.full_name = full_name;
  if (phone) body.phone = phone;

  submitBtn.disabled = true;
  submitBtn.textContent = "Menyimpan...";

  try {
    if (USE_MOCK) {
      await mockDelay(null, 500);
    } else {
      await apiRequest("me/profile", { method: "PUT", body });
    }
    showToast("Profil berhasil diperbarui.", "success");
  } catch (err) {
    if (err.errors) {
      showToast(Object.values(err.errors)[0][0], "error");
    } else {
      showToast(err.message || "Gagal memperbarui profil.", "error");
    }
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Simpan Perubahan";
  }
}

async function handleAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const validTypes = ["image/jpeg", "image/png"];
  if (!validTypes.includes(file.type)) {
    showToast("Format file harus JPEG atau PNG.", "error");
    e.target.value = "";
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    showToast("Ukuran file maksimal 2MB.", "error");
    e.target.value = "";
    return;
  }

  // Preview instan sebelum upload selesai
  const reader = new FileReader();
  reader.onload = (evt) => { document.getElementById("avatar-img").src = evt.target.result; };
  reader.readAsDataURL(file);

  try {
    if (USE_MOCK) {
      await mockDelay(null, 600);
    } else {
      const formData = new FormData();
      formData.append("avatar", file);
      await apiRequest("me/avatar", { method: "POST", body: formData });
    }
    showToast("Foto profil berhasil diperbarui.", "success");
  } catch (err) {
    showToast(err.message || "Gagal mengunggah foto.", "error");
  }
}

/** generateInitialsAvatar — fallback avatar berbasis inisial username, sebagai data URI SVG */
function generateInitialsAvatar(username) {
  const initial = (username || "?").charAt(0).toUpperCase();
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96">
      <rect width="96" height="96" rx="48" fill="#7C3AED"/>
      <text x="50%" y="54%" font-family="Inter, sans-serif" font-size="36" font-weight="700" fill="white" text-anchor="middle" dominant-baseline="middle">${initial}</text>
    </svg>
  `;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function mockDelay(data, ms = 350) {
  return new Promise(resolve => setTimeout(() => resolve(data), ms));
}
