// Sunday Crumb sample site. Everything here runs in the visitor's browser:
// nothing is sent anywhere, and only the light/dark choice is remembered.
(function () {
  "use strict";
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------- light / dark ---------- */
  $("#themeToggle").addEventListener("click", function () {
    var t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = t;
    localStorage.setItem("cafe-theme", t);
  });

  /* ---------- opening hours: live "open now" ---------- */
  // [open hour, close hour] for Sunday (0) to Saturday (6)
  var HOURS = [[8, 16], [7, 18], [7, 18], [7, 18], [7, 20], [7, 18], [8, 16]];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function fmt(h, m) {
    m = m || 0;
    var ap = h >= 12 ? "PM" : "AM", hh = h % 12 || 12;
    return hh + (m ? ":" + String(m).padStart(2, "0") : "") + " " + ap;
  }
  function nextOpen(now) {
    for (var i = 1; i <= 7; i++) {
      var d = (now.getDay() + i) % 7;
      return { day: i === 1 ? "tomorrow" : DAYS[d], offset: i, hour: HOURS[d][0] };
    }
  }
  function updateStatus() {
    var now = new Date(), h = HOURS[now.getDay()];
    var mins = now.getHours() * 60 + now.getMinutes();
    var el = $("#openStatus"), text = el.lastElementChild;
    var open = mins >= h[0] * 60 && mins < h[1] * 60;
    el.classList.toggle("closed", !open);
    if (open) {
      var left = h[1] * 60 - mins;
      text.textContent = left <= 60 ? "Open now · closing soon, at " + fmt(h[1]) : "Open now · until " + fmt(h[1]);
    } else if (mins < h[0] * 60) {
      text.textContent = "Closed · opens today at " + fmt(h[0]);
    } else {
      var n = nextOpen(now);
      text.textContent = "Closed · opens " + n.day + " at " + fmt(n.hour);
    }
    var today = $('#hoursList li[data-day="' + now.getDay() + '"]');
    $$("#hoursList li").forEach(function (li) { li.classList.remove("today"); });
    if (today) today.classList.add("today");
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  var BAKES = ["Cinnamon rolls", "Almond croissants", "Cardamom buns", "Lemon poppy seed loaf", "Pain au chocolat", "Blueberry scones", "Morning buns"];
  $("#todaysBake").textContent = BAKES[new Date().getDay()];

  /* ---------- menu tabs + diet filters ---------- */
  var tabs = $$(".tabs [role=tab]"), panels = $$(".dishes"), filters = {};
  function showTab(name) {
    tabs.forEach(function (t) { t.setAttribute("aria-selected", String(t.dataset.tab === name)); t.tabIndex = t.dataset.tab === name ? 0 : -1; });
    panels.forEach(function (p) { p.classList.toggle("active", p.dataset.panel === name); });
    applyFilters();
  }
  function applyFilters() {
    var want = Object.keys(filters).filter(function (k) { return filters[k]; });
    var active = $(".dishes.active"), shown = 0;
    $$(".dish").forEach(function (d) {
      var tags = (d.dataset.tags || "").split(" ");
      var ok = want.every(function (w) { return tags.indexOf(w) !== -1; });
      d.hidden = !ok;
      if (ok && d.parentNode === active) shown++;
    });
    $("#menuEmpty").hidden = shown > 0;
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { showTab(t.dataset.tab); });
    t.addEventListener("keydown", function (e) {
      var dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!dir) return;
      var n = tabs[(i + dir + tabs.length) % tabs.length];
      n.focus(); showTab(n.dataset.tab);
    });
  });
  $$(".chip").forEach(function (c) {
    c.addEventListener("click", function () {
      filters[c.dataset.filter] = !filters[c.dataset.filter];
      c.setAttribute("aria-pressed", String(filters[c.dataset.filter]));
      applyFilters();
    });
  });
  // small diet labels on each dish
  $$(".dish").forEach(function (d) {
    var tags = (d.dataset.tags || "").split(" ").filter(Boolean);
    if (!tags.length) return;
    var span = document.createElement("span");
    span.className = "diet";
    span.textContent = tags.map(function (t) { return t === "v" ? "V" : "GF"; }).join(" · ");
    span.title = tags.map(function (t) { return t === "v" ? "Vegan" : "Gluten-free"; }).join(", ");
    $("h3", d).appendChild(span);
  });
  showTab("coffee");

  /* ---------- order ahead (demo) ---------- */
  var cart = {}; // name -> { price, qty }
  var drawer = $("#drawer"), scrim = $("#scrim");
  var money = function (n) { return "$" + n.toFixed(2); };

  function priceOf(name) {
    var d = $$(".dish").filter(function (x) { return $("h3", x).firstChild.textContent.trim() === name; })[0];
    return d ? parseFloat($(".price", d).textContent.replace("$", "")) : 0;
  }
  function add(name, price) {
    cart[name] = cart[name] || { price: price, qty: 0 };
    cart[name].qty++;
    render();
    toast(name + " added");
    var c = $("#cartCount"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
  }
  $$(".dish .add").forEach(function (b) {
    b.addEventListener("click", function () {
      var d = b.closest(".dish");
      add($("h3", d).firstChild.textContent.trim(), parseFloat($(".price", d).textContent.replace("$", "")));
    });
  });
  $$("[data-add]").forEach(function (b) {
    b.addEventListener("click", function () { add(b.dataset.add, priceOf(b.dataset.add)); });
  });

  function render() {
    var names = Object.keys(cart), count = 0, total = 0, ul = $("#cartLines");
    ul.textContent = "";
    names.forEach(function (n) {
      var it = cart[n]; count += it.qty; total += it.qty * it.price;
      var li = document.createElement("li");
      var info = document.createElement("div");
      var h = document.createElement("b"); h.textContent = n;
      var p = document.createElement("span"); p.textContent = money(it.price * it.qty);
      info.append(h, p);
      var q = document.createElement("div"); q.className = "qty";
      var minus = document.createElement("button"); minus.type = "button"; minus.textContent = "−"; minus.setAttribute("aria-label", "One less " + n);
      var num = document.createElement("span"); num.textContent = it.qty;
      var plus = document.createElement("button"); plus.type = "button"; plus.textContent = "+"; plus.setAttribute("aria-label", "One more " + n);
      minus.onclick = function () { it.qty--; if (!it.qty) delete cart[n]; render(); };
      plus.onclick = function () { it.qty++; render(); };
      q.append(minus, num, plus);
      li.append(info, q); ul.append(li);
    });
    var c = $("#cartCount"); c.textContent = count; c.hidden = !count;
    $("#cartTotal").textContent = money(total);
    $("#cartEmpty").hidden = !!count;
    $("#checkout").hidden = !count;
  }

  function pickupTimes() {
    var sel = $("#pickup"), now = new Date(), opts = [];
    sel.textContent = "";
    for (var dayOff = 0; dayOff < 7 && opts.length < 1; dayOff++) {
      var d = new Date(now); d.setDate(now.getDate() + dayOff);
      var h = HOURS[d.getDay()];
      var start = h[0] * 60, end = h[1] * 60 - 15;
      if (dayOff === 0) start = Math.max(start, Math.ceil((now.getHours() * 60 + now.getMinutes() + 15) / 15) * 15);
      var label = dayOff === 0 ? "Today" : dayOff === 1 ? "Tomorrow" : DAYS[d.getDay()];
      for (var m = start; m <= end; m += 15) opts.push(label + ", " + fmt(Math.floor(m / 60), m % 60));
    }
    var nowMins = now.getHours() * 60 + now.getMinutes(), th = HOURS[now.getDay()];
    var openNow = nowMins >= th[0] * 60 && nowMins < th[1] * 60 - 15;
    if (openNow) {
      var asap = document.createElement("option"); asap.textContent = "As soon as possible (about 10 min)"; sel.append(asap);
    }
    opts.slice(0, 24).forEach(function (o) { var e = document.createElement("option"); e.textContent = o; sel.append(e); });
  }

  var lastFocus = null;
  function openCart() {
    lastFocus = document.activeElement;
    pickupTimes();
    $("#confirm").hidden = true;
    render();
    scrim.hidden = false;
    drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("lock");
    setTimeout(function () { $("#cartClose").focus(); }, 50);
  }
  function closeCart() {
    drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true");
    scrim.hidden = true;
    document.body.classList.remove("lock");
    if (lastFocus) lastFocus.focus();
  }
  $("#cartOpen").addEventListener("click", openCart);
  $("#cartClose").addEventListener("click", closeCart);
  scrim.addEventListener("click", closeCart);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer.classList.contains("open")) closeCart(); });

  $("#checkout").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#orderName");
    if (!name.value.trim()) { name.classList.add("bad"); name.focus(); return; }
    name.classList.remove("bad");
    var items = Object.keys(cart).map(function (n) { return cart[n].qty + " × " + n; }).join(", ");
    var num = Math.floor(100 + Math.random() * 900);
    var box = $("#confirm");
    box.textContent = "";
    var h = document.createElement("h3"); h.textContent = "Thanks, " + name.value.trim() + "!";
    var p1 = document.createElement("p"); p1.textContent = "Order #" + num + ": " + items + ".";
    var p2 = document.createElement("p"); p2.textContent = "Pickup: " + $("#pickup").value + ". Total " + $("#cartTotal").textContent + ", paid at the counter.";
    var p3 = document.createElement("p"); p3.className = "fine"; p3.textContent = "This is a demo, so no real order was placed.";
    box.append(h, p1, p2, p3);
    cart = {}; render();
    $("#checkout").hidden = true; $("#cartEmpty").hidden = true;
    box.hidden = false; name.value = "";
  });

  var toastTimer;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  /* ---------- stamp card demo ---------- */
  var stamps = $("#stamps"), stamped = 3;
  function drawStamps() {
    stamps.textContent = "";
    for (var i = 0; i < 10; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "stamp" + (i < stamped ? " on" : "") + (i === 9 ? " free" : "");
      b.textContent = i === 9 ? "Free" : "";
      b.setAttribute("aria-label", i === 9 ? "Free drink" : "Stamp " + (i + 1) + (i < stamped ? ", stamped" : ""));
      b.onclick = function () {
        if (stamped >= 10) stamped = 0; else stamped++;
        drawStamps();
        $("#stampNote").textContent = stamped >= 10 ? "Your next drink is free! Tap again to start a new card." :
          (10 - stamped) + " more until a free drink.";
      };
      stamps.append(b);
    }
  }
  drawStamps();

  /* ---------- newsletter (demo) ---------- */
  $("#newsForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("#newsEmail"), msg = $("#newsMsg");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
      input.classList.add("bad"); msg.textContent = "That email doesn't look quite right.";
      return;
    }
    input.classList.remove("bad"); input.value = "";
    msg.textContent = "You're on the list! (Demo only: nothing was sent or saved.)";
  });


  /* ---------- quick jump bar + phone menu ---------- */
  var jumpBar = $("#jump"), hero = $(".hero");
  var sectionIds = ["menu", "special", "story", "gallery", "events", "rewards", "visit", "faq"];
  function markActive(id) {
    $$('.jump-links a, .nav-links a, .sheet-links a').forEach(function (a) {
      var on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    var act = $('.jump-links a.active');
    if (act) {
      var box = $(".jump-links");
      box.scrollTo({ left: act.offsetLeft - box.clientWidth / 2 + act.clientWidth / 2, behavior: "smooth" });
    }
  }
  function onScroll() {
    jumpBar.classList.toggle("show", window.scrollY > hero.offsetTop + hero.offsetHeight - 200);
    var line = window.innerHeight * 0.35, current = "";
    sectionIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top < line) current = id;
    });
    markActive(current);
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { onScroll(); ticking = false; }); }
  }, { passive: true });
  onScroll();

  var sheet = $("#sheet"), menuBtn = $("#menuOpen");
  function openSheet() { sheet.hidden = false; requestAnimationFrame(function () { sheet.classList.add("open"); }); menuBtn.setAttribute("aria-expanded", "true"); document.body.classList.add("lock"); $("#menuClose").focus(); }
  function closeSheet() { sheet.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); document.body.classList.remove("lock"); setTimeout(function () { sheet.hidden = true; }, 300); }
  menuBtn.addEventListener("click", openSheet);
  $("#menuClose").addEventListener("click", function () { closeSheet(); menuBtn.focus(); });
  $$(".sheet-links a").forEach(function (a) { a.addEventListener("click", closeSheet); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) { closeSheet(); menuBtn.focus(); } });

  // keyboard shortcuts: press 1-8 to jump to a section (not while typing)
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= sectionIds.length) document.getElementById(sectionIds[n - 1]).scrollIntoView({ behavior: "smooth" });
  });

  /* ---------- signed-in greeting (demo, this tab only) ---------- */
  var who = sessionStorage.getItem("cafe-demo-name");
  if (who) {
    var acc = $("#accountLink");
    acc.classList.add("signed");
    acc.textContent = who.charAt(0).toUpperCase();
    acc.setAttribute("aria-label", "Signed in as " + who + " (demo). Open your account");
    acc.title = "Signed in as " + who;
  }

  /* ---------- fade in on scroll ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 80 + "ms"; io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }
})();
