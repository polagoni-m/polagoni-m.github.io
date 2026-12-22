(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (/[?&]static\b/.test(location.search)) { reduce = true; doc.classList.add("static"); }

  /* theme */
  var themeBtn = document.querySelector(".theme-btn");
  function setTheme(t) {
    doc.setAttribute("data-theme", t);
    try { localStorage.setItem("theme", t); } catch (e) {}
    if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", t === "dark" ? "#0a0c0f" : "#f5f4f0");
  }
  setTheme(doc.getAttribute("data-theme") || "dark");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    setTheme(doc.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  /* nav */
  var nav = document.querySelector(".nav");
  var menuBtn = document.querySelector(".menu-btn");
  var menu = document.getElementById("menu");
  function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { menu.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
    });
  }

  /* active section + reveal */
  if ("IntersectionObserver" in window) {
    var links = {};
    document.querySelectorAll("#menu a[href^='#']").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && links[e.target.id]) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove("active"); });
          links[e.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) { so.observe(s); });

    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { ro.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* project filters */
  var cards = Array.prototype.slice.call(document.querySelectorAll("#project-grid .card"));
  var buttons = Array.prototype.slice.call(document.querySelectorAll(".filters button"));
  var moreBtn = document.getElementById("show-all");
  var status = document.getElementById("filter-status");
  var expanded = false, current = "all";
  function apply() {
    var shown = 0;
    cards.forEach(function (c) {
      var areas = c.getAttribute("data-areas").split(" ");
      var match = current === "all" ? true : current.split(" ").some(function (a) { return areas.indexOf(a) !== -1; });
      var visible = match && (current !== "all" || expanded || c.hasAttribute("data-featured"));
      c.hidden = !visible;
      if (visible) shown++;
    });
    if (moreBtn) moreBtn.parentNode.hidden = current !== "all" || expanded;
    if (status) status.textContent = shown + " project" + (shown === 1 ? "" : "s") + " shown";
  }
  function select(area) {
    current = area;
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filter") === area ? "true" : "false"); });
    apply();
  }
  buttons.forEach(function (b) { b.addEventListener("click", function () { select(b.getAttribute("data-filter")); }); });
  if (moreBtn) moreBtn.addEventListener("click", function () { expanded = true; apply(); });
  document.querySelectorAll("[data-goto-filter]").forEach(function (el) {
    el.addEventListener("click", function () {
      select(el.getAttribute("data-goto-filter"));
      document.getElementById("projects").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    });
  });
  apply();

  /* hero: rotating LiDAR scan of a procedurally drawn room */
  var cv = document.getElementById("scan");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var W, H, dpr, robot, walls = [], pts = [], angle = 0, raf = null, visible = true;

  function seg(x1, y1, x2, y2) { walls.push([x1, y1, x2, y2]); }
  function box(x, y, w, h) { seg(x, y, x + w, y); seg(x + w, y, x + w, y + h); seg(x + w, y + h, x, y + h); seg(x, y + h, x, y); }
  function build() {
    walls = [];
    var m = 30;
    box(m, m, W - 2 * m, H - 2 * m);
    var u = Math.min(W, H);
    box(W * 0.62, H * 0.16, u * 0.12, u * 0.08);
    box(W * 0.80, H * 0.58, u * 0.10, u * 0.14);
    box(W * 0.52, H * 0.70, u * 0.16, u * 0.06);
    box(W * 0.10, H * 0.22, u * 0.08, u * 0.08);
    box(W * 0.30, H * 0.80, u * 0.07, u * 0.07);
    seg(W * 0.45, m, W * 0.45, H * 0.34);
    seg(W * 0.90, H * 0.30, W - m, H * 0.30);
    for (var i = 0; i < 9; i++) { // pillars
      var cx = W * (0.15 + 0.09 * i), cy = H * (i % 2 ? 0.55 : 0.48), r = 5;
      if (cx > W * 0.55 && cx < W * 0.95) continue;
      box(cx - r, cy - r, 2 * r, 2 * r);
    }
    robot = { x: W * 0.72, y: H * 0.46, t: 0 };
  }
  function cast(ox, oy, a) {
    var dx = Math.cos(a), dy = Math.sin(a), best = Infinity;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i], ex = w[2] - w[0], ey = w[3] - w[1];
      var den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      var t = ((w[0] - ox) * ey - (w[1] - oy) * ex) / den;
      var s = ((w[0] - ox) * dy - (w[1] - oy) * dx) / den;
      if (t > 0 && s >= 0 && s <= 1 && t < best) best = t;
    }
    return best;
  }
  function colors() {
    var cs = getComputedStyle(doc);
    return { a: cs.getPropertyValue("--accent").trim(), c: cs.getPropertyValue("--cyan").trim(), f: cs.getPropertyValue("--faint").trim() };
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build(); pts = [];
    if (reduce) staticFrame();
  }
  function addHits(from, to, step) {
    for (var a = from; a < to; a += step) {
      var d = cast(robot.x, robot.y, a);
      if (d < 1e6) pts.push({ x: robot.x + Math.cos(a) * d + (Math.random() - .5) * 1.4, y: robot.y + Math.sin(a) * d + (Math.random() - .5) * 1.4, life: 1 });
    }
  }
  function drawRobot(col) {
    ctx.save(); ctx.translate(robot.x, robot.y);
    ctx.strokeStyle = col.a; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(robot.h || 0) * 14, Math.sin(robot.h || 0) * 14); ctx.stroke();
    ctx.restore();
  }
  function staticFrame() {
    ctx.clearRect(0, 0, W, H);
    var col = colors();
    addHits(0, Math.PI * 2, 0.006);
    ctx.fillStyle = col.c;
    pts.forEach(function (p) { ctx.globalAlpha = .55; ctx.fillRect(p.x, p.y, 1.6, 1.6); });
    ctx.globalAlpha = 1; drawRobot(col);
  }
  function frame() {
    raf = null;
    if (!visible) return;
    var col = colors();
    // slow wander so the scan reveals new geometry
    robot.t += 0.0025;
    robot.x = W * (0.60 + 0.06 * Math.sin(robot.t * 1.3));
    robot.y = H * (0.46 + 0.10 * Math.sin(robot.t * 0.9));
    robot.h = Math.atan2(0.10 * 0.9 * Math.cos(robot.t * 0.9) * H, 0.08 * 1.3 * Math.cos(robot.t * 1.3) * W);
    var step = 0.0055, sweep = 0.07;
    addHits(angle, angle + sweep, step);
    ctx.clearRect(0, 0, W, H);
    // sweep wedge
    var r = Math.max(W, H);
    var grad = ctx.createRadialGradient(robot.x, robot.y, 0, robot.x, robot.y, r * 0.5);
    grad.addColorStop(0, col.a + "33"); grad.addColorStop(1, col.a + "00");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(robot.x, robot.y); ctx.arc(robot.x, robot.y, r, angle - 0.45, angle + sweep); ctx.closePath(); ctx.fill();
    // points
    ctx.fillStyle = col.c;
    for (var i = pts.length - 1; i >= 0; i--) {
      var p = pts[i]; p.life -= 0.0024;
      if (p.life <= 0) { pts.splice(i, 1); continue; }
      ctx.globalAlpha = p.life * 0.9; ctx.fillRect(p.x, p.y, 2, 2);
    }
    ctx.globalAlpha = 1;
    drawRobot(col);
    angle = (angle + sweep) % (Math.PI * 2);
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!reduce && !raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }
  window.addEventListener("resize", function () { resize(); });
  document.addEventListener("visibilitychange", start);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; start(); }).observe(cv);
  }
  resize();
  if (reduce) staticFrame(); else start();
  new MutationObserver(function () { if (reduce) { pts = []; staticFrame(); } }).observe(doc, { attributes: true, attributeFilter: ["data-theme"] });
})();
