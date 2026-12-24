(function () {
  "use strict";
  var doc = document.documentElement;
  if (doc.classList.contains("reduce")) return;
  var gsap = window.gsap, ST = window.ScrollTrigger, Lenis = window.Lenis;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var wide = function () { return window.innerWidth > 1020; };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function onView(els, fn, margin) {
    if (!("IntersectionObserver" in window)) { els.forEach(fn); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } });
    }, { rootMargin: margin || "0px 0px -10% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }
  if (gsap && ST) gsap.registerPlugin(ST);

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (Lenis && fine) {
    lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
    window.__lenis = lenis;
    if (gsap && ST) {
      lenis.on("scroll", ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    }
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (id.length < 2 || id.indexOf("#p/") === 0) return;
      var t = document.getElementById(id.slice(1));
      if (!t) return;
      e.preventDefault();
      lenis.scrollTo(id === "#top" ? 0 : t, { offset: t.classList.contains("pinned") ? 0 : -66 });
      try { history.replaceState(null, "", id); } catch (err) {}
    });
  }

  /* ---------- scroll progress ---------- */
  var prog = $(".progress i"), pageH = 0;
  function progress() {
    if (prog) prog.style.transform = "scaleX(" + (pageH > 0 ? Math.min(1, scrollY / pageH) : 0).toFixed(4) + ")";
  }
  function measure() { pageH = document.documentElement.scrollHeight - innerHeight; progress(); }
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(document.body);
  addEventListener("resize", measure, { passive: true });
  addEventListener("scroll", progress, { passive: true }); measure();

  /* ---------- cursor ---------- */
  if (fine) {
    doc.classList.add("has-cursor");
    var cur = $(".cursor"), label = $(".cursor-label"), mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
    var curRaf = 0;
    addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; if (!curRaf) curRaf = requestAnimationFrame(loop); }, { passive: true });
    function loop() {
      cx += (mx - cx) * 0.2; cy += (my - cy) * 0.2;
      cur.style.transform = "translate(" + cx + "px," + cy + "px)";
      cur.style.setProperty("--dx", (mx - cx) + "px"); cur.style.setProperty("--dy", (my - cy) + "px");
      curRaf = Math.abs(mx - cx) + Math.abs(my - cy) > .2 ? requestAnimationFrame(loop) : 0;
    }
    loop();
    document.addEventListener("pointerover", function (e) {
      var t = e.target;
      var card = t.closest(".card, .slide-media");
      var hit = t.closest("a, button, summary, .area");
      cur.classList.toggle("label", !!card && !hit);
      cur.classList.toggle("hover", !!hit);
      label.textContent = card && !hit ? (card.querySelector("video") ? "Watch" : "Open") : "";
    });
    document.addEventListener("pointerleave", function () { cur.style.opacity = 0; });
    document.addEventListener("pointerenter", function () { cur.style.opacity = 1; });
    $$(".slide-media").forEach(function (m) {
      m.style.cursor = "pointer";
      m.addEventListener("click", function () { var b = m.parentNode.querySelector(".open-detail"); if (b) b.click(); });
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (fine) $$(".magnetic").forEach(function (el) {
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left - r.width / 2) * 0.28, y = (e.clientY - r.top - r.height / 2) * 0.38;
      el.style.transition = "transform .15s linear";
      el.style.transform = "translate(" + x + "px," + y + "px)";
    });
    el.addEventListener("pointerleave", function () {
      el.style.transition = "transform .7s cubic-bezier(.22,1,.36,1)";
      el.style.transform = "";
    });
  });

  /* ---------- card tilt + glow, tile glow ---------- */
  if (fine) {
    $$(".card").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.classList.add("tilting");
        c.style.setProperty("--mx", px * 100 + "%"); c.style.setProperty("--my", py * 100 + "%");
        c.style.setProperty("--ry", (px - .5) * 6 + "deg"); c.style.setProperty("--rx", (.5 - py) * 5 + "deg");
      });
      c.addEventListener("pointerleave", function () {
        c.classList.remove("tilting");
        c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg");
      });
    });
    $$(".area").forEach(function (a) {
      a.addEventListener("pointermove", function (e) {
        var r = a.getBoundingClientRect();
        a.style.setProperty("--mx", (e.clientX - r.left) + "px"); a.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- nav pill ---------- */
  var pill = $(".nav .pill"), menu = $("#menu");
  addEventListener("nav:active", function (e) {
    if (!pill) return;
    var a = e.detail;
    if (!a) { pill.style.setProperty("--o", 0); return; }
    var mr = menu.getBoundingClientRect(), r = a.getBoundingClientRect();
    pill.style.setProperty("--x", (r.left - mr.left) + "px");
    pill.style.setProperty("--w", r.width + "px");
    pill.style.setProperty("--o", 1);
  });

  /* ---------- count-up ---------- */
  onView($$("[data-count]"), function (el) {
    var n = +el.getAttribute("data-count"), t0 = performance.now(), d = 1600;
    (function tick(now) {
      var p = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(n * e);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  });

  /* ---------- scramble eyebrows ---------- */
  var glyphs = "!<>-_\\/[]{}=+*^?#01";
  onView($$(".scramble"), function (el) {
    var final = el.textContent, len = final.length, frame = 0, total = 26;
    (function tick() {
      var out = "";
      for (var i = 0; i < len; i++) {
        var reveal = (frame / total) * len * 1.4 - i * 0.4;
        out += reveal >= 1 || final[i] === " " ? final[i] : glyphs[(Math.random() * glyphs.length) | 0];
      }
      el.textContent = out;
      if (++frame <= total) requestAnimationFrame(tick); else el.textContent = final;
    })();
  });

  /* ---------- hero split-text entrance ---------- */
  var h1 = $(".hero h1.split");
  function splitChars(node) {
    $$(".line", node).forEach(function (line) {
      Array.prototype.slice.call(line.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (word) {
            if (!word) return;
            if (/^\s+$/.test(word)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "word";
            word.split("").forEach(function (ch) { var s = document.createElement("span"); s.className = "ch"; s.textContent = ch; w.appendChild(s); });
            frag.appendChild(w);
          });
          line.replaceChild(frag, n);
        } else if (n.nodeType === 1) n.classList.add("ch");
      });
    });
  }
  if (h1) {
    splitChars(h1);
    // the lede is the LCP element: it slides in but is never hidden
    var chars = $$(".ch", h1), lede = $$(".hero .lede"), rest = $$(".hero .status, .hero .cta > *, .hero .panel, .scroll-cue");
    if (gsap) {
      gsap.set(chars, { yPercent: 110, rotate: 6 });
      gsap.set(rest, { opacity: 0, y: 24 });
      gsap.set(lede, { y: 24 });
    }
    var go = function () {
      if (!gsap) return;
      gsap.to(chars, { yPercent: 0, rotate: 0, duration: 1.1, ease: "expo.out", stagger: 0.028 });
      gsap.to(lede, { y: 0, duration: 1, ease: "expo.out", delay: 0.3 });
      gsap.to(rest, { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.07, delay: 0.35 });
    };
    if (doc.getAttribute("data-intro") === "done") go(); else addEventListener("intro:done", go, { once: true });
  }

  if (!gsap || !ST) return;

  /* ---------- hero scroll-out ---------- */
  gsap.to(".hero-in", { yPercent: -18, opacity: 0.15, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  /* ---------- section heads ---------- */
  $$(".head h2, .reel-head h2").forEach(function (h) {
    gsap.from(h, { y: 60, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 88%" } });
  });

  /* ---------- pinned horizontal demo reel ---------- */
  var reel = $(".reel"), track = $(".reel-track"), bar = $(".reel-bar i");
  var mm = gsap.matchMedia();
  mm.add("(min-width: 1021px)", function () {
    reel.classList.add("pinned");
    var dist = function () { return Math.max(0, track.scrollWidth - innerWidth); };
    var fit = function () { reel.style.height = (innerHeight + dist()) + "px"; };
    fit(); ST.addEventListener("refreshInit", fit);
    // Lenis already smooths the scroll, so the track follows it exactly: no second easing, no pin jump
    var tw = gsap.to(track, {
      x: function () { return -dist(); }, ease: "none", force3D: true,
      scrollTrigger: {
        trigger: reel, start: "top top", end: function () { return "+=" + dist(); },
        scrub: true, invalidateOnRefresh: true,
        onUpdate: function (s) { bar.style.transform = "scaleX(" + s.progress.toFixed(4) + ")"; }
      }
    });
    // keyboard: bring a focused slide into view by scrolling to its point in the pinned range
    var onFocus = function (e) {
      var slide = e.target.closest(".slide"), st = tw.scrollTrigger;
      if (!slide || !st) return;
      var d = dist() || 1, x = Math.min(d, Math.max(0, slide.offsetLeft - (innerWidth - slide.offsetWidth) / 2));
      var y = st.start + (st.end - st.start) * (x / d);
      if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
      ST.update();
    };
    track.addEventListener("focusin", onFocus);
    return function () { track.removeEventListener("focusin", onFocus); ST.removeEventListener("refreshInit", fit); reel.style.height = ""; bar.style.transform = ""; reel.classList.remove("pinned"); gsap.set(track, { clearProps: "transform" }); };
  });
  mm.add("(max-width: 1020px)", function () {
    var f = function () { var m = track.scrollWidth - track.clientWidth; bar.style.setProperty("--p", m > 0 ? track.scrollLeft / m : 0); };
    track.addEventListener("scroll", f, { passive: true }); f();
    return function () { track.removeEventListener("scroll", f); };
  });

  /* ---------- timeline line ---------- */
  var tl = $(".tl-line i");
  if (tl) {
    tl.style.setProperty("--p", 0);
    ST.create({ trigger: ".timeline", start: "top 75%", end: "bottom 60%", scrub: true,
      onUpdate: function (s) { tl.style.setProperty("--p", s.progress); } });
  }

  /* ---------- marquee speed follows scroll velocity ---------- */
  var mq = $(".marquee-track");
  if (mq && mq.getAnimations) {
    var anim = mq.getAnimations()[0];
    ST.create({ trigger: ".marquee", start: "top bottom", end: "bottom top",
      onUpdate: function (s) { if (anim) anim.playbackRate = 1 + Math.min(4, Math.abs(s.getVelocity()) / 400); } });
  }

  /* ---------- contact headline ---------- */
  gsap.from(".contact h2.big", { scale: .92, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: "#contact", start: "top 75%" } });

  addEventListener("layout:change", function () { ST.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
})();
