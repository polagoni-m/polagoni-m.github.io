/* Command palette (Ctrl/Cmd+K or "/"), keyboard shortcuts and an optional UI sound. Shared by every layout. */
(function () {
  "use strict";
  var doc = document.documentElement;
  function $(s, r) { return (r || document).querySelector(s); }
  var data = {};
  try { data = JSON.parse($("#detail-data").textContent); } catch (e) {}

  /* ---------- sound (off by default) ---------- */
  var soundOn = false, ac = null;
  try { soundOn = localStorage.getItem("sound") === "on"; } catch (e) {}
  function blip(f, d, v) {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + d);
      g.gain.setValueAtTime(v || 0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }
  window.__blip = blip;
  function setSound(on) {
    soundOn = on;
    try { localStorage.setItem("sound", on ? "on" : "off"); } catch (e) {}
    if (sBtn) { sBtn.setAttribute("aria-pressed", on ? "true" : "false"); sBtn.title = on ? "Sound on (S)" : "Sound off (S)"; }
    if (on) blip(660, 0.12, 0.06);
    toast(on ? "Sound on" : "Sound off");
  }
  var lastHover = null;
  document.addEventListener("pointerover", function (e) {
    var t = e.target.closest("a, button, .card");
    if (t && t !== lastHover) { lastHover = t; blip(1200, 0.035, 0.015); }
  });
  document.addEventListener("click", function (e) { if (e.target.closest("a, button, .card")) blip(520, 0.07, 0.04); });

  /* ---------- nav controls ---------- */
  var navWrap = $(".nav .wrap") || $("header");
  var sBtn = null, kBtn = null;
  if (navWrap) {
    kBtn = document.createElement("button");
    kBtn.type = "button"; kBtn.className = "kbar-btn"; kBtn.setAttribute("aria-label", "Open command palette");
    kBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>Search</span><kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl") + " K</kbd>";
    sBtn = document.createElement("button");
    sBtn.type = "button"; sBtn.className = "icon-btn sound-btn"; sBtn.setAttribute("aria-label", "UI sound");
    sBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path class="w" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
    var anchor = navWrap.querySelector(".theme-btn");
    navWrap.insertBefore(kBtn, anchor || null);
    navWrap.insertBefore(sBtn, anchor || null);
    sBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    sBtn.addEventListener("click", function () { setSound(!soundOn); });
    kBtn.addEventListener("click", function () { openPalette(); });
  }

  /* ---------- toast ---------- */
  var toastEl = document.createElement("div");
  toastEl.className = "kb-toast"; toastEl.setAttribute("role", "status"); toastEl.setAttribute("aria-live", "polite");
  document.body.appendChild(toastEl);
  var toastT = 0;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 1600);
  }

  /* ---------- actions ---------- */
  function go(id) {
    var t = document.getElementById(id);
    if (!t) return;
    if (window.__lenis) window.__lenis.scrollTo(t, { offset: -66 }); else t.scrollIntoView({ behavior: doc.classList.contains("reduce") ? "auto" : "smooth" });
  }
  function theme() { var b = $(".theme-btn"); if (b) b.click(); }
  function openProject(repo) { location.hash = "#p/" + repo; }
  var EMAIL = "polagoni.m@northeastern.edu";
  var items = [];
  [["demos", "Demos"], ["projects", "Projects"], ["work", "Areas"], ["coursework", "Coursework"], ["experience", "Experience"], ["skills", "Skills"], ["contact", "Contact"]].forEach(function (s) {
    if (document.getElementById(s[0])) items.push({ g: "Go to", t: s[1], k: "section", run: function () { go(s[0]); } });
  });
  Object.keys(data).forEach(function (r) {
    var p = data[r];
    items.push({ g: "Projects", t: p.title, sub: (p.env || "") + " · " + (p.tags || []).slice(0, 4).join(", "), k: "project " + r + " " + (p.tags || []).join(" "), run: function () { openProject(r); } });
  });
  items.push(
    { g: "Actions", t: "Switch light / dark theme", k: "theme dark light", hint: "T", run: theme },
    { g: "Actions", t: "Turn UI sound on / off", k: "sound audio", hint: "S", run: function () { setSound(!soundOn); } },
    { g: "Actions", t: "Download résumé (PDF)", k: "resume cv pdf", run: function () { window.open("resume.pdf", "_blank", "noopener"); } },
    { g: "Actions", t: "Copy email address", k: "email copy contact", run: function () {
      if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(function () { toast("Email copied"); }, function () { toast(EMAIL); }); else toast(EMAIL);
    } },
    { g: "Actions", t: "Send an email", k: "mail contact", run: function () { location.href = "mailto:" + EMAIL; } },
    { g: "Links", t: "GitHub · polagoni-m", k: "github code repos", run: function () { window.open("https://github.com/polagoni-m", "_blank", "noopener"); } },
    { g: "Links", t: "LinkedIn · in/mayank-goud", k: "linkedin", run: function () { window.open("https://linkedin.com/in/mayank-goud", "_blank", "noopener"); } },
    { g: "Help", t: "Keyboard shortcuts", k: "help keys shortcuts", hint: "?", run: function () { setTimeout(showHelp, 10); } }
  );

  /* ---------- palette ---------- */
  var pal = document.createElement("div");
  pal.className = "kbar"; pal.hidden = true;
  pal.setAttribute("role", "dialog"); pal.setAttribute("aria-modal", "true"); pal.setAttribute("aria-label", "Command palette");
  pal.innerHTML = '<div class="kbar-box"><div class="kbar-in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
    '<input type="text" role="combobox" aria-expanded="true" aria-controls="kbar-list" aria-autocomplete="list" placeholder="Search projects, sections, actions…" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div>' +
    '<ul id="kbar-list" role="listbox"></ul><div class="kbar-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>?</kbd> shortcuts</span></div></div>';
  document.body.appendChild(pal);
  var input = $("input", pal), list = $("ul", pal), sel = 0, shown = [], prevFocus = null;
  function score(it, q) {
    if (!q) return 1;
    var hay = (it.t + " " + (it.k || "") + " " + (it.sub || "")).toLowerCase(), s = 0;
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    for (var i = 0; i < words.length; i++) {
      var ix = hay.indexOf(words[i]);
      if (ix < 0) return 0;
      s += ix === 0 ? 3 : (it.t.toLowerCase().indexOf(words[i]) >= 0 ? 2 : 1);
    }
    return s;
  }
  function render() {
    var q = input.value.trim();
    shown = items.map(function (it) { return { it: it, s: score(it, q) }; }).filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return q ? b.s - a.s : 0; }).slice(0, 40).map(function (x) { return x.it; });
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    var g = null, html = "";
    shown.forEach(function (it, i) {
      if (it.g !== g) { g = it.g; html += '<li class="kbar-g" role="presentation">' + g + "</li>"; }
      html += '<li role="option" id="kb-' + i + '" data-i="' + i + '" aria-selected="' + (i === sel) + '"><span class="t">' + esc(it.t) + "</span>" +
        (it.sub ? '<span class="s">' + esc(it.sub) + "</span>" : "") + (it.hint ? "<kbd>" + it.hint + "</kbd>" : "") + "</li>";
    });
    list.innerHTML = html || '<li class="kbar-empty">No matches</li>';
    input.setAttribute("aria-activedescendant", shown.length ? "kb-" + sel : "");
    var a = list.querySelector('[aria-selected="true"]'); if (a) a.scrollIntoView({ block: "nearest" });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function openPalette() {
    if (!pal.hidden) return;
    var dl = $("#detail"); if (dl && dl.open) { var c = $(".d-close", dl); if (c) c.click(); }
    prevFocus = document.activeElement;
    pal.hidden = false; input.value = ""; sel = 0; render();
    doc.classList.add("kbar-open");
    if (window.__lenis) window.__lenis.stop();
    requestAnimationFrame(function () { pal.classList.add("on"); input.focus(); });
    blip(880, 0.06, 0.03);
  }
  function closePalette() {
    if (pal.hidden) return;
    pal.classList.remove("on"); pal.hidden = true;
    doc.classList.remove("kbar-open");
    if (window.__lenis && !doc.classList.contains("dlg-open")) window.__lenis.start();
    if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true });
  }
  function run(i) { var it = shown[i]; if (!it) return; closePalette(); setTimeout(it.run, 30); }
  input.addEventListener("input", function () { sel = 0; render(); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); render(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); render(); }
    else if (e.key === "Enter") { e.preventDefault(); run(sel); }
    else if (e.key === "Escape") { e.preventDefault(); closePalette(); }
    else if (e.key === "Tab") { e.preventDefault(); }
  });
  list.addEventListener("click", function (e) { var li = e.target.closest("[data-i]"); if (li) run(+li.getAttribute("data-i")); });
  list.addEventListener("mousemove", function (e) {
    var li = e.target.closest("[data-i]"); if (li && +li.getAttribute("data-i") !== sel) { sel = +li.getAttribute("data-i"); render(); }
  });
  pal.addEventListener("click", function (e) { if (e.target === pal) closePalette(); });

  /* ---------- shortcuts help ---------- */
  var help = document.createElement("div");
  help.className = "kbar kb-help"; help.hidden = true;
  help.setAttribute("role", "dialog"); help.setAttribute("aria-modal", "true"); help.setAttribute("aria-label", "Keyboard shortcuts");
  var rows = [["Ctrl / ⌘ K  or  /", "Command palette"], ["G then D", "Go to demos"], ["G then P", "Go to projects"], ["G then E", "Go to experience"],
    ["G then C", "Go to contact"], ["J / K", "Next / previous project in the open detail view"], ["T", "Switch theme"], ["S", "UI sound on / off"], ["Esc", "Close"], ["?", "This list"]];
  help.innerHTML = '<div class="kbar-box"><div class="kb-head"><b>Keyboard shortcuts</b><button type="button" class="icon-btn" aria-label="Close">&times;</button></div><dl>' +
    rows.map(function (r) { return "<div><dt>" + r[0].split("  ").map(function (k) { return "<kbd>" + k + "</kbd>"; }).join(" ") + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + "</dl></div>";
  document.body.appendChild(help);
  function showHelp() { prevFocus = document.activeElement; help.hidden = false; requestAnimationFrame(function () { help.classList.add("on"); $("button", help).focus(); }); }
  function hideHelp() { help.classList.remove("on"); help.hidden = true; if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); }
  $("button", help).addEventListener("click", hideHelp);
  help.addEventListener("click", function (e) { if (e.target === help) hideHelp(); });

  /* ---------- global keys ---------- */
  var gPending = 0;
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    var typing = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.hidden ? openPalette() : closePalette(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!help.hidden) { if (e.key === "Escape" || e.key === "?") { e.preventDefault(); hideHelp(); } return; }
    if (!pal.hidden) return;
    var dlg = $("#detail");
    if (dlg && dlg.open) {
      if (e.key === "j" || e.key === "k") {
        var keys = Object.keys(data), m = location.hash.match(/^#p\/(.+)$/);
        var i = m ? keys.indexOf(m[1]) : -1;
        if (i >= 0) { e.preventDefault(); location.hash = "#p/" + keys[(i + (e.key === "j" ? 1 : -1) + keys.length) % keys.length]; }
      }
      return;
    }
    var k = e.key.toLowerCase();
    if (gPending && Date.now() - gPending < 1200) {
      gPending = 0;
      var map = { d: "demos", p: "projects", e: "experience", c: "contact", s: "skills", a: "work", h: "top" };
      if (map[k]) { e.preventDefault(); map[k] === "top" ? (window.__lenis ? window.__lenis.scrollTo(0) : scrollTo(0, 0)) : go(map[k]); }
      return;
    }
    if (k === "/") { e.preventDefault(); openPalette(); }
    else if (k === "?") { e.preventDefault(); showHelp(); }
    else if (k === "g") { gPending = Date.now(); }
    else if (k === "t") { theme(); toast("Theme: " + doc.getAttribute("data-theme")); }
    else if (k === "s") { setSound(!soundOn); }
  });
  // hashchange while the dialog is open: site.js re-renders the dialog for the new project
})();
