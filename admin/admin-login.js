/* ============================================================
   admin-login.js — CivicAssembly Admin Login Logic
   ============================================================
   Handles admin authentication using hardcoded credentials.
   Sets localStorage flag on success and redirects to dashboard.
   ============================================================ */

// ─── Hardcoded Admin Credentials ───
const ADMIN_EMAIL = "admin06@gmail.com";
const ADMIN_PASSWORD = "admin123";

// ─── DOM Elements ───
const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("admin-email");
const passwordInput = document.getElementById("admin-password");
const errorMessage = document.getElementById("error-message");
const errorText = document.getElementById("error-text");
const btnLogin = document.getElementById("btn-login");
const togglePasswordBtn = document.getElementById("toggle-password");

// ═══════════════════════════════════════
//  CHECK IF ALREADY LOGGED IN
// ═══════════════════════════════════════
(function checkExistingSession() {
  const isAdmin = localStorage.getItem("admin");
  if (isAdmin === "true") {
    console.log("✅ Admin already logged in — redirecting to dashboard");
    window.location.href = "admin.html";
  } else {
    console.log("🔐 No admin session — showing login page");
  }
})();

// ═══════════════════════════════════════
//  SHOW / HIDE ERROR
// ═══════════════════════════════════════
function showError(message) {
  errorText.textContent = message;
  errorMessage.classList.remove("hidden");

  // Add red border to inputs
  emailInput.classList.add("input-error");
  passwordInput.classList.add("input-error");

  console.warn("⚠️ Login Error:", message);
}

function hideError() {
  errorMessage.classList.add("hidden");
  emailInput.classList.remove("input-error");
  passwordInput.classList.remove("input-error");
}

// ═══════════════════════════════════════
//  TOGGLE PASSWORD VISIBILITY
// ═══════════════════════════════════════
togglePasswordBtn.addEventListener("click", function () {
  const isPassword = passwordInput.type === "password";
  passwordInput.type = isPassword ? "text" : "password";

  // Update icon
  const icon = this.querySelector(".material-symbols-outlined");
  icon.textContent = isPassword ? "visibility_off" : "visibility";

  console.log("👁️ Password visibility:", isPassword ? "shown" : "hidden");
});

// ═══════════════════════════════════════
//  CLEAR ERROR ON INPUT
// ═══════════════════════════════════════
emailInput.addEventListener("input", hideError);
passwordInput.addEventListener("input", hideError);

// ═══════════════════════════════════════
//  LOGIN FORM SUBMISSION
// ═══════════════════════════════════════
loginForm.addEventListener("submit", function (event) {
  // Prevent page reload
  event.preventDefault();

  console.log("🔄 Login attempt started…");

  // Get input values
  const enteredEmail = emailInput.value.trim();
  const enteredPassword = passwordInput.value.trim();

  console.log("📧 Email entered:", enteredEmail);
  console.log("🔑 Password entered:", "*".repeat(enteredPassword.length));

  // ── Validation ──
  if (!enteredEmail) {
    showError("Please enter your email address");
    emailInput.focus();
    return;
  }

  if (!enteredPassword) {
    showError("Please enter your password");
    passwordInput.focus();
    return;
  }

  // ── Show loading state ──
  btnLogin.classList.add("loading");

  // Small delay to simulate auth check (makes UX feel more real)
  setTimeout(function () {

    // ── Compare with hardcoded credentials ──
    if (enteredEmail === ADMIN_EMAIL && enteredPassword === ADMIN_PASSWORD) {

      // ✅ SUCCESS — Store admin flag in localStorage
      localStorage.setItem("admin", "true");
      console.log("✅ Login successful! localStorage 'admin' set to 'true'");
      console.log("✅ Redirecting to admin.html…");

      // Redirect to admin dashboard
      window.location.href = "admin.html";

    } else {

      // ❌ FAILED — Show error message
      btnLogin.classList.remove("loading");

      if (enteredEmail !== ADMIN_EMAIL) {
        showError("Invalid Admin Credentials — email not recognized");
      } else {
        showError("Invalid Admin Credentials — incorrect password");
      }

      console.error("❌ Login failed — credentials do not match");

      // Shake the card for visual feedback
      const card = document.querySelector(".login-card");
      card.style.animation = "none";
      card.offsetHeight; // Force reflow
      card.style.animation = "cardShake 0.4s ease";
    }

  }, 600);
});

// ── Card Shake Keyframes (injected via JS) ──
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes cardShake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-8px); }
    40% { transform: translateX(8px); }
    60% { transform: translateX(-5px); }
    80% { transform: translateX(5px); }
  }
`;
document.head.appendChild(styleSheet);

console.log("🔐 Admin Login page loaded and ready");
