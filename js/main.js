(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  var CAPTURE = /[?&]capture=1\b/.test(location.search);           // QA screenshots: final state, no motion
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (CAPTURE) root.classList.add("no-motion");
  var STATIC = CAPTURE || REDUCED;

  /* ======================= i18n ======================= */
  var STORE_KEY = "dkgp-lang";
  var dict = window.I18N || {};

  function initialLang() {
    var q = new URLSearchParams(location.search).get("lang");
    if (q === "ko" || q === "en") return q;
    try { var s = localStorage.getItem(STORE_KEY); if (s === "ko" || s === "en") return s; } catch (e) {}
    return "ko";
  }

  var mdEl = document.querySelector('meta[name="description"]');
  var BASE_META = { title: document.title, desc: mdEl ? mdEl.content : "" };   // Korean = static HTML meta

  function applyLang(lang) {
    var t = dict[lang]; if (!t) return;
    root.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n"); if (t[k] != null) el.textContent = t[k];
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var k = el.getAttribute("data-i18n-html"); if (t[k] != null) el.innerHTML = t[k];
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":"); if (p.length === 2 && t[p[1]] != null) el.setAttribute(p[0], t[p[1]]);
      });
    });
    document.title = lang === "ko" ? BASE_META.title : t["meta.title"];
    if (mdEl) mdEl.content = lang === "ko" ? BASE_META.desc : t["meta.description"];
    var ogl = document.querySelector('meta[property="og:locale"]'); if (ogl) ogl.content = lang === "ko" ? "ko_KR" : "en_US";
    document.querySelectorAll(".lang__btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); });
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) {}
    splitManifesto();
    if (typeof layoutBiz === "function") layoutBiz();
  }

  document.querySelectorAll(".lang__btn").forEach(function (b) {
    b.addEventListener("click", function () { applyLang(b.dataset.lang); });
  });

  /* ======================= Manifesto (word split) ======================= */
  var KEY = /^(art|trust|icons|예술을|신뢰를|아이콘으로)/i;
  var words = [];
  function splitManifesto() {
    var el = document.querySelector("[data-split]"); if (!el) return;
    var text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.innerHTML = text.split(/\s+/).map(function (w) {
      return '<span class="w' + (KEY.test(w) ? " red" : "") + '" aria-hidden="true">' + w + "</span>";
    }).join(" ");
    words = Array.prototype.slice.call(el.querySelectorAll(".w"));
    if (STATIC) words.forEach(function (w) { w.classList.add("on"); });
    else updateManifesto();
  }
  var manifesto = document.querySelector(".manifesto");
  function updateManifesto() {
    if (!manifesto || !words.length || STATIC) return;
    var r = manifesto.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    var p = Math.min(1, Math.max(0, (-r.top + window.innerHeight * .15) / (span * .8)));
    var n = Math.round(p * words.length);
    for (var i = 0; i < words.length; i++) words[i].classList.toggle("on", i < n);
  }

  /* ======================= Business horizontal pin ======================= */
  var biz = document.querySelector(".biz");
  var track = biz && biz.querySelector(".biz__track");
  var pinned = false, travel = 0;
  function layoutBiz() {
    if (!biz) return;
    var want = !STATIC && window.innerWidth >= 1024;
    if (want !== pinned) { pinned = want; biz.classList.toggle("is-pinned", pinned); }
    if (pinned) {
      track.style.transform = "";
      travel = Math.max(0, track.scrollWidth - window.innerWidth);
      biz.style.height = (travel + window.innerHeight) + "px";
      updateBiz();
    } else {
      biz.style.height = ""; track.style.transform = "";
    }
  }
  function updateBiz() {
    if (!pinned) return;
    var r = biz.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, -r.top / (biz.offsetHeight - window.innerHeight)));
    track.style.transform = "translate3d(" + (-p * travel).toFixed(1) + "px,0,0)";
  }

  applyLang(initialLang());

  /* ======================= Reveal ======================= */
  document.querySelectorAll(".hero__title .ln, .ceo__title .ln, .contact__title .ln").forEach(function (ln, i, all) {
    var siblings = ln.parentElement.querySelectorAll(".ln");
    ln.style.setProperty("--i", Array.prototype.indexOf.call(siblings, ln));
  });

  var revealSel = ".rv, .ln, .rv-clip";
  function revealAll() { document.querySelectorAll(revealSel).forEach(function (el) { el.classList.add("in"); }); }

  var io = null;
  function startReveal() {
    if (STATIC || !("IntersectionObserver" in window)) { revealAll(); return; }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); countUp(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    document.querySelectorAll(revealSel).forEach(function (el) {
      if (el.closest(".hero")) return;           // hero is revealed after the intro
      io.observe(el);
    });
  }

  function revealHero() {
    document.querySelectorAll(".hero .rv, .hero .ln").forEach(function (el) { el.classList.add("in"); });
  }

  /* ======================= Counters ======================= */
  function countUp(scope) {
    if (STATIC) return;
    var els = scope.matches && scope.matches("[data-count]") ? [scope] : scope.querySelectorAll ? scope.querySelectorAll("[data-count]") : [];
    Array.prototype.forEach.call(els, function (el) {
      if (el.dataset.done) return; el.dataset.done = "1";
      var to = +el.dataset.count, from = +(el.dataset.from || 0), pad = +(el.dataset.pad || 0);
      var t0 = performance.now(), dur = 1600;
      (function tick(now) {
        var k = Math.min(1, (now - t0) / dur); k = 1 - Math.pow(1 - k, 4);
        var v = Math.round(from + (to - from) * k);
        el.textContent = pad ? String(v).padStart(pad, "0") : String(v);
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }

  /* ======================= Intro ======================= */
  var intro = document.getElementById("intro");
  var seen = false;
  try { seen = sessionStorage.getItem("dkgp-intro") === "1"; } catch (e) {}

  if (STATIC || seen || !intro) {
    if (intro) intro.classList.add("is-gone");
    startReveal(); revealHero();
  } else {
    try { sessionStorage.setItem("dkgp-intro", "1"); } catch (e) {}
    startReveal();
    setTimeout(function () {
      intro.classList.add("is-done");
      setTimeout(revealHero, 250);
      setTimeout(function () { intro.classList.add("is-gone"); }, 1100);
    }, 1350);
  }
  root.classList.add("is-ready");

  /* ======================= Hero cinematic video ======================= */
  (function heroVideo() {
    var v = document.querySelector(".hero__video");
    if (!v || STATIC) return;
    var conn = navigator.connection;
    if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ""))) return;
    var mobile = window.matchMedia("(max-width: 767px)").matches;
    var src = mobile ? v.dataset.srcMobile : v.dataset.srcDesktop;
    if (!src) return;
    var start = function () {
      v.src = src; v.preload = "auto";
      v.addEventListener("playing", function () { v.classList.add("is-playing"); }, { once: true });
      // seamless loop: the still underneath is the clip's first frame, so dip to it just before the loop point
      v.addEventListener("timeupdate", function () {
        if (!v.duration) return;
        if (v.duration - v.currentTime < 0.9) v.classList.remove("is-playing");
        else if (v.currentTime > 0.15 && v.currentTime < 1.5) v.classList.add("is-playing");
      });
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    };
    // load after first paint so the still image stays the LCP element
    if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 2000 }); else setTimeout(start, 1200);
    document.addEventListener("visibilitychange", function () { if (document.hidden) v.pause(); else if (v.src) v.play().catch(function () {}); });
  })();

  /* ======================= Scroll: header theme, progress, active nav ======================= */
  var header = document.querySelector(".site-header");
  var bar = document.querySelector(".progress span");
  var themed = Array.prototype.slice.call(document.querySelectorAll("main > section[data-theme], footer[data-theme]"));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a"));
  var lastY = window.scrollY;

  function onScroll() {
    var y = window.scrollY;
    var probe = header.offsetHeight / 2;
    for (var i = 0; i < themed.length; i++) {
      var r = themed[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) { header.dataset.theme = themed[i].dataset.theme; break; }
    }
    header.classList.toggle("is-scrolled", y > 30);
    var heroH = window.innerHeight * .9;
    header.classList.toggle("is-hidden", y > heroH && y > lastY + 4 && !document.body.classList.contains("menu-open"));
    if (y < lastY - 4 || y <= heroH) header.classList.remove("is-hidden");
    lastY = y;

    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";

    var mid = window.innerHeight * .4, current = null;
    navLinks.forEach(function (a) {
      var s = document.querySelector(a.getAttribute("href"));
      if (s) { var rr = s.getBoundingClientRect(); if (rr.top <= mid && rr.bottom > mid) current = a; }
    });
    navLinks.forEach(function (a) { a.classList.toggle("is-active", a === current); });

    updateManifesto();
    updateBiz();

    // subtle hero parallax
    if (!STATIC && y < window.innerHeight) {
      var s = "scale(" + (1 + y / window.innerHeight * .08).toFixed(4) + ")";
      var still = document.querySelector(".hero__still img"), vid = document.querySelector(".hero__video");
      if (still) still.style.transform = s;
      if (vid) vid.style.transform = s;
    }
  }

  var ticking = false;
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { onScroll(); ticking = false; }); }
  }, { passive: true });
  window.addEventListener("resize", function () { layoutBiz(); onScroll(); });
  window.addEventListener("load", function () { layoutBiz(); onScroll(); });
  layoutBiz(); onScroll();

  // Capture mode: jump straight to #section once layout and fonts settle
  if (CAPTURE && location.hash.length > 1) {
    var jump = function () {
      var target = document.getElementById(location.hash.slice(1));
      if (target) { window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY); onScroll(); }
    };
    setTimeout(jump, 200); window.addEventListener("load", function () { setTimeout(jump, 100); });
    if (document.fonts) document.fonts.ready.then(jump);
  }

  /* ======================= Mobile menu ======================= */
  var toggle = document.querySelector(".menu-toggle");
  var menu = document.getElementById("mobile-menu");
  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("menu-open", open);
    if (open) { var f = menu.querySelector("a"); if (f) setTimeout(function () { f.focus(); }, 350); }
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
    });
  }
})();
