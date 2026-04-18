/* ============================================================
   govt-login.js — Government Portal Login Logic
   ============================================================ */

const GOVT_EMAIL = "govtcivic@gmail.com";
const GOVT_PASSWORD = "govt123";

const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("govt-email");
const passwordInput = document.getElementById("govt-password");
const errorMessage = document.getElementById("error-message");
const errorText = document.getElementById("error-text");
const btnLogin = document.getElementById("btn-login");
const togglePasswordBtn = document.getElementById("toggle-password");

// Check existing session
(function checkExistingSession() {
  if (localStorage.getItem("govt") === "true") {
    console.log("✅ Govt already logged in — redirecting to dashboard");
    window.location.href = "govt.html";
  } else {
    console.log("🔐 No govt session — showing login page");
  }
})();

function showError(message) {
  errorText.textContent = message;
  errorMessage.classList.remove("hidden");
  emailInput.classList.add("input-error");
  passwordInput.classList.add("input-error");
  console.warn("⚠️ Login Error:", message);
}

function hideError() {
  errorMessage.classList.add("hidden");
  emailInput.classList.remove("input-error");
  passwordInput.classList.remove("input-error");
}

togglePasswordBtn.addEventListener("click", function () {
  const isPassword = passwordInput.type === "password";
  passwordInput.type = isPassword ? "text" : "password";
  this.querySelector(".material-symbols-outlined").textContent = isPassword ? "visibility_off" : "visibility";
});

emailInput.addEventListener("input", hideError);
passwordInput.addEventListener("input", hideError);

loginForm.addEventListener("submit", function (event) {
  event.preventDefault();
  console.log("🔄 Govt login attempt…");

  const enteredEmail = emailInput.value.trim();
  const enteredPassword = passwordInput.value.trim();

  if (!enteredEmail) { showError("Please enter your email address"); emailInput.focus(); return; }
  if (!enteredPassword) { showError("Please enter your password"); passwordInput.focus(); return; }

  btnLogin.classList.add("loading");

  setTimeout(function () {
    if (enteredEmail === GOVT_EMAIL && enteredPassword === GOVT_PASSWORD) {
      localStorage.setItem("govt", "true");
      console.log("✅ Govt login successful! Redirecting…");
      window.location.href = "govt.html";
    } else {
      btnLogin.classList.remove("loading");
      showError("Invalid Government Credentials");
      console.error("❌ Govt login failed — credentials do not match");

      const card = document.querySelector(".login-card");
      card.style.animation = "none";
      card.offsetHeight;
      card.style.animation = "cardShake 0.4s ease";
    }
  }, 600);
});

const shakeStyle = document.createElement("style");
shakeStyle.textContent = `@keyframes cardShake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)} 60%{transform:translateX(-5px)} 80%{transform:translateX(5px)} }`;
document.head.appendChild(shakeStyle);

console.log("🏛️ Govt Login page loaded and ready");
