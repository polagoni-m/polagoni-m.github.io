// Hero scene: a 4-DOF arm that reaches for the cursor inside a LiDAR point-cloud room.
// Wide screens: behind the headline, following the cursor. Phones and tablets: its own panel, following touch.
// Needs WebGL and motion allowed; otherwise the 2D scan stays.
const doc = document.documentElement;
const host = document.getElementById("hero3d");
const compact = innerWidth <= 1020;
const able = compact ? (navigator.hardwareConcurrency || 4) >= 4 && (navigator.deviceMemory || 4) >= 3
  : matchMedia("(hover: hover) and (pointer: fine)").matches;
const ok = host && !doc.classList.contains("reduce") && able &&
  !(navigator.connection && navigator.connection.saveData) && (() => {
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
  })();

if (ok) {
  const kick = () => import("./vendor/three.module.min.js").then(init).catch(() => {});
  const later = () => ("requestIdleCallback" in window ? requestIdleCallback(kick, { timeout: 1500 }) : setTimeout(kick, 300));
  if (doc.getAttribute("data-intro") === "done") later(); else addEventListener("intro:done", later, { once: true });
}

function init(THREE) {
  const hero = document.querySelector(".hero");
  if (compact) { doc.classList.add("has3d"); hero.classList.add("with3d"); }
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const css = () => getComputedStyle(doc);
  const col = (v) => new THREE.Color(css().getPropertyValue(v).trim() || "#ff7a45");

  /* ---------- point-cloud room ---------- */
  const FLOOR = -1.25, pts = [], rnd = [];
  const push = (x, y, z) => { pts.push(x + (Math.random() - .5) * .02, y + (Math.random() - .5) * .02, z + (Math.random() - .5) * .02); rnd.push(Math.random()); };
  for (let i = 0; i < 9000; i++) push(-9 + Math.random() * 18, FLOOR, -9 + Math.random() * 13);
  for (let i = 0; i < 3500; i++) push(-9 + Math.random() * 18, FLOOR + Math.random() * 4.5, -9);
  for (let i = 0; i < 1800; i++) push(-9, FLOOR + Math.random() * 4.5, -9 + Math.random() * 13);
  for (let i = 0; i < 1800; i++) push(9, FLOOR + Math.random() * 4.5, -9 + Math.random() * 13);
  const boxPts = (cx, cz, w, d, h, n) => {
    for (let i = 0; i < n; i++) {
      const f = Math.random() * 5 | 0, u = Math.random(), v = Math.random();
      let x, y, z;
      if (f === 0) { x = cx - w / 2 + u * w; z = cz - d / 2 + v * d; y = FLOOR + h; }
      else if (f === 1) { x = cx - w / 2; z = cz - d / 2 + u * d; y = FLOOR + v * h; }
      else if (f === 2) { x = cx + w / 2; z = cz - d / 2 + u * d; y = FLOOR + v * h; }
      else if (f === 3) { x = cx - w / 2 + u * w; z = cz + d / 2; y = FLOOR + v * h; }
      else { x = cx - w / 2 + u * w; z = cz - d / 2; y = FLOOR + v * h; }
      push(x, y, z);
    }
  };
  boxPts(-4.5, -6.5, 3.2, 1.0, 1.0, 1400);   // workbench
  boxPts(5.6, -7.2, 1.2, 1.2, 2.6, 1200);    // shelf
  boxPts(-6.8, -2.5, 1.2, 2.2, 0.9, 900);    // cart
  boxPts(3.4, -3.6, 0.6, 0.6, 0.6, 400);     // crate
  boxPts(0.6, -5.0, 0.8, 0.8, 1.2, 600);
  for (let i = 0; i < 700; i++) {            // a cylinder (pillar)
    const a = Math.random() * Math.PI * 2; push(-1.8 + Math.cos(a) * .35, FLOOR + Math.random() * 4.5, -7 + Math.sin(a) * .35);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  pg.setAttribute("aRand", new THREE.Float32BufferAttribute(rnd, 1));
  const pmat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uOrigin: { value: new THREE.Vector3(3.6, 0, 0.4) },
      uBase: { value: col("--cyan") }, uHot: { value: col("--accent") }, uAlpha: { value: 1 }, uReach: { value: 0 } },
    vertexShader: `
      uniform float uTime, uPR, uReach; uniform vec3 uOrigin; attribute float aRand;
      varying float vHit; varying float vFade;
      void main(){
        vec2 d = position.xz - uOrigin.xz;
        float ang = atan(d.y, d.x) + 3.14159265;
        float sweep = mod(uTime * 1.1, 6.2831853);
        float diff = mod(sweep - ang + 12.5663706, 6.2831853);
        vHit = exp(-diff * 1.4);
        float dist = length(d);
        float front = exp(-pow((dist - uReach) / 0.55, 2.0)) * step(uReach, 17.5);   // first scan rolls outward and builds the room
        vHit = max(vHit * step(17.5, uReach), front);
        vFade = smoothstep(16.0, 3.0, dist) * (0.6 + 0.4 * aRand) * smoothstep(uReach + 0.2, uReach - 0.4, dist);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (3.2 + vHit * 3.2) * uPR * (6.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uBase, uHot; uniform float uAlpha; varying float vHit; varying float vFade;
      void main(){
        vec2 c = gl_PointCoord - 0.5; if (dot(c, c) > 0.25) discard;
        gl_FragColor = vec4(mix(uBase, uHot, vHit), (0.46 + 0.54 * vHit) * vFade * uAlpha);
      }`,
  });
  const cloud = new THREE.Points(pg, pmat);
  scene.add(cloud);

  /* ---------- arm ---------- */
  const metal = new THREE.MeshStandardMaterial({ color: 0x1c2027, metalness: 0.55, roughness: 0.32 });
  const joint = new THREE.MeshStandardMaterial({ color: col("--accent"), metalness: 0.2, roughness: 0.4, emissive: col("--accent"), emissiveIntensity: 0.35 });
  const edgeMat = new THREE.LineBasicMaterial({ color: col("--cyan"), transparent: true, opacity: 0.35 });
  const withEdges = (mesh) => { mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), edgeMat)); return mesh; };
  const L1 = 1.45, L2 = 1.25, SH = 0.55;
  const arm = new THREE.Group(); arm.position.set(3.6, FLOOR, 0.4); scene.add(arm);
  const base = withEdges(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.28, 40), metal)); base.position.y = 0.14; arm.add(base);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.78, 64), new THREE.MeshBasicMaterial({ color: col("--accent"), transparent: true, opacity: .6, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; arm.add(ring);
  const yawG = new THREE.Group(); yawG.position.y = 0.28; arm.add(yawG);
  const turret = withEdges(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, SH - 0.28, 32), metal)); turret.position.y = (SH - 0.28) / 2; yawG.add(turret);
  const shoulder = new THREE.Group(); shoulder.position.y = SH - 0.28; yawG.add(shoulder);
  const jointMesh = (r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 1.6, 32), joint); m.rotation.z = Math.PI / 2; return m; };
  shoulder.add(jointMesh(0.24));
  const link = (len, w) => { const m = withEdges(new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.9, len), metal)); m.position.z = len / 2; return m; };
  shoulder.add(link(L1, 0.26));
  const elbow = new THREE.Group(); elbow.position.z = L1; shoulder.add(elbow);
  elbow.add(jointMesh(0.19));
  elbow.add(link(L2, 0.2));
  const wrist = new THREE.Group(); wrist.position.z = L2; elbow.add(wrist);
  wrist.add(jointMesh(0.13));
  const hand = withEdges(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.28), metal)); hand.position.z = 0.16; wrist.add(hand);
  const fingerG = new THREE.BoxGeometry(0.05, 0.08, 0.26);
  const f1 = withEdges(new THREE.Mesh(fingerG, metal)), f2 = withEdges(new THREE.Mesh(fingerG, metal));
  f1.position.set(-0.09, 0, 0.42); f2.position.set(0.09, 0, 0.42); wrist.add(f1, f2);
  const tip = new THREE.Object3D(); tip.position.z = 0.5; wrist.add(tip);
  const tipLight = new THREE.PointLight(col("--accent"), 3, 4); tip.add(tipLight);

  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x1a1208, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(col("--cyan"), 1.4); rim.position.set(-4, 3, -6); scene.add(rim);

  /* target marker + trail */
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.11, 32), new THREE.MeshBasicMaterial({ color: col("--accent"), transparent: true, opacity: .9, side: THREE.DoubleSide, depthTest: false }));
  scene.add(marker);
  const TN = 90, tpos = new Float32Array(TN * 3), talpha = new Float32Array(TN);
  for (let i = 0; i < TN; i++) talpha[i] = 1 - i / TN;
  const tg = new THREE.BufferGeometry();
  tg.setAttribute("position", new THREE.BufferAttribute(tpos, 3));
  tg.setAttribute("aA", new THREE.BufferAttribute(talpha, 1));
  const tmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: col("--accent") } },
    vertexShader: "attribute float aA; varying float vA; void main(){ vA=aA; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: "uniform vec3 uC; varying float vA; void main(){ gl_FragColor=vec4(uC, vA*0.9); }" });
  const trail = new THREE.Line(tg, tmat); trail.frustumCulled = false; scene.add(trail);
  let trailInit = false;

  /* ---------- IK ---------- */
  const tgt = new THREE.Vector3(1.2, 0.6, 1.6), goal = tgt.clone(), local = new THREE.Vector3();
  const q = { yaw: 0, sh: 0.6, el: 1.0 };
  function solve() {
    local.copy(tgt).sub(arm.position); local.y -= SH;
    const r = Math.hypot(local.x, local.z), h = local.y;
    const d = Math.min(Math.max(Math.hypot(r, h), 0.35), L1 + L2 - 0.02);
    const c = (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2);
    const e = Math.acos(Math.min(1, Math.max(-1, c)));
    const s = Math.atan2(h, r) + Math.atan2(L2 * Math.sin(e), L1 + L2 * Math.cos(e));
    const k = 0.12;
    q.yaw += (Math.atan2(local.x, local.z) - q.yaw) * k;
    q.sh += (s - q.sh) * k; q.el += (e - q.el) * k;
    yawG.rotation.y = q.yaw;
    shoulder.rotation.x = -q.sh;
    elbow.rotation.x = q.el;
    wrist.rotation.x = (q.sh - q.el) + 0.75;
  }

  /* ---------- input ---------- */
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.4);
  let lastMove = -1e9, mouse = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => {
    const r = host.getBoundingClientRect();
    if (e.clientY > r.bottom || e.clientY < r.top) return;
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    mouse.x = ndc.x; mouse.y = ndc.y;
    lastMove = performance.now();
  }, { passive: true });
  const hit = new THREE.Vector3();
  function aim(t) {
    if (t - lastMove < 2500) {
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) goal.copy(hit);
    } else {                                  // idle: slow figure-eight over the bench
      const s = t * 0.00045;
      goal.set(3.6 + Math.sin(s) * 1.6, 0.2 + Math.sin(s * 2) * 0.55, 1.2 + Math.cos(s) * 0.5);
    }
    goal.y = Math.max(goal.y, FLOOR + 0.25);
    const rel = goal.clone().sub(arm.position), len = rel.length();
    if (len > L1 + L2 + 0.4) goal.copy(arm.position).add(rel.multiplyScalar((L1 + L2 + 0.4) / len));
    tgt.lerp(goal, 0.08);
  }

  /* ---------- sizing / scroll / theme ---------- */
  let lastW = 0, lastH = 0;
  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h || (w === lastW && h === lastH)) return;   // the phone address bar fires resize without changing the panel
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  size(); addEventListener("resize", size);
  function theme() {
    const light = doc.getAttribute("data-theme") === "light";
    pmat.uniforms.uBase.value = col("--cyan"); pmat.uniforms.uHot.value = col("--accent");
    pmat.uniforms.uAlpha.value = light ? 0.75 : 1;
    pmat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending; pmat.needsUpdate = true;
    metal.color.set(light ? 0xd8d5ce : 0x1c2027);
    joint.color = col("--accent"); joint.emissive = col("--accent");
    edgeMat.color = col("--cyan"); edgeMat.opacity = light ? 0.5 : 0.35;
    ring.material.color = col("--accent"); marker.material.color = col("--accent");
    tmat.uniforms.uC.value = col("--accent"); tipLight.color = col("--accent");
  }
  theme();
  new MutationObserver(theme).observe(doc, { attributes: true, attributeFilter: ["data-theme"] });

  let visible = true, raf = 0, t0 = performance.now();
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(hero);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop); });

  const camBase = compact ? new THREE.Vector3(2.7, 1.5, 6.6) : new THREE.Vector3(1.0, 1.8, 8.4);
  const look = compact ? new THREE.Vector3(3.6, 0.0, 0) : new THREE.Vector3(2.2, -0.3, -0.5);
  let cam = { x: 0, y: 0 };
  // measure real frame time; if the device cannot keep up, render fewer pixels, then half the points
  let prev = 0, slow = 0, seen = 0, level = 0;
  function adapt(t) {
    const dt = t - prev; prev = t;
    if (dt <= 0 || dt > 250) return;
    seen++; if (dt > 21) slow++;
    if (seen < 60) return;
    if (slow > 20 && level < 3) {
      level++;
      if (level < 3) { renderer.setPixelRatio(level === 1 ? 1 : 0.75); lastW = 0; size(); pmat.uniforms.uPR.value = renderer.getPixelRatio(); }
      else pg.setDrawRange(0, 0 | pts.length / 6);
    }
    seen = slow = 0;
  }
  const tp = new THREE.Vector3();
  function loop(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    adapt(t);
    const p = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight || 1)));
    cam.x += (mouse.x - cam.x) * 0.04; cam.y += (mouse.y - cam.y) * 0.04;
    camera.position.set(camBase.x + cam.x * 0.6, camBase.y + cam.y * 0.35 + p * 2.6, camBase.z - p * 1.6);
    camera.lookAt(look.x, look.y - p * 0.8, look.z);
    pmat.uniforms.uTime.value = (t - t0) / 1000;
    pmat.uniforms.uReach.value = Math.min(18, Math.pow(Math.max(0, t - t0) / 1000, 1.5) * 4.2);
    aim(t); solve();
    marker.position.copy(tgt); marker.lookAt(camera.position);
    arm.updateMatrixWorld(true);
    tip.getWorldPosition(tp);
    if (!trailInit) { for (let i = 0; i < TN; i++) tpos.set([tp.x, tp.y, tp.z], i * 3); trailInit = true; }
    tpos.copyWithin(3, 0, (TN - 1) * 3); tpos[0] = tp.x; tpos[1] = tp.y; tpos[2] = tp.z;
    tg.attributes.position.needsUpdate = true;
    ring.material.opacity = 0.35 + 0.25 * Math.sin(t * 0.003);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  doc.classList.add("has3d");
  if (window.__scanStop) window.__scanStop();
}
