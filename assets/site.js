(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = doc.classList.contains("reduce");
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var hasIO = "IntersectionObserver" in window;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- role links (?focus=...): lead with the matching work, keep everything on the page ---------- */
  function nextOf(el, sel) { do el = el.nextElementSibling; while (el && !el.matches(sel)); return el; }
  function leadWith(box, sel, repos) {
    var first = $(sel, box);
    repos.forEach(function (r) {
      var el = $(sel + '[data-repo="' + r + '"]', box);
      if (!el) return;
      if (el === first) first = nextOf(first, sel); else box.insertBefore(el, first);
    });
  }
  if (window.__focus) {
    var swap = window.__focus.swap, extra = $("#swap-slides");
    if (swap && extra) {
      var fresh = $('.slide[data-repo="' + swap[0] + '"]', extra.content), old = $('.slide[data-repo="' + swap[1] + '"]');
      if (fresh && old) {
        old.parentNode.replaceChild(document.importNode(fresh, true), old);
        $("#p-" + swap[0]).removeAttribute("data-featured");
        $("#p-" + swap[1]).setAttribute("data-featured", "");
      }
    }
    leadWith($(".reel-track"), ".slide[data-repo]", window.__focus.reel);
    leadWith($("#project-grid"), ".card", window.__focus.cards);
    $$(".slide[data-repo] .slide-n").forEach(function (n, i) { n.textContent = ("0" + (i + 1)).slice(-2); });
    var focusLine = $(".panel .kv dd");
    if (focusLine) focusLine.innerHTML = window.__focus.panel;
  }

  /* ---------- intro ---------- */
  // first visit: while the intro counter runs, draw one of each kind of block invisibly behind it,
  // so the graphics card has its shaders ready before the first scroll
  var warm = null;
  function warmUp() {
    if (reduce || saveData) return;
    warm = document.createElement("div"); warm.className = "warm"; warm.setAttribute("aria-hidden", "true"); warm.inert = true;
    [".marquee", ".stats", ".reel-head", ".slide", ".area", ".card", ".head", ".timeline", ".skill", "details.course", ".channel", ".contact h2", ".reel-bar", "footer"].forEach(function (q) {
      var el = $(q); if (!el) return;
      var c = el.cloneNode(true);
      [c].concat($$("*", c)).forEach(function (n) { n.removeAttribute("id"); n.removeAttribute("hidden"); if (n.classList.contains("reveal")) n.classList.add("in"); });
      $$("video", c).forEach(function (v) { var i = new Image(); i.src = v.getAttribute("data-poster") || ""; v.parentNode.replaceChild(i, v); });
      warm.appendChild(c);
    });
    document.body.appendChild(warm);
  }
  function introDone() {
    if (warm) { document.body.removeChild(warm); warm = null; }
    doc.classList.remove("booting");
    doc.setAttribute("data-intro", "done");
    window.dispatchEvent(new Event("intro:done"));
  }
  var intro = $("#intro");
  if (doc.classList.contains("booting") && intro) {
    try { sessionStorage.setItem("booted", "1"); } catch (e) {}
    var n = $("#intro-n"), bar = $(".intro-bar"), t0 = performance.now(), dur = 900;
    requestAnimationFrame(warmUp);
    (function tick(now) {
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      n.textContent = Math.round(e * 100);
      bar.style.setProperty("--p", e);
      if (p < 1) return requestAnimationFrame(tick);
      intro.classList.add("out");
      setTimeout(introDone, 250);
      setTimeout(function () { intro.remove(); }, 1000);
    })(t0);
  } else {
    if (intro) intro.remove();
    doc.setAttribute("data-intro", "done");
  }

  /* ---------- theme ---------- */
  var themeBtn = $(".theme-btn");
  function setTheme(t) {
    doc.setAttribute("data-theme", t);
    try { localStorage.setItem("theme", t); } catch (e) {}
    if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    var m = $('meta[name="theme-color"]');
    if (m) m.setAttribute("content", t === "dark" ? "#08090b" : "#f4f3ef");
  }
  setTheme(doc.getAttribute("data-theme") || "dark");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    setTheme(doc.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  /* ---------- nav ---------- */
  var nav = $(".nav"), menuBtn = $(".menu-btn"), menu = $("#menu"), lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("scrolled", y > 8);
    nav.classList.toggle("tuck", y > 600 && y > lastY + 4 && !menu.classList.contains("open"));
    if (y < lastY - 4 || y < 600) nav.classList.remove("tuck");
    lastY = y;
  }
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

  /* ---------- active section + reveal ---------- */
  var links = {};
  $$("#menu a[href^='#']").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
  function setActive(id) {
    Object.keys(links).forEach(function (k) { links[k].classList.toggle("active", k === id); });
    window.dispatchEvent(new CustomEvent("nav:active", { detail: links[id] || null }));
  }
  if (hasIO) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) setActive(links[e.target.id] ? e.target.id : null); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (s) { so.observe(s); });
  }
  // cards, tiles, skills etc. get a staggered reveal unless motion.js takes over
  $$(".card, .area, .skill, details.course, .channel, .stat").forEach(function (el) { el.classList.add("reveal"); });
  if (hasIO && !reduce) {
    doc.classList.add("ready");
    var ro = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = (k++ * 70) + "ms";
        e.target.classList.add("in");
        ro.unobserve(e.target);
        setTimeout(function () { e.target.style.transitionDelay = ""; }, 1200);
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    $$(".reveal").forEach(function (el) { ro.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- lazy autoplay videos ---------- */
  function loadVideo(v) {
    if (v.dataset.loaded) return;
    v.dataset.loaded = "1";
    $$("source[data-src]", v).forEach(function (s) { s.src = s.getAttribute("data-src"); });
    v.load();
  }
  var autoplay = !reduce && !saveData;
  function setPoster(v) { var p = v.getAttribute("data-poster"); if (p && !v.poster) v.poster = p; }
  if (hasIO) {
    var po = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { setPoster(e.target); po.unobserve(e.target); } });
    }, { rootMargin: "800px 800px 800px 800px" });
    $$("video[data-poster]").forEach(function (v) { po.observe(v); });
  } else $$("video[data-poster]").forEach(setPoster);
  if (hasIO) {
    // fetch a clip well before it is needed, so nothing has to start up while it scrolls into view
    if (autoplay) {
      var lo = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          lo.unobserve(e.target); setPoster(e.target);
          var v = e.target, go = function () { loadVideo(v); };
          if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 700 }); else go();
        });
      }, { rootMargin: "700px 900px 700px 900px" });
      $$("video.lazyvid").forEach(function (v) { lo.observe(v); });
    }
    var vo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.intersectionRatio >= .2) {
          setPoster(v);
          if (!autoplay) return;
          loadVideo(v);
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else if (!v.paused) v.pause();
      });
    }, { threshold: [0, .2] });
    $$("video.lazyvid").forEach(function (v) { vo.observe(v); });
  }

  /* ---------- project filters (with FLIP) ---------- */
  var cards = $$("#project-grid .card");
  var buttons = $$("#work [data-filter]");
  var clearBtn = $("#filter-clear"), filterLabel = $("#filter-label");
  function labelOf(f) { var b = buttons.filter(function (x) { return x.getAttribute("data-filter") === f; })[0]; return b ? b.getAttribute("data-label") : "area"; }
  var moreBtn = $("#show-all");
  var status = $("#filter-status");
  var expanded = false, current = "all";
  function apply(animate) {
    var before = new Map();
    if (animate && !reduce) cards.forEach(function (c) { if (!c.hidden) before.set(c, c.getBoundingClientRect()); });
    var shown = 0;
    cards.forEach(function (c) {
      var areas = c.getAttribute("data-areas").split(" ");
      var match = current === "all" ? true : current.split(" ").some(function (a) { return areas.indexOf(a) !== -1; });
      var visible = match && (current !== "all" || expanded || c.hasAttribute("data-featured"));
      c.hidden = !visible;
      if (visible) { shown++; c.classList.add("in"); }
    });
    // rhythm of the grid: one wide card, a pair, a row of three, and again
    var vis = cards.filter(function (c) { return !c.hidden; }), at = 0, row = 0, wideN = 0;
    while (at < vis.length) {
      var size = Math.min([1, 2, 3][row++ % 3], vis.length - at);
      for (var j = 0; j < size; j++, at++) {
        vis[at].classList.remove("w1", "w2", "w3", "flip"); vis[at].classList.add("w" + size);
        if (size === 1 && wideN++ % 2) vis[at].classList.add("flip");
      }
    }
    if (moreBtn) moreBtn.parentNode.hidden = current !== "all" || expanded;
    if (status) status.textContent = current === "all" ? "Showing featured builds" : "Showing " + labelOf(current) + " projects";
    if (filterLabel) filterLabel.textContent = current === "all" ? (expanded ? "All projects" : "Featured builds") : labelOf(current);
    if (clearBtn) clearBtn.hidden = current === "all";
    if (animate && !reduce && cards[0] && cards[0].animate) {
      var i = 0;
      cards.forEach(function (c) {
        if (c.hidden) return;
        var b = before.get(c), a = c.getBoundingClientRect();
        if (b) {
          var dx = b.left - a.left, dy = b.top - a.top;
          if (dx || dy) c.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(.22,1,.36,1)" });
        } else {
          c.animate([{ opacity: 0, transform: "translateY(30px) scale(.96)" }, { opacity: 1, transform: "none" }],
            { duration: 600, delay: Math.min(i++, 10) * 45, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
        }
      });
    }
    window.dispatchEvent(new Event("layout:change"));
  }
  function select(area) {
    current = area;
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filter") === area ? "true" : "false"); });
    apply(true);
  }
  function toGrid() {
    // measure after the new layout settles, then bring the projects heading into view
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      var head = $("#projects .head") || $("#project-grid");
      var top = head.getBoundingClientRect().top;
      if (top > 60 && top < window.innerHeight * 0.4) return;
      if (window.__lenis) window.__lenis.scrollTo(head, { offset: -90 });
      else window.scrollTo({ top: window.scrollY + top - 90, behavior: reduce ? "auto" : "smooth" });
    }); });
  }
  buttons.forEach(function (b) { b.addEventListener("click", function () {
    var f = b.getAttribute("data-filter");
    select(current === f ? "all" : f);
    toGrid();
  }); });
  if (clearBtn) clearBtn.addEventListener("click", function () { select("all"); });
  if (moreBtn) moreBtn.addEventListener("click", function () { expanded = true; apply(true); });
  apply(false);

  /* ---------- areas: a matching demo plays inside the tile on hover ---------- */
  if (!reduce && !saveData && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var used = {};
    buttons.forEach(function (b) {
      var f = b.getAttribute("data-filter").split(" ");
      var hits = cards.filter(function (c) { return $("video", c) && c.getAttribute("data-areas").split(" ").some(function (a) { return f.indexOf(a) !== -1; }); });
      var pick = hits.filter(function (c) { return !used[c.id]; })[0] || hits[0], v = null;
      if (!pick) return;
      used[pick.id] = 1;
      b.addEventListener("pointerenter", function () {
        if (!v) {
          v = $("video", pick).cloneNode(true); v.className = "peek"; v.muted = true;
          v.removeAttribute("aria-label"); v.setAttribute("aria-hidden", "true"); v.removeAttribute("data-loaded");
          b.insertBefore(v, b.firstChild); setPoster(v);
        }
        loadVideo(v); var p = v.play(); if (p && p.catch) p.catch(function () {});
      });
      b.addEventListener("pointerleave", function () { if (v) v.pause(); });
    });
  }

  /* ---------- detail dialog ---------- */
  var dlg = $("#detail"), data = {};
  try { data = JSON.parse($("#detail-data").textContent); } catch (e) {}
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function clipHTML(c, big) {
    var src = (c.webm ? '<source src="' + esc(c.webm) + '" type="video/webm">' : "") + '<source src="' + esc(c.mp4) + '" type="video/mp4">';
    return '<figure class="d-clip"><video ' + (reduce ? "" : "autoplay ") + 'muted loop playsinline controls preload="' + (big ? "auto" : "metadata") + '"' +
      (c.poster ? ' poster="' + esc(c.poster) + '"' : "") + ">" + src + "</video>" +
      (c.caption ? "<figcaption>" + esc(c.caption) + "</figcaption>" : "") + "</figure>";
  }
  var lastFocus = null;
  // the clicked video grows into the detail page (View Transitions; other browsers keep the plain fade)
  function openFrom(repo, box) {
    var v = box && $("video", box), shot = "", at = 0;
    if (!document.startViewTransition || reduce || !v || dlg.open) return openDetail(repo);
    if (v.readyState >= 2) try {
      var k = document.createElement("canvas"); k.width = 960; k.height = Math.round(960 * v.videoHeight / v.videoWidth);
      k.getContext("2d").drawImage(v, 0, 0, k.width, k.height); shot = k.toDataURL("image/jpeg", .85); at = v.currentTime;
    } catch (e) {}
    box.style.viewTransitionName = "demo";
    doc.classList.add("vt");
    var t = document.startViewTransition(function () {
      box.style.viewTransitionName = "";
      openDetail(repo);
      var big = $(".d-media video", dlg);
      if (!big) return;
      big.style.viewTransitionName = "demo";
      if (shot) { big.poster = shot; big.addEventListener("loadedmetadata", function () { if (at < big.duration) big.currentTime = at; }, { once: true }); }
    });
    t.finished.finally(function () { doc.classList.remove("vt"); var b = $(".d-media video", dlg); if (b) b.style.viewTransitionName = ""; });
  }
  function boxOf(el) { var c = el.closest(".card, .slide"); return c && $(".thumb, .slide-media", c); }
  function openDetail(repo, push) {
    var p = data[repo];
    if (!p || !dlg) return;
    if (!dlg.open) lastFocus = document.activeElement;
    var media = "";
    if (p.clips.length) {
      media += clipHTML(p.clips[0], true);
      if (p.clips.length > 1) media += '<div class="d-clips-row">' + p.clips.slice(1).map(function (c) { return clipHTML(c, false); }).join("") + "</div>";
    }
    if (p.figure) media += '<figure class="d-clip' + (p.contain ? " fig" : "") + '"><img src="' + esc(p.figure) + '" alt="' + esc(p.alt) + '">' + "</figure>";
    $(".d-media", dlg).innerHTML = media;
    $(".d-media", dlg).hidden = !media;
    $(".d-meta", dlg).innerHTML = '<span class="chip kind">' + esc(p.kind) + "</span>" + (p.env ? '<span class="chip">' + esc(p.env) + "</span>" : "") + (p.note ? '<span class="chip note">' + esc(p.note) + "</span>" : "");
    $("#d-title").textContent = p.title;
    var team = $(".d-team", dlg); team.textContent = p.team; team.hidden = !p.team;
    $(".d-summary", dlg).textContent = p.summary;
    $(".d-metrics", dlg).innerHTML = p.metrics.map(function (m) { return "<div><b>" + esc(m[1]) + "</b><span>" + esc(m[0]) + "</span></div>"; }).join("");
    $(".d-tags", dlg).innerHTML = p.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    $(".d-links", dlg).innerHTML = '<a class="btn primary" href="' + esc(p.repo) + '" target="_blank" rel="noopener">View code on GitHub</a>' +
      (p.report ? '<a class="btn" href="' + esc(p.report) + '" target="_blank" rel="noopener">Read the report</a>' : "");
    dlg.classList.remove("closing");
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
    doc.classList.add("dlg-open");
    if (window.__lenis) window.__lenis.stop();
    dlg.scrollTop = 0;
    $(".d-close", dlg).focus();
    if (push !== false) try { history.replaceState(null, "", "#p/" + repo); } catch (e) {}
  }
  function closeDetail() {
    if (!dlg || !dlg.open) return;
    dlg.classList.add("closing");
    setTimeout(function () {
      $$("video", dlg).forEach(function (v) { v.pause(); v.removeAttribute("src"); });
      $(".d-media", dlg).innerHTML = "";
      if (dlg.close) dlg.close(); else dlg.removeAttribute("open");
      dlg.classList.remove("closing");
    }, reduce ? 0 : 280);
    doc.classList.remove("dlg-open");
    if (window.__lenis) window.__lenis.start();
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  if (dlg) {
    $(".d-close", dlg).addEventListener("click", closeDetail);
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); closeDetail(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) closeDetail(); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".open-detail");
    if (b) { e.preventDefault(); openFrom(b.getAttribute("data-repo"), boxOf(b)); return; }
    var c = e.target.closest(".card");
    if (c && !e.target.closest("a,button")) openFrom(c.getAttribute("data-repo"), boxOf(c));
  });
  function fromHash() {
    var m = location.hash.match(/^#p\/([\w.-]+)$/);
    if (m && data[m[1]]) openDetail(m[1], false);
  }
  window.addEventListener("hashchange", fromHash);
  fromHash();

  /* ---------- hero: 2D LiDAR scan (fallback when WebGL hero is off) ---------- */
  var cv = $("#scan");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var W, H, dpr, robot, walls = [], pts = [], angle = 0, raf = null, visible = true, stopped = false;
  window.__scanStop = function () { stopped = true; if (raf) cancelAnimationFrame(raf); raf = null; };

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
    for (var i = 0; i < 9; i++) {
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
    return { a: cs.getPropertyValue("--accent").trim(), c: cs.getPropertyValue("--cyan").trim() };
  }
  function resize() {
    if (stopped) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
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
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    var col = colors();
    pts = []; addHits(0, Math.PI * 2, 0.006);
    ctx.fillStyle = col.c;
    pts.forEach(function (p) { ctx.globalAlpha = .55; ctx.fillRect(p.x, p.y, 1.6, 1.6); });
    ctx.globalAlpha = 1; drawRobot(col);
  }
  function frame() {
    raf = null;
    if (!visible || stopped) return;
    var col = colors();
    robot.t += 0.0025;
    robot.x = W * (0.60 + 0.06 * Math.sin(robot.t * 1.3));
    robot.y = H * (0.46 + 0.10 * Math.sin(robot.t * 0.9));
    robot.h = Math.atan2(0.10 * 0.9 * Math.cos(robot.t * 0.9) * H, 0.08 * 1.3 * Math.cos(robot.t * 1.3) * W);
    var step = 0.0055, sweep = 0.07;
    addHits(angle, angle + sweep, step);
    ctx.clearRect(0, 0, W, H);
    var r = Math.max(W, H);
    var grad = ctx.createRadialGradient(robot.x, robot.y, 0, robot.x, robot.y, r * 0.5);
    grad.addColorStop(0, col.a + "33"); grad.addColorStop(1, col.a + "00");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(robot.x, robot.y); ctx.arc(robot.x, robot.y, r, angle - 0.45, angle + sweep); ctx.closePath(); ctx.fill();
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
  function start() { if (!reduce && !raf && visible && !stopped && !document.hidden) raf = requestAnimationFrame(frame); }
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", start);
  if (hasIO) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; start(); }).observe(cv);
  resize();
  if (reduce) staticFrame(); else start();
  new MutationObserver(function () { if (reduce && !stopped) staticFrame(); }).observe(doc, { attributes: true, attributeFilter: ["data-theme"] });
})();
