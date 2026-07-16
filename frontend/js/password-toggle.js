/**
 * HakoStar — js/password-toggle.js
 * Toggle show/hide untuk input password. Dipakai di login.html & register.html.
 * Cukup taruh <button class="password-toggle-btn" data-toggle-for="ID_INPUT"> di sebelah input.
 */

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-toggle-for]").forEach(btn => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.toggleFor);
      if (!input) return;

      const icon = btn.querySelector(".material-symbols-outlined");
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      if (icon) icon.textContent = isHidden ? "visibility_off" : "visibility";
    });
  });
});
