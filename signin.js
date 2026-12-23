// Demo sign-in for a made-up café. Nothing is sent anywhere.
// The password is only checked for length and is never stored.
// Only a first name is kept, in sessionStorage, which is cleared when the tab closes.
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var KEY = "cafe-demo-name";

  $("#themeToggle").addEventListener("click", function () {
    var t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = t;
    localStorage.setItem("cafe-theme", t);
  });

  var mode = "in";
  var tabs = document.querySelectorAll(".switch-tabs button");
  function setMode(m) {
    mode = m;
    tabs.forEach(function (t) { t.setAttribute("aria-selected", String(t.dataset.mode === m)); });
    $("#nameRow").hidden = m !== "up";
    $("#extras").hidden = m !== "in";
    $("#authTitle").textContent = m === "in" ? "Welcome back" : "Join Sunday Crumb";
    $("#authSub").textContent = m === "in" ? "Sign in to see your stamps, rewards and past orders." :
      "Create a free account. Your first drink stamp is on us.";
    $("#authSubmit").textContent = m === "in" ? "Sign in" : "Create account";
    $("#authErr").textContent = "";
  }
  tabs.forEach(function (t) { t.addEventListener("click", function () { setMode(t.dataset.mode); }); });

  $("#showPw").addEventListener("click", function () {
    var pw = $("#password"), show = pw.type === "password";
    pw.type = show ? "text" : "password";
    this.textContent = show ? "Hide" : "Show";
    this.setAttribute("aria-pressed", String(show));
    this.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });

  $("#forgot").addEventListener("click", function () {
    toast("Demo: in a real site, a reset link would be emailed to you.");
  });

  function fail(input, msg) {
    input.classList.add("bad"); input.focus();
    $("#authErr").textContent = msg;
  }

  $("#authForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("#email"), pw = $("#password"), first = $("#firstName");
    [email, pw, first].forEach(function (i) { i.classList.remove("bad"); });
    if (mode === "up" && !first.value.trim()) return fail(first, "Please add your first name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) return fail(email, "That email doesn't look quite right.");
    if (pw.value.length < 8) return fail(pw, "Passwords need at least 8 characters.");

    // Demo only: use the first name, or the part of the email before the @.
    var name = mode === "up" ? first.value.trim() : email.value.trim().split("@")[0].split(/[._+-]/)[0];
    name = name.charAt(0).toUpperCase() + name.slice(1, 20);
    pw.value = ""; email.value = ""; first.value = "";
    sessionStorage.setItem(KEY, name);
    showAccount(name, mode === "up");
  });

  function showAccount(name, isNew) {
    $("#signedOut").hidden = true;
    $("#signedIn").hidden = false;
    $("#hello").textContent = (isNew ? "Welcome, " : "Hi, ") + name + "!";
    if (isNew) toast("Account created (demo). Here's your free first stamp!");
  }

  $("#signOut").addEventListener("click", function () {
    sessionStorage.removeItem(KEY);
    $("#signedIn").hidden = true;
    $("#signedOut").hidden = false;
    setMode("in");
    toast("Signed out.");
  });

  var toastTimer;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }

  var saved = sessionStorage.getItem(KEY);
  if (saved) showAccount(saved, false);
  if (location.hash === "#join") setMode("up");
})();
