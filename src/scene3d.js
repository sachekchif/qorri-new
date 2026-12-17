import * as THREE from 'three';
'use strict';
/* Real 3D for the three looks (Three.js r128). One persistent canvas, one scene per skin.
   Orbit: flag coins circling a centred card. Stage: chrome ribbon + tumbling coins, a coin that rides the ribbon with progress.
   Desk: dark coins with glowing orange rims and drifting sparks. */
const Scene3D = (() => {
  const noop = { setMode() {}, setSkin() {}, setProgress() {}, pulse() {}, burst() {}, ok: false };
  const T = THREE, cv = document.getElementById('gl');
  if (!T || !cv) { document.documentElement.classList.add('no-gl'); return noop; }
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { document.documentElement.classList.add('no-gl'); return noop; }
  R.setClearColor(0x000000, 0); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .95;
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const cam = new T.PerspectiveCamera(35, 1, .1, 100); cam.position.set(0, 0, 12);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let orbMode = 0, orbV = 0; let scene = null, skin = '', S3 = null, energy = 0, prog = 0, shown = 0, px = 0, py = 0, tx = 0, ty = 0, last = performance.now(), halfW = 6, halfH = 3.8;
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---- coin faces drawn on canvas ---- */
  const PAL = {
    flag: { n: { a: '#14a866', b: '#066a3c', sym: '#ffffff', ring: '#f5d98a' }, c: { a: '#ec4a3b', b: '#a3180f', sym: '#ffe07a', ring: '#f5d98a' } },
    silver: { n: { a: '#f1f3f6', b: '#9aa1ac', sym: '#555b65', ring: '#ffffff' }, c: { a: '#f1f3f6', b: '#9aa1ac', sym: '#555b65', ring: '#ffffff' } },
    dark: { n: { a: '#14161d', b: '#08090d', sym: '#7fa8ff', ring: '#1d4ff0' }, c: { a: '#14161d', b: '#08090d', sym: '#7fa8ff', ring: '#1d4ff0' } },
  };
  function face(sym, variant, emissive, rot = 0) {
    const p = PAL[variant][sym === '₦' ? 'n' : 'c'], c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    if (emissive) { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); }
    else { const gr = g.createRadialGradient(190, 160, 20, 256, 256, 320); gr.addColorStop(0, p.a); gr.addColorStop(1, p.b); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); }
    g.strokeStyle = p.ring; g.lineWidth = 14; g.beginPath(); g.arc(256, 256, 232, 0, 7); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.arc(256, 256, 208, 0, 7); g.stroke();
    g.font = '700 290px "Inter Variable", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = p.sym; g.fillText(sym, 256, 276);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.center.set(.5, .5); t.rotation = rot; return t;
  }
  const FACE_ROT = Math.PI / 2;
  const GEO = { body: new T.CylinderGeometry(1, 1, .17, 72, 1, false), rim: new T.TorusGeometry(1.0, .06, 20, 96) };
  function coin(sym, variant) {
    const other = sym === '₦' ? '¥' : '₦', glow = variant === 'dark';
    const side = new T.MeshStandardMaterial({ color: variant === 'flag' ? 0xe8c15a : variant === 'silver' ? 0xdfe3ea : 0x2b2b30, metalness: 1, roughness: variant === 'silver' ? .18 : .28, emissive: glow ? 0x2255ff : 0x000000, emissiveIntensity: glow ? .55 : 0 });
    const cap = (s, rot) => new T.MeshStandardMaterial({ map: face(s, variant, false, rot), emissiveMap: glow ? face(s, variant, true, rot) : null, emissive: glow ? 0xffffff : 0x000000, emissiveIntensity: glow ? 1.25 : 0, metalness: variant === 'flag' ? .22 : .7, roughness: variant === 'silver' ? .3 : .42 });
    const body = new T.Mesh(GEO.body, [side, cap(sym, FACE_ROT), cap(other, -FACE_ROT)]); body.rotation.x = Math.PI / 2;
    const r1 = new T.Mesh(GEO.rim, side), r2 = new T.Mesh(GEO.rim, side); r1.position.z = .085; r2.position.z = -.085;
    const g = new T.Group(); g.add(body, r1, r2); g.userData.mats = [side]; return g;
  }

  /* ---- procedural studio environments for reflections ---- */
  function env(kind) {
    const s = new T.Scene(), c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    const stops = { orbit: [[0, '#fff9ee'], [.5, '#efe3cf'], [1, '#cdb994']], stage: [[0, '#ffffff'], [.28, '#c9d6f5'], [.45, '#0b1230'], [.6, '#4a63b8'], [.82, '#8fb0ff'], [1, '#e6eeff']], desk: [[0, '#14171f'], [.55, '#08090c'], [1, '#08153a']] }[kind];
    stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    s.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.MeshBasicMaterial({ map: tex, side: T.BackSide })));
    const panel = (w, h, pos, col, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); };
    if (kind === 'orbit') { panel(16, 6, [0, 16, 8], '#fff8ec', 5); panel(6, 12, [-18, 2, 8], '#ffffff', 3.2); panel(6, 12, [18, 0, 8], '#ffe6bf', 3.2); }
    if (kind === 'stage') { panel(4, 26, [-15, 0, 9], '#ffffff', 8); panel(3, 26, [11, 0, 12], '#ffd3cc', 6); panel(34, 3, [0, 15, -3], '#ffffff', 4); panel(3, 26, [2, 0, 15], '#000000', 1); panel(4, 26, [-6, 0, 15], '#000000', 1); panel(3, 26, [14, 0, -4], '#000000', 1); panel(26, 2.5, [0, -6, 14], '#000000', 1); panel(24, 2, [0, -13, 8], '#ffffff', 3); }
    if (kind === 'desk') { panel(20, 2, [0, 11, 10], '#2f62f4', 9); panel(2, 20, [-17, 0, 8], '#2a62ff', 7); panel(10, 4, [14, -9, 10], '#ffffff', 2.2); }
    const pm = new T.PMREMGenerator(R), rt = pm.fromScene(s, .03); pm.dispose(); tex.dispose(); return rt.texture;
  }

  /* ---- scene builders ---- */
  function lights(sc, k) { sc.add(new T.AmbientLight(0xffffff, .3)); const d = new T.DirectionalLight(0xffffff, k); d.position.set(3, 5, 7); sc.add(d); }
  /* Orbit: flat-shaded neon helix ribbon over a banded base, with currency notes sliding up the spiral. No coins. */
  const TOON = (() => { const t = new T.DataTexture(new Uint8Array([85, 160, 255]), 3, 1, T.LuminanceFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (color, side = T.FrontSide) => new T.MeshToonMaterial({ color, gradientMap: TOON, side });
  function helixGeo(R, h, pitch, turns, phase, segs, yOff = 0) {
    const g = new T.BufferGeometry(), pos = [], idx = [];
    for (let i = 0; i <= segs; i++) { const t = phase + i / segs * turns * Math.PI * 2, y = i / segs * turns * pitch + yOff; pos.push(R * Math.cos(t), y, R * Math.sin(t), R * Math.cos(t), y + h, R * Math.sin(t)); }
    for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  function noteTex(sym, lime) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 176; const g = c.getContext('2d');
    g.fillStyle = '#0b0d09'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, 320, 176, 26) : g.rect(0, 0, 320, 176); g.fill();
    g.fillStyle = lime ? '#7fa8ff' : '#f4f6ee'; g.beginPath(); g.roundRect ? g.roundRect(9, 9, 302, 158, 20) : g.rect(9, 9, 302, 158); g.fill();
    g.strokeStyle = '#0b0d09'; g.lineWidth = 5; g.beginPath(); g.arc(160, 88, 58, 0, 7); g.stroke();
    g.fillStyle = '#0b0d09'; g.font = '800 84px "Inter Variable", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sym, 160, 92);
    g.font = '700 22px "Inter Variable", Arial, sans-serif'; g.textAlign = 'left'; g.fillText(sym === '₦' ? 'NGN' : 'CNY', 26, 36); g.textAlign = 'right'; g.fillText(sym === '₦' ? 'NGN' : 'CNY', 294, 150);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }
  function buildOrbit(sc) {
    sc.add(new T.AmbientLight(0xffffff, .35)); const d = new T.DirectionalLight(0xffffff, .6); d.position.set(-4, 7, 6); sc.add(d);
    const root = new T.Group(); sc.add(root); const g = new T.Group(); root.add(g);
    const LIME = 0x1d4ff0, INK = 0x0d0f0b, WHITE = 0xf4f6ee, TURNS = 2.3, PITCH = 1.7, R1 = 3.5, H1 = 1.15, SEG = 260;
    // big lime ribbon: lime outside, dark inside, white lip on top
    const gBig = helixGeo(R1, H1, PITCH, TURNS, 0, SEG);
    g.add(new T.Mesh(gBig, toon(LIME)), new T.Mesh(gBig, toon(INK, T.BackSide)), new T.Mesh(helixGeo(R1 + .012, .09, PITCH, TURNS, 0, SEG, H1 - .09), toon(WHITE, T.DoubleSide)));
    // inner white ribbon, black inside
    const gIn = helixGeo(2.0, .8, PITCH, TURNS, Math.PI, SEG);
    g.add(new T.Mesh(gIn, toon(WHITE)), new T.Mesh(gIn, toon(INK, T.BackSide)));
    // banded base with radial lines
    const disc = (r, h, y, c) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 80), toon(c)); m.position.y = y; g.add(m); return m; };
    disc(5.6, .32, -.55, LIME); disc(4.7, .5, -.3, INK); disc(2.3, .62, -.24, WHITE);
    const lp = []; for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; lp.push(Math.cos(a) * 2.45, -.04, Math.sin(a) * 2.45, Math.cos(a) * 4.55, -.04, Math.sin(a) * 4.55); }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); g.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: LIME })));
    // currency notes riding the spiral
    const notes = [];
    for (let i = 0; i < 9; i++) {
      const sym = i % 2 ? '¥' : '₦', m = new T.Mesh(new T.PlaneGeometry(1.0, .55), new T.MeshBasicMaterial({ map: noteTex(sym, i % 3 === 0), side: T.DoubleSide, transparent: true })); g.add(m);
      notes.push({ m, u: i / 9, sp: .018 + (i % 3) * .004 });
    }
    /* calculator mode: a tilted racetrack with currency notes sliding round it */
    const trk = new T.Group(); sc.add(trk); const TD = .55, OW = 15, OH = 7, BT = 1.7;
    const stadium = (w, h, path) => { const r = h / 2, L = w - h; path.moveTo(-L / 2, -r); path.lineTo(L / 2, -r); path.absarc(L / 2, 0, r, -Math.PI / 2, Math.PI / 2, false); path.lineTo(-L / 2, r); path.absarc(-L / 2, 0, r, Math.PI / 2, Math.PI * 1.5, false); return path; };
    const ring = stadium(OW, OH, new T.Shape()); ring.holes.push(stadium(OW - BT * 2, OH - BT * 2, new T.Path()));
    const tg = new T.ExtrudeGeometry(ring, { depth: TD, bevelEnabled: false, curveSegments: 48 });
    trk.add(new T.Mesh(tg, [toon(0x03060d), toon(0xdfe7ff)]));
    const wc = OW - BT, hc = OH - BT;
    const stad = u => { const r = hc / 2, L = wc - hc, P = 2 * L + 2 * Math.PI * r; let q = (((u % 1) + 1) % 1) * P;
      if (q < L) return { x: -L / 2 + q, y: r, nx: 0, ny: 1 }; q -= L;
      if (q < Math.PI * r) { const a = Math.PI / 2 - q / r; return { x: L / 2 + Math.cos(a) * r, y: Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) }; } q -= Math.PI * r;
      if (q < L) return { x: L / 2 - q, y: -r, nx: 0, ny: -1 }; q -= L;
      const a = -Math.PI / 2 - q / r; return { x: -L / 2 + Math.cos(a) * r, y: Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) }; };
    const dv = []; for (let k = 0; k < 44; k++) { const p = stad(k / 44), h = BT * .46; dv.push(p.x - p.nx * h, p.y - p.ny * h, TD + .02, p.x + p.nx * h, p.y + p.ny * h, TD + .02); }
    const dgeo = new T.BufferGeometry(); dgeo.setAttribute('position', new T.Float32BufferAttribute(dv, 3)); trk.add(new T.LineSegments(dgeo, new T.LineBasicMaterial({ color: 0x3a6cf6 })));
    const tn = [];
    for (let i = 0; i < 8; i++) { const sym = i % 2 ? '¥' : '₦', m = new T.Mesh(new T.PlaneGeometry(1.35, .75), new T.MeshBasicMaterial({ map: noteTex(sym, i % 3 === 0), side: T.DoubleSide, transparent: true })); trk.add(m); tn.push({ m, u: i / 8 }); }
    trk.rotation.set(-.98, 0, .16); trk.visible = false;
    root.rotation.x = .42; let lastShown = 0;
    return { g: root, update(dt, t) {
      orbV += (orbMode - orbV) * Math.min(1, dt * 2.4); const ev = orbV * orbV * (3 - 2 * orbV), hv = 1 - ev;
      trk.visible = ev > .01; root.visible = hv > .01;
      if (trk.visible) { const ts = Math.max(.35, halfW * 1.3 / 7.5) * (.55 + .45 * ev); trk.scale.setScalar(ts); trk.position.set(0, -halfH * .06 - (1 - ev) * halfH * 1.3, -2); trk.rotation.z = .16 + (1 - ev) * .9;
        tn.forEach(n => { n.u = (n.u + dt * (.022 + energy * .05)) % 1; const p = stad(n.u); n.m.position.set(p.x, p.y, TD + .06); n.m.rotation.z = 0; n.m.scale.setScalar(.8 + .2 * Math.sin(t * 2 + n.u * 9)); }); }
      g.rotation.y += dt * (.14 + energy * 1.8) + (shown - lastShown) * 5; lastShown = shown;
      const s = Math.min(halfW * 1.25 / 5.7, halfH / 3.5); root.scale.setScalar(Math.max(.5, s) * Math.max(.001, hv)); root.rotation.z = ev * -.6; root.position.y = -halfH * .12;
      g.position.y = -TURNS * PITCH / 2;
      notes.forEach(n => {
        n.u = (n.u + dt * n.sp * (1 + energy * 4)) % 1; const th = n.u * TURNS * Math.PI * 2, y = n.u * TURNS * PITCH + H1 * .5;
        n.m.position.set((R1 + .05) * Math.cos(th), y, (R1 + .05) * Math.sin(th)); n.m.rotation.set(0, Math.PI / 2 - th, 0);
        const k = Math.min(1, n.u * 8, (1 - n.u) * 8); n.m.scale.setScalar(.2 + .8 * k);
      });
    } };
  }
  function buildStage(sc) {
    lights(sc, 1.2); const g = new T.Group(); sc.add(g);
    const SEG = 220, ACR = 10, W = 5.2, L = 19, geo = new T.PlaneGeometry(1, 1, SEG, ACR), pos = geo.attributes.position;
    const mat = new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .12, clearcoat: 1, clearcoatRoughness: .06, side: T.DoubleSide, envMapIntensity: 1.7 });
    g.add(new T.Mesh(geo, mat));
    /* a broad, mostly flat ribbon that dips into a valley, seen from above; coins roll along it like wheels */
    const Cy = (u, t) => 1.5 * Math.cos((u - .42) * 4.3) - .6 + .12 * Math.sin(t * .5 + u * 3);
    const TH = (u, t) => .3 + .22 * Math.sin(u * 3.2 + t * .3);
    const P = (u, v, t, o = new T.Vector3()) => { const th = TH(u, t); return o.set((u - .5) * L, Cy(u, t) + v * W * Math.sin(th), v * W * Math.cos(th)); };
    const r = rnd(5), coins = [], tmp = [new T.Vector3(), new T.Vector3(), new T.Vector3()], n = new T.Vector3(), tg = new T.Vector3(), cr = new T.Vector3(), ax = new T.Vector3(), Z = new T.Vector3(0, 0, 1), q1 = new T.Quaternion(), q2 = new T.Quaternion();
    const kinds = ['silver', 'flag', 'silver', 'silver', 'flag', 'silver', 'silver'];
    for (let i = 0; i < 7; i++) { const o = coin(i % 2 ? '¥' : '₦', kinds[i]); const sc2 = .62 + r() * .3; o.scale.setScalar(sc2); g.add(o); coins.push({ o, s: sc2, u: i / 7 + r() * .04, sp: .028 + r() * .012, v: -.18 + r() * .36 }); }
    const hero = coin('₦', 'flag'); hero.scale.setScalar(.95); g.add(hero);
    /* stand the coin on its rim on the ribbon, axle across the ribbon, and roll it by the distance travelled */
    const roll = (o, u, v, t, rad, dist) => {
      P(u, v, t, tmp[0]); tg.copy(P(u + .003, v, t, tmp[1])).sub(P(u - .003, v, t, tmp[2])).normalize();
      P(u, v + .1, t, tmp[2]).sub(tmp[0]); n.crossVectors(tg, tmp[2]).normalize(); if (n.y < 0) n.negate();
      cr.crossVectors(tg, n).normalize(); if (cr.z < 0) cr.negate();
      ax.copy(cr).addScaledVector(tg, .42).normalize();
      o.position.copy(tmp[0]).addScaledVector(n, rad);
      q1.setFromUnitVectors(Z, ax); q2.setFromAxisAngle(ax, -dist / rad); o.quaternion.copy(q2.multiply(q1));
    };
    return { g, update(dt, t) {
      for (let i = 0; i <= SEG; i++) { const u = i / SEG; for (let j = 0; j <= ACR; j++) { P(u, j / ACR - .5, t, tmp[0]); pos.setXYZ(j * (SEG + 1) + i, tmp[0].x, tmp[0].y, tmp[0].z); } }
      pos.needsUpdate = true; geo.computeVertexNormals();
      coins.forEach(c => { c.u -= dt * c.sp * (1 + energy * 4); if (c.u < -.05) c.u = 1.05; roll(c.o, c.u, c.v, t, c.s, (1 - c.u) * L); });
      roll(hero, .9 - Math.min(1, Math.max(0, shown)) * .76, 0, t, .95, shown * L * .8 + t * .6);
      g.rotation.x = .82; g.rotation.z = .5; g.scale.setScalar(Math.max(.4, halfW / 8.4)); g.position.set(0, -halfH * .12, 0);
    } };
  }
  function buildDesk(sc) { return { g: sc, update() {} }; }

  /* ---- plumbing ---- */
  function dispose(sc) { sc.traverse(o => { o.geometry && o.geometry !== GEO.body && o.geometry !== GEO.rim && o.geometry.dispose && o.geometry.dispose(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { x.map && x.map.dispose(); x.emissiveMap && x.emissiveMap.dispose(); x.dispose(); }); }); if (sc.environment) sc.environment.dispose(); }
  function resize() {
    const w = cv.clientWidth || 1, h = cv.clientHeight || 1; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    halfH = Math.tan(cam.fov * Math.PI / 360) * cam.position.z; halfW = halfH * cam.aspect;
  }
  new ResizeObserver(resize).observe(cv); addEventListener('resize', resize);
  addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; });
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden || !scene || !S3) return;
    const dt = Math.min(.05, (now - last) / 1000) * (reduce ? .25 : 1); last = now;
    energy *= Math.pow(.25, dt); shown += (prog - shown) * Math.min(1, dt * 2.2); px += (tx - px) * .05; py += (ty - py) * .05;
    S3.update(dt, now / 1000); cam.position.x = px * .8; cam.position.y = -py * .45; cam.lookAt(0, 0, 0); R.render(scene, cam);
  }
  requestAnimationFrame(frame);
  return {
    ok: true,
    setSkin(k) {
      if (k === skin) return; skin = k; orbV = orbMode; if (scene) dispose(scene);
      scene = new T.Scene(); scene.environment = k === 'orbit' ? null : env(k); R.toneMapping = k === 'orbit' ? T.NoToneMapping : T.ACESFilmicToneMapping; resize();
      S3 = k === 'orbit' ? buildOrbit(scene) : k === 'stage' ? buildStage(scene) : buildDesk(scene);
      R.toneMappingExposure = k === 'desk' ? 1.25 : k === 'orbit' ? .9 : 1.05;
    },
    _dbg: () => ({ scene, cam, R, halfW, halfH, S3 }),
    setProgress(p) { prog = p; }, setMode(m) { orbMode = m; }, pulse(e = 1) { energy = Math.max(energy, e); }, burst() { energy = 4; },
  };
})();

window.Scene3D = Scene3D;
export default Scene3D;
