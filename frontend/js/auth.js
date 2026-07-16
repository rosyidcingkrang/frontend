/**
 * HakoStar — js/auth.js
 * Logic untuk login.html dan register.html.
 * Sesuai API_CONTRACT.md §5.1
 */

document.addEventListener("DOMContentLoaded", () => {
  initDarkMode();

  const loginForm = document.getElementById("login-form");
  if (loginForm) initLoginForm(loginForm);

  const registerForm = document.getElementById("register-form");
  if (registerForm) initRegisterForm(registerForm);
});

/* ---------------- Login ---------------- */

function initLoginForm(form) {
  // Kalau sudah login, langsung lempar ke concerts
  if (localStorage.getItem("hakostar_token")) {
    window.location.href = "index.html";
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearFieldErrors(form);

    const login = form.querySelector("#login").value.trim();
    const password = form.querySelector("#password").value;
    const submitBtn = form.querySelector("button[type='submit']");

    if (!login || !password) {
      showToast("Username/email dan password wajib diisi.", "error");
      return;
    }

    setBtnLoading(submitBtn, true, "Masuk...");

    try {
      const res = await apiRequest("login", {
        method: "POST",
        body: { login, password },
      });

      localStorage.setItem("hakostar_token", res.data.token);
      localStorage.setItem("hakostar_user", JSON.stringify(res.data.user));

      showToast(`Selamat datang kembali, ${res.data.user.username}!`, "success");
      setTimeout(() => {
        window.location.href = res.data.user.role === "admin" ? "admin/dashboard.html" : "index.html";
      }, 500);
    } catch (err) {
      showToast(err.message || "Login gagal. Periksa kembali kredensial kamu.", "error");
    } finally {
      setBtnLoading(submitBtn, false, "Masuk");
    }
  });
}

/* ---------------- Register ---------------- */

function initRegisterForm(form) {
  if (localStorage.getItem("hakostar_token")) {
    window.location.href = "index.html";
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearFieldErrors(form);

    const username = form.querySelector("#username").value.trim();
    const email = form.querySelector("#email").value.trim();
    const password = form.querySelector("#password").value;
    const passwordConfirmation = form.querySelector("#password_confirmation").value;
    const submitBtn = form.querySelector("button[type='submit']");

    // Validasi ringan sisi client (UX saja, backend tetap validasi ulang)
    let hasError = false;
    if (username.length < 3 || username.length > 20) {
      setFieldError(form, "username", "Username harus 3-20 karakter.");
      hasError = true;
    }
    if (password.length < 8) {
      setFieldError(form, "password", "Password minimal 8 karakter.");
      hasError = true;
    }
    if (password !== passwordConfirmation) {
      setFieldError(form, "password_confirmation", "Konfirmasi password tidak cocok.");
      hasError = true;
    }
    if (hasError) return;

    setBtnLoading(submitBtn, true, "Mendaftar...");

    try {
      await apiRequest("register", {
        method: "POST",
        body: {
          username,
          email,
          password,
          password_confirmation: passwordConfirmation,
        },
      });

      showToast("Pendaftaran berhasil! Silakan login.", "success");
      setTimeout(() => { window.location.href = "login.html"; }, 900);
    } catch (err) {
      if (err.errors) {
        Object.entries(err.errors).forEach(([field, messages]) => {
          setFieldError(form, field, messages[0]);
        });
      }
      showToast(err.message || "Pendaftaran gagal.", "error");
    } finally {
      setBtnLoading(submitBtn, false, "Daftar Sekarang");
    }
  });
}

/* ---------------- Helpers ---------------- */

function setBtnLoading(btn, isLoading, loadingLabel) {
  if (!btn) return;
  if (isLoading) {
    btn.dataset.originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = loadingLabel;
  } else {
    btn.disabled = false;
    btn.textContent = btn.dataset.originalText || btn.textContent;
  }
}

function setFieldError(form, fieldName, message) {
  const input = form.querySelector(`#${fieldName}`);
  const errorEl = form.querySelector(`[data-error-for="${fieldName}"]`);
  if (input) input.classList.add("input-error");
  if (errorEl) errorEl.textContent = message;
}

function clearFieldErrors(form) {
  form.querySelectorAll(".input-error").forEach(el => el.classList.remove("input-error"));
  form.querySelectorAll("[data-error-for]").forEach(el => { el.textContent = ""; });
}
