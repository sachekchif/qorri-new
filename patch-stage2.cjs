const fs = require('fs');
const f = __dirname + '/src/scene3d.js';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 50)); s = s.replace(a, b); };

/* more coin finishes: gold, bronze, lavender (our blue) */
rep("    dark: {", "    gold: { n: { a: '#f4d27a', b: '#b78a24', sym: '#6b4a08', ring: '#ffe9a8' }, c: { a: '#f4d27a', b: '#b78a24', sym: '#6b4a08', ring: '#ffe9a8' } },\n    bronze: { n: { a: '#e0a27c', b: '#9a5d3d', sym: '#5a2f18', ring: '#f2c3a3' }, c: { a: '#e0a27c', b: '#9a5d3d', sym: '#5a2f18', ring: '#f2c3a3' } },\n    lav: { n: { a: '#c9c8ee', b: '#7d79c4', sym: '#2c2a6b', ring: '#e8e7fb' }, c: { a: '#c9c8ee', b: '#7d79c4', sym: '#2c2a6b', ring: '#e8e7fb' } },\n    dark: {");
rep("color: variant === 'flag' ? 0xe8c15a : variant === 'silver' ? 0xdfe3ea : 0x2b2b30, metalness: 1, roughness: variant === 'silver' ? .18 : .28,",
    "color: ({ flag: 0xe8c15a, silver: 0xdfe3ea, gold: 0xf0c75a, bronze: 0xd29671, lav: 0xb9b6ec })[variant] || 0x2b2b30, metalness: 1, roughness: variant === 'silver' ? .18 : .26,");
rep("metalness: variant === 'flag' ? .22 : .7, roughness: variant === 'silver' ? .3 : .42", "metalness: variant === 'flag' ? .22 : .75, roughness: variant === 'silver' ? .3 : .36");

/* stage environment: soft lavender / cream / peach studio with a few dark bands for chrome contrast */
rep("stage: [[0, '#ffffff'], [.28, '#c9d6f5'], [.45, '#0b1230'], [.6, '#4a63b8'], [.82, '#8fb0ff'], [1, '#e6eeff']]",
    "stage: [[0, '#ffffff'], [.25, '#d8d5f6'], [.42, '#4b4860'], [.55, '#f4e8e4'], [.78, '#e6b3b8'], [1, '#fff4ef']]");

const a = s.indexOf('  function buildStage(sc) {'), b = s.indexOf('  function buildDesk(sc) {');
if (a < 0 || b < 0) throw new Error('markers');
const stage = `  /* Stage: a broad chrome ribbon seen side-on (valley in the middle, hill at the left whose underside shows mauve).
     Big coins roll down it from the top right to the bottom left, turning as they go. Modelled on the reference clip. */
  function buildStage(sc) {
    lights(sc, 1.1); const g = new T.Group(); sc.add(g);
    const SEG = 240, HW = 1.55, X0 = -7, X1 = 7;
    const PX = (u) => X0 + (X1 - X0) * u;
    const Y = x => 1.75 * Math.cos((x + 4) * Math.PI / 5.2) - .55 + Math.max(0, x - 3.2) * .55 - Math.max(0, -x - 4.4) * .5;
    const PH = x => .42 - 1.5 * Math.min(1, Math.max(0, (-x - 1.6) / 2.6));
    const tg = new T.Vector3(), W = new T.Vector3(), N = new T.Vector3(), C = new T.Vector3();
    const frameAt = (x, t) => {
      const e = .02, y0 = Y(x - e) , y1 = Y(x + e); tg.set(2 * e, y1 - y0, 0).normalize();
      const ph = PH(x) + .06 * Math.sin(t * .4 + x * .5);
      W.set(Math.sin(ph) * tg.y, -Math.sin(ph) * tg.x, Math.cos(ph)); N.crossVectors(W, tg).normalize(); if (N.y < 0) N.negate();
      C.set(x, Y(x), 0);
    };
    const geo = new T.PlaneGeometry(1, 1, SEG, 8), pos = geo.attributes.position;
    const chrome = new T.MeshPhysicalMaterial({ color: 0xf4f4fa, metalness: 1, roughness: .13, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6, side: T.FrontSide });
    const mauve = new T.MeshPhysicalMaterial({ color: 0xb86f86, metalness: .55, roughness: .38, clearcoat: .6, envMapIntensity: .9, side: T.BackSide });
    g.add(new T.Mesh(geo, chrome), new T.Mesh(geo, mauve));
    const tmp = new T.Vector3();
    const kinds = [['₦', 'gold'], ['¥', 'bronze'], ['₦', 'silver'], ['¥', 'lav'], ['₦', 'flag'], ['¥', 'gold']];
    const coins = kinds.map(([sym, kind], i) => {
      const inner = coin(sym, kind), outer = new T.Group(); outer.add(inner); g.add(outer);
      const r = 1 + (i % 3) * .07; inner.scale.setScalar(r);
      return { outer, inner, r, x: 6.2 - i * 2.2, lane: (i % 2 ? .35 : -.25), yaw: (i % 2 ? .38 : -.3), sp: 1.0 + (i % 3) * .08, ph: i * 1.7 };
    });
    return { g, update(dt, t) {
      for (let i = 0; i <= SEG; i++) { const x = PX(i / SEG); frameAt(x, t);
        for (let j = 0; j <= 8; j++) { const v = j / 8 - .5; pos.setXYZ(j * (SEG + 1) + i, C.x + W.x * v * HW * 2, C.y + W.y * v * HW * 2, C.z + W.z * v * HW * 2); } }
      pos.needsUpdate = true; geo.computeVertexNormals();
      coins.forEach(c => {
        c.x -= dt * c.sp * (1 + energy * 3); if (c.x < -6.4) c.x = 6.4 + Math.random() * .6;
        frameAt(c.x, t); const slope = Math.atan2(tg.y, tg.x);
        tmp.copy(C).addScaledVector(W, c.lane * HW).addScaledVector(N, c.r * 1.02);
        c.outer.position.copy(tmp); c.outer.rotation.set(0, c.yaw + Math.sin(t * .7 + c.ph) * .12, slope);
        c.inner.rotation.z = -c.x / c.r;
      });
      g.rotation.x = .22; g.rotation.y = px * .06; g.scale.setScalar(Math.max(.34, halfW / 4.6)); g.position.set(0, -halfH * .06, 0);
    } };
  }

`;
s = s.slice(0, a) + stage + s.slice(b);
fs.writeFileSync(f, s);
console.log('ok');
