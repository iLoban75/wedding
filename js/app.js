(function () {
  "use strict";
  var C = window.WEDDING;
  var $ = function (id) { return document.getElementById(id); };
  var pad = function (n, l) { n = String(n); while (n.length < (l || 2)) n = "0" + n; return n; };
  var guest = null;

  /* ---------- данные из config.js ---------- */
  $("nameA").textContent = C.names[0];
  $("nameB").textContent = C.names[1];
  document.querySelector(".env-card span").textContent = C.names[0] + " & " + C.names[1];
  document.title = "Свадьба: " + C.names[0] + " и " + C.names[1];
  $("venueName").textContent = C.venueName;
  $("venueAddr").textContent = C.venueAddress;
  $("mapLink").href = C.mapUrl;
  if (C.venuePhoto) {
    $("venueArt").innerHTML = '<img src="' + C.venuePhoto + '" alt="' + C.venueName + '">';
  }
  $("timeline").innerHTML = C.program.map(function (p) {
    return '<li><div class="what"><svg><use href="#' + p.icon + '"/></svg><span>' + p.title + '</span></div><time>' + p.time + '</time></li>';
  }).join("");

  /* ---------- календарь ---------- */
  (function () {
    var d = C.date.split("-").map(Number), y = d[0], m = d[1] - 1, day = d[2];
    var months = ["ЯНВАРЬ","ФЕВРАЛЬ","МАРТ","АПРЕЛЬ","МАЙ","ИЮНЬ","ИЮЛЬ","АВГУСТ","СЕНТЯБРЬ","ОКТЯБРЬ","НОЯБРЬ","ДЕКАБРЬ"];
    var gen = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
    var wdFull = ["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"];
    $("calMonth").textContent = months[m] + " " + y;
    var first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
    var h = ["ПН","ВТ","СР","ЧТ","ПТ","СБ","ВС"].map(function (w) { return '<span class="wd">' + w + '</span>'; }).join("");
    for (var i = 0; i < first; i++) h += "<span></span>";
    for (var k = 1; k <= n; k++) {
      h += k === day
        ? '<span class="mark"><svg viewBox="0 0 24 24"><use href="#heart"/></svg>' + k + "</span>"
        : "<span>" + k + "</span>";
    }
    $("calGrid").innerHTML = h;
    document.querySelector(".cal-caption").textContent = wdFull[new Date(y, m, day).getDay()] + ", " + day + " " + gen[m] + " " + y;
  })();

  /* ---------- обратный отсчёт ---------- */
  var target = new Date(C.date + "T" + C.ceremonyTime + ":00" + C.utcOffset).getTime();
  function tick() {
    var s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    $("cD").textContent = pad(Math.floor(s / 86400), 2);
    $("cH").textContent = pad(Math.floor(s % 86400 / 3600));
    $("cM").textContent = pad(Math.floor(s % 3600 / 60));
    $("cS").textContent = pad(s % 60);
  }
  tick(); setInterval(tick, 1000);

  /* ---------- персональный код гостя ---------- */
  function norm(c) { return String(c || "").trim().toLowerCase().replace(/\s+/g, ""); }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return pad(b.toString(16)); }).join(""); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }

  function loadGuest(code) {
    code = norm(code);
    if (!code || !window.crypto || !crypto.subtle) return Promise.resolve(null);
    var enc = new TextEncoder();
    return crypto.subtle.digest("SHA-256", enc.encode("id:" + code)).then(function (h) {
      var id = hex(h).slice(0, 20);
      return fetch("data/g/" + id + ".json", { cache: "no-store" }).then(function (r) {
        if (!r.ok) throw 0; return r.json();
      }).then(function (f) {
        return crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveKey"]).then(function (k) {
          return crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb64(f.s), iterations: f.i, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
        }).then(function (key) {
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(f.v) }, key, unb64(f.c));
        });
      });
    }).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }).catch(function () { return null; });
  }

  function applyGuest(g) {
    if (!g) return false;
    guest = g;
    if (g.greeting) $("greeting").textContent = g.greeting;
    if (g.name) $("fName").value = g.name;
    return true;
  }

  var qs = new URLSearchParams(location.search);
  var urlCode = qs.get("c") || (location.hash || "").replace("#", "");
  var guestReady = urlCode ? loadGuest(urlCode).then(applyGuest) : Promise.resolve(false);

  $("codeToggle").addEventListener("click", function (e) {
    e.stopPropagation();
    $("codeForm").hidden = !$("codeForm").hidden;
    if (!$("codeForm").hidden) $("codeInput").focus();
  });
  $("codeForm").addEventListener("click", function (e) { e.stopPropagation(); });
  $("codeForm").addEventListener("submit", function (e) {
    e.preventDefault(); e.stopPropagation();
    var btn = e.target.querySelector("button"); btn.textContent = "…";
    loadGuest($("codeInput").value).then(function (g) {
      if (applyGuest(g)) { btn.textContent = "✓"; openEnvelope(); }
      else { btn.textContent = "ок"; $("codeInput").value = ""; $("codeInput").placeholder = "код не найден"; }
    });
  });

  /* ---------- конверт ---------- */
  var intro = $("intro"), opened = false;
  function openEnvelope() {
    if (opened) return; opened = true;
    guestReady.then(function () {
      intro.classList.add("open");
      setTimeout(function () {
        intro.classList.add("leave");
        document.body.classList.remove("locked");
        window.scrollTo(0, 0);
        observe();
      }, 1900);
      setTimeout(function () { intro.style.display = "none"; }, 3600);
    });
  }
  intro.addEventListener("click", openEnvelope);
  intro.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openEnvelope(); } });

  /* ---------- появление блоков ---------- */
  function observe() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- анкета ---------- */
  var form = $("rsvpForm"), msg = $("formMsg");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    msg.className = "form-msg";
    var fd = new FormData(form);
    var name = (fd.get("name") || "").trim(), attend = fd.get("attend");
    if (!name) { msg.textContent = "Пожалуйста, укажите имя и фамилию."; return; }
    if (!attend) { msg.textContent = "Пожалуйста, выберите, сможете ли вы прийти."; return; }
    var data = { name: name, pair: (fd.get("pair") || "").trim(), attend: attend, drinks: fd.getAll("drink").join(", "), code: guest ? norm(urlCode || $("codeInput").value) : "" };
    var text = "Анкета гостя\nИмя: " + data.name + (data.pair ? "\nПара: " + data.pair : "") + "\nПрисутствие: " + data.attend + (data.drinks ? "\nНапитки: " + data.drinks : "");
    var R = C.rsvp || {};
    function done() { msg.className = "form-msg ok"; msg.textContent = attend === "К сожалению, нет" ? "Спасибо, что сообщили. Нам будет вас не хватать!" : "Спасибо! Ждём вас на нашем празднике!"; form.querySelector("button").disabled = true; }
    if (R.endpoint) {
      msg.textContent = "Отправляем…";
      fetch(R.endpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw 0; done(); })
        .catch(function () { msg.textContent = "Не удалось отправить. Попробуйте ещё раз чуть позже."; });
    } else if (R.whatsapp) {
      window.open("https://wa.me/" + R.whatsapp + "?text=" + encodeURIComponent(text), "_blank"); done();
    } else if (R.telegram) {
      window.open("https://t.me/share/url?url=" + encodeURIComponent(location.origin + location.pathname) + "&text=" + encodeURIComponent(text), "_blank"); done();
    } else {
      msg.textContent = "Анкета пока не подключена (демо-режим).";
      console.log(data);
    }
  });

  // если пользователь пришёл без заставки (например, для разработки)
  if (qs.get("skip") === "1") { intro.style.display = "none"; document.body.classList.remove("locked"); guestReady.then(observe); }
})();
