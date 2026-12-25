/* Параметрическая 3D-мебель. Размеры в метрах.
   Каждая деталь знает своё место, откуда прилетает и когда: kit.set(сборка 0..1, открытие 0..1). */
window.MEB = (() => {
  const T = THREE;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  let seed = 7;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

  /* ---------- геометрия ---------- */
  function rbox(w, h, d, r = .0022, grain = 'y') {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    const H = [w / 2, h / 2, d / 2], ou = rnd(0, 3), ov = rnd(0, 3);
    for (let i = 0; i < P.count; i++) {
      const c = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)];
      const v = c.map(q => Math.abs(q) > .4 ? Math.sign(q) : 0), L = Math.hypot(...v);
      const p = c.map((q, k) => Math.sign(q) * (H[k] - r) + r * v[k] / L);
      P.setXYZ(i, ...p); N.setXYZ(i, ...v.map(q => q / L));
      let u, t;
      if (Math.abs(n[0]) > .5) [u, t] = grain === 'z' ? [p[1], p[2]] : [p[2], p[1]];
      else if (Math.abs(n[1]) > .5) [u, t] = grain === 'x' ? [p[2], p[0]] : [p[0], p[2]];
      else [u, t] = grain === 'x' ? [p[1], p[0]] : [p[0], p[1]];
      U.setXY(i, u + ou, t + ov);
    }
    return g;
  }

  /* ---------- текстуры, нарисованные кодом ---------- */
  function canvas(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  const shade = (hex, l) => '#' + new T.Color(hex).offsetHSL(0, 0, l).getHexString();
  function woodTex(hex) {
    const t = canvas(512, 1024, (g, w, h) => {
      g.fillStyle = hex; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 190; i++) {
        const x = rnd(-20, w + 20), a = rnd(2, 12), ph = rnd(0, 6.28), k = 1 + (i % 2);
        g.strokeStyle = shade(hex, rnd(-.14, .07)); g.globalAlpha = rnd(.08, .34); g.lineWidth = rnd(.6, 3.4);
        g.beginPath();
        for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y / h * 6.283 * k + ph) * a, y);
        g.stroke();
      }
      for (let i = 0; i < 700; i++) { g.globalAlpha = rnd(.08, .25); g.fillStyle = shade(hex, -.2); g.fillRect(rnd(0, w), rnd(0, h), 1, rnd(6, 26)); }
    });
    t.repeat.set(1 / .7, 1 / 1.4); return t;
  }
  function floorTex() {
    const l = 5, S = 1000, u = S / (2 * l);
    const t = canvas(S, S, g => {
      g.fillStyle = '#8f6a45'; g.fillRect(0, 0, S, S);
      const plank = (x, y, w, h, c, s) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const X = x * u + ox, Y = y * u + oy, W = w * u, H = h * u;
        if (X > S || Y > S || X + W < 0 || Y + H < 0) continue;
        g.globalAlpha = 1; g.fillStyle = c; g.fillRect(X + 1.2, Y + 1.2, W - 2.4, H - 2.4);
        for (let i = 0; i < 9; i++) {
          g.globalAlpha = .16; g.fillStyle = '#6b4526'; const q = (Math.sin(s * 91 + i * 47) * .5 + .5);
          w > h ? g.fillRect(X + 2, Y + 3 + q * (H - 8), W - 4, 1.4) : g.fillRect(X + 3 + q * (W - 8), Y + 2, 1.4, H - 4);
        }
      } };
      for (let k = 0; k < 2 * l; k++) {
        plank(k, k, l, 1, shade('#cfa876', rnd(-.05, .05)), k + 1);
        plank(k, k + 1, 1, l, shade('#c89f6c', rnd(-.05, .05)), k + 30);
      }
    });
    t.repeat.set(1 / .9, 1 / .9); return t;
  }
  function tileTex() {
    const n = 8, S = 800, t = canvas(S, S, g => {
      g.fillStyle = '#d9cfc0'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        g.fillStyle = shade('#f1dcd2', rnd(-.055, .04)); g.fillRect(i * 100 + 2.5, j * 100 + 2.5, 95, 95);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(i * 100 + 2.5, j * 100 + 2.5, 95, 5);
      }
    });
    t.repeat.set(1 / .8, 1 / .8); return t;
  }
  function stoneTex() {
    const t = canvas(1024, 1024, (g, S) => {
      g.fillStyle = '#efece6'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = ['#c9bfb2', '#a89a8d', '#dcd5ca', '#8e5a55', '#fff'][i % 5]; g.globalAlpha = rnd(.25, .8);
        const x = rnd(0, S), y = rnd(0, S), r = rnd(1.5, 7); g.beginPath();
        for (let k = 0; k < 5; k++) g.lineTo(x + Math.cos(k * 1.25) * r * rnd(.6, 1.2), y + Math.sin(k * 1.25) * r * rnd(.6, 1.2));
        g.fill();
      }
    });
    t.repeat.set(1 / .9, 1 / .9); return t;
  }
  const glowTex = (() => { let t; return () => t || (t = canvas(256, 256, (g, S) => {
    const q = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.4, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.fillRect(0, 0, S, S);
  })); })();

  /* ---------- материалы ---------- */
  const all = new Set(), cache = {};
  const std = (key, o) => cache[key] || (all.add(cache[key] = new T.MeshStandardMaterial(o)), cache[key]);
  const paint = (hex, rough = .42) => std('p' + hex + rough, { color: hex, roughness: rough });
  const wood = hex => std('w' + hex, { map: woodTex(hex), roughness: .58 });
  const M = {
    get body() { return paint('#e9e3d8', .7); }, get oak() { return wood('#c79a67'); },
    get wall() { return paint('#f4efe6', .95); }, get slab() { return paint('#d8cdbd', .9); },
    get floor() { return std('floor', { map: floorTex(), roughness: .5 }); },
    get tile() { return std('tile', { map: tileTex(), roughness: .22 }); },
    get stone() { return std('stone', { map: stoneTex(), roughness: .28 }); },
    get hpl() { return std('hpl', { color: '#cfc4b4', roughness: .5 }); },
    get brass() { return std('brass', { color: '#d2a04e', metalness: 1, roughness: .26 }); },
    get steel() { return std('steel', { color: '#c9ccd0', metalness: 1, roughness: .3 }); },
    get glass() { return std('glass', { color: '#141213', roughness: .08, metalness: .3 }); },
    get mirror() { return std('mirror', { color: '#dfe3e4', roughness: .04, metalness: 1 }); },
    get ceramic() { return paint('#fbf9f5', .15); }, get dark() { return paint('#2b2023', .6); },
    get led() { return cache.led || (cache.led = new T.MeshBasicMaterial({ color: '#fff0cf' })); },
  };
  const colorMat = c => c.wood ? wood(c.hex) : paint(c.hex);

  const mesh = (g, m, shadow = true) => { const o = new T.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; return o; };
  const box = (w, h, d, m, grain, r) => mesh(rbox(w, h, d, r, grain), m);
  const cyl = (r, h, m, r2 = r, s = 20) => mesh(new T.CylinderGeometry(r2, r, h, s), m);
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

  /* ---------- сборка ---------- */
  const DUR = .16;
  const back = x => 1 + 2.1 * Math.pow(x - 1, 3) + 1.1 * Math.pow(x - 1, 2);
  class Kit {
    constructor() { this.group = new T.Group(); this.parts = []; this.outline = []; this.b = -1; this.o = -1; }
    add(parent, obj, x, y, z, t, from = [0, .8, 0], rot = null, open = null) {
      obj.position.set(x, y, z); parent.add(obj);
      this.parts.push({ obj, h: [x, y, z], r: [obj.rotation.x, obj.rotation.y, obj.rotation.z], t: clamp(t), from, rot, open });
      return obj;
    }
    set(b, o = 0) {
      if (Math.abs(b - this.b) < 1e-5 && Math.abs(o - this.o) < 1e-5) return;
      this.b = b; this.o = o;
      for (const p of this.parts) {
        const a = clamp((b - p.t * (1 - DUR)) / DUR), q = p.obj;
        if (!(q.visible = a > .002)) continue;
        const k = 1 - back(a), s = smooth(a * 3.2);
        q.position.set(p.h[0] + p.from[0] * k, p.h[1] + p.from[1] * k, p.h[2] + p.from[2] * k);
        q.rotation.set(p.r[0], p.r[1], p.r[2]);
        if (p.rot) { q.rotation.x += p.rot[0] * k; q.rotation.y += p.rot[1] * k; q.rotation.z += p.rot[2] * k; }
        q.scale.setScalar(Math.max(.001, s));
        if (p.open) {
          const e = smooth(o * 1.7 - p.open.d * .7);
          if (p.open.ry) q.rotation.y += p.open.ry * e;
          if (p.open.z) q.position.z += p.open.z * e;
          if (p.open.x) q.position.x += p.open.x * e;
        }
      }
    }
    dispose() { this.group.traverse(o => o.geometry && o.geometry.dispose()); this.group.removeFromParent(); }
  }

  /* ---------- комната ---------- */
  function room({ w, d, h, win }) {
    const g = new T.Group(), t = .12;
    g.add(at(box(w + t, .02, d + t, M.floor, 'z'), w / 2 - t / 2, -.01, d / 2 - t / 2));
    g.add(at(box(w + t, .13, d + t, M.slab), w / 2 - t / 2, -.086, d / 2 - t / 2));
    g.add(at(box(w + t, h, t, M.wall), w / 2 - t / 2, h / 2, -t / 2));
    if (win) {
      const [z0, z1, y0, y1] = win, p = (a, b, c, e) => g.add(at(mesh(new T.BoxGeometry(t, e - c, b - a), M.wall), -t / 2, (c + e) / 2, (a + b) / 2));
      p(0, d, 0, y0); p(0, d, y1, h); p(0, z0, y0, y1); p(z1, d, y0, y1);
      const zc = (z0 + z1) / 2, W = z1 - z0, H = y1 - y0, f = .045, X = -.07;
      for (const z of [z0 + f / 2, zc, z1 - f / 2]) g.add(at(box(.05, H, f, M.ceramic), X, (y0 + y1) / 2, z));
      for (const y of [y0 + f / 2, y1 - f / 2]) g.add(at(box(.052, f, W, M.ceramic), X, y, zc));
      const pane = at(mesh(new T.BoxGeometry(.006, H, W), new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .28, roughness: .05 }), false), X, (y0 + y1) / 2, zc);
      g.add(pane);
    } else g.add(at(box(t, h, d, M.wall), -t / 2, h / 2, d / 2));
    g.add(at(box(w, .07, .014, M.ceramic), w / 2, .035, .007)); g.add(at(box(.014, .07, d, M.ceramic), .007, .035, d / 2));
    const sh = new T.Mesh(new T.PlaneGeometry(w * 1.9, d * 2.1), new T.MeshBasicMaterial({ map: glowTex(), color: '#2a0c12', transparent: true, opacity: .42, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(w / 2, -.42, d / 2); g.add(sh);
    return g;
  }

  /* ---------- мелочи для жизни ---------- */
  const lathe = (pts, m) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 28), m);
  function vase() {
    const g = new T.Group(); g.add(lathe([[0, 0], [.05, 0], [.075, .06], [.07, .13], [.032, .19], [.036, .22]], paint('#dfa196', .5)));
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05, r = .07 + .03 * (i % 3), y = .4 + .05 * (i % 4), end = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      g.add(mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, .15, 0), new T.Vector3(0, .3, 0), end), 8, .003, 5), paint('#5d7048', .8)));
      for (let k = 0; k < 4; k++) { const l = mesh(new T.SphereGeometry(.026, 8, 6), paint(k % 2 ? '#6f8553' : '#879b62', .8)); l.scale.set(1, .35, .6); l.rotation.set(k, a + k, .5); l.position.set(end.x * (1 - k * .16) + Math.cos(k * 2) * .022, end.y - k * .035, end.z * (1 - k * .16) + Math.sin(k * 2) * .022); g.add(l); }
    }
    return g;
  }
  function bowl() {
    const g = new T.Group(); g.add(lathe([[0, 0], [.05, 0], [.12, .06], [.128, .075], [.115, .068], [.045, .014], [0, .014]], M.ceramic));
    [[0, .06, 0], [.05, .062, .03], [-.05, .062, .025], [.01, .064, -.055], [.012, .1, .01]].forEach((p, i) => { const l = mesh(new T.SphereGeometry(.034, 14, 10), paint('#f2c230', .5)); l.scale.x = 1.28; l.rotation.y = i * 1.3; l.position.set(...p); g.add(l); });
    return g;
  }
  function kettle() {
    const g = new T.Group(); g.add(lathe([[0, 0], [.085, 0], [.092, .03], [.075, .12], [.035, .15], [0, .155]], paint('#f4d77a', .25)));
    g.add(at(mesh(new T.SphereGeometry(.013, 12, 8), M.brass), 0, .165, 0));
    const h = mesh(new T.TorusGeometry(.07, .007, 8, 24, Math.PI), M.brass); h.position.y = .12; g.add(h);
    const s = cyl(.018, .09, paint('#f4d77a', .25), .01); s.rotation.z = -.9; s.position.set(.105, .1, 0); g.add(s); return g;
  }
  function jar(c) { const g = new T.Group(); g.add(at(cyl(.036, .1, paint(c, .4)), 0, .05, 0)); g.add(at(cyl(.034, .014, M.oak), 0, .107, 0)); return g; }
  function shirt(c, len = .72) {
    const g = new T.Group(), s = new T.Shape();
    s.moveTo(-.045, 0); s.quadraticCurveTo(0, -.03, .045, 0); s.lineTo(.2, -.07); s.lineTo(.235, -len * .55); s.lineTo(.175, -len * .56); s.lineTo(.17, -len); s.lineTo(-.17, -len); s.lineTo(-.175, -len * .56); s.lineTo(-.235, -len * .55); s.lineTo(-.2, -.07);
    const m = mesh(new T.ExtrudeGeometry(s, { depth: .022, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }), paint(c, .95));
    m.rotation.y = Math.PI / 2; m.position.set(-.011, -.05, 0); g.add(m);
    const h = mesh(new T.TorusGeometry(.018, .0025, 6, 14, 4.4), M.steel); h.rotation.y = Math.PI / 2; h.position.y = -.018; g.add(h); return g;
  }
  function stack(n, w, cs) { const g = new T.Group(); for (let i = 0; i < n; i++) { const b = box(w - rnd(0, .03), .042, .3, paint(cs[i % cs.length], .95), 'x', .018); g.add(at(b, rnd(-.006, .006), .021 + i * .043, 0)); } return g; }

  /* ---------- кухня ---------- */
  const P = .1, BH = .74, BD = .56, TH = .016, FT = .018, TOP = .04, HT = P + BH + TOP;
  function handle(len, m, vert) { const g = new T.Group(), c = cyl(.0055, len, m, .0055, 10); if (!vert) c.rotation.z = Math.PI / 2; c.position.z = .026; g.add(c);
    for (const s of [-1, 1]) { const q = cyl(.004, .026, m, .004, 8); q.rotation.x = Math.PI / 2; q.position.set(vert ? 0 : s * len * .4, vert ? s * len * .4 : 0, .013); g.add(q); } return g; }

  function drawer(kit, G, m, x, y, w, h, z, t, d, boxed = true) {
    const g = new T.Group(); g.add(box(w - .003, h - .003, FT, m.front, 'x', .0025));
    if (boxed) {
      const bh = Math.max(.07, h * .6);
      for (const s of [-1, 1]) g.add(at(box(.012, bh, .44, M.steel), s * (w / 2 - .03), -h / 2 + bh / 2 + .02, -.235));
      g.add(at(box(w - .06, .01, .44, m.body), 0, -h / 2 + .025, -.235)); g.add(at(box(w - .06, bh, .01, m.body), 0, -h / 2 + bh / 2 + .02, -.45));
    }
    kit.add(G, g, x, y, z, t, [0, .1, 1.5], [.5, 0, 0], { z: .34, d });
    kit.add(g, handle(Math.min(.32, w * .5), m.handle), 0, h / 2 - .05 > .03 ? h / 2 - .05 : 0, FT / 2, t + .1, [0, 0, .5]);
  }
  function door(kit, G, m, x, y, w, h, z, t, left, d, hy) {
    const g = new T.Group(), s = left ? 1 : -1; g.add(at(box(w - .003, h - .003, FT, m.front, 'y', .0025), s * w / 2, 0, 0));
    kit.add(G, g, x - s * w / 2, y, z, t, [s * -.5, .15, 1.3], [0, s * -.9, 0], { ry: -s * 1.35, d });
    kit.add(g, handle(.18, m.handle, true), s * (w - .045), hy, FT / 2, t + .1, [0, 0, .5]);
  }
  function carcass(kit, G, m, x, y, w, h, d, t, shelves = 1, out = 1) {
    const mk = (a, b, c, X, Y, Z, dt, f, r) => kit.add(G, box(a, b, c, m.body), x + X, y + Y, Z, t + dt, f, r);
    mk(w - .001, TH, d, w / 2, TH / 2, d / 2, 0, [0, 0, 1.8 * out]);
    mk(TH, h, d, TH / 2, h / 2, d / 2, .025, [-.8, .9, .3], [0, 0, .9]);
    mk(TH, h, d, w - TH / 2, h / 2, d / 2, .035, [.8, .9, .3], [0, 0, -.9]);
    mk(w - .004, h - .004, .005, w / 2, h / 2, .004, .05, [0, 1.5, 0]);
    mk(w - .001, TH, d, w / 2, h - TH / 2, d / 2, .06, [0, 1.1, 0]);
    for (let i = 1; i <= shelves; i++) mk(w - 2 * TH, TH, d - .03, w / 2, h * i / (shelves + 1), d / 2 - .01, .07, [0, 0, 1.4]);
    kit.outline.push({ G, x, y, z: 0, w, h, d: d + FT });
  }
  function run(kit, G, m, { x0, x1, sink = -1, hob = -1, oven = false, topX0 = x0, topX1 = x1, t0 = 0, t1 = .24 }) {
    const L = x1 - x0, n = Math.max(1, Math.round(L / .6)), w = L / n, zf = BD + FT / 2 + .001;
    sink = sink < 0 ? (sink === -2 ? n - 1 : -1) : Math.min(sink, n - 1); if (hob === -2) hob = Math.max(0, n - 2); if (hob === sink && hob >= 0) hob = Math.min(n - 1, hob + 1);
    const cx = i => x0 + (i + .5) * w;
    for (let i = 0; i < n; i++) {
      const X = x0 + i * w, t = t0 + (t1 - t0) * i / n, tf = .72 + .13 * i / n, o = i / n, isS = i === sink;
      carcass(kit, G, m, X, P, w, BH, BD, t, i === hob || isS ? 0 : 1);
      if (isS) { const h = BH - .17; for (const s of [0, 1]) door(kit, G, m, X + w * (.25 + .5 * s), P + h / 2, w / 2, h, zf, tf, !s, o, h / 2 - .14); }
      else if (i === hob && oven) {
        kit.add(G, ovenBox(w), cx(i), P + BH / 2 + .06, BD / 2, .66, [0, 0, 1.4]); drawer(kit, G, m, cx(i), P + .06, w, .12, zf, tf, o, false);
      }
      else if (i === hob || i % 2 === 0) { let y = P + BH; for (const h of [.16, .27, .31]) { drawer(kit, G, m, cx(i), y - h / 2, w, h, zf, tf, o); y -= h; } }
      else door(kit, G, m, cx(i), P + BH / 2, w, BH, zf, tf, i % 4 < 2, o, BH / 2 - .14);
    }
    kit.add(G, box(L, P - .01, .016, m.front, 'x'), (x0 + x1) / 2, P / 2, BD - .05, .7, [0, 0, .9]);
    const top = (a, b, z0, z1, dt = 0) => b - a > .01 && kit.add(G, box(b - a, TOP, z1 - z0, m.top, 'x', .004), (a + b) / 2, P + BH + TOP / 2, (z0 + z1) / 2, .42 + dt, [0, 1.3, .5], [.25, 0, 0]);
    if (sink >= 0) {
      const a = x0 + sink * w + .03, b = a + w - .06, W = b - a; top(topX0, a, 0, .62); top(b, topX1, 0, .62, .02); top(a, b, 0, .13, .01);
      const s = new T.Group(), H = .21, D = .5, q = .018;
      s.add(at(box(W, q, D, M.ceramic), 0, q / 2, 0)); for (const k of [-1, 1]) { s.add(at(box(q, H, D, M.ceramic, 'y', .006), k * (W - q) / 2, H / 2, 0)); s.add(at(box(W, H, q, M.ceramic, 'y', .006), 0, H / 2, k * (D - q) / 2)); }
      kit.add(G, s, (a + b) / 2, HT - H + .006, .13 + D / 2, .54, [0, 1, .6]);
      const f = new T.Group(); f.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [0, .24, 0], [0, .33, .05], [0, .33, .14], [0, .25, .18]].map(p => new T.Vector3(...p))), 30, .011, 10), m.handle)); f.add(at(cyl(.022, .02, m.handle), 0, .01, 0));
      const lv = cyl(.006, .07, m.handle); lv.rotation.z = 1.2; f.add(at(lv, .04, .05, 0)); kit.add(G, f, (a + b) / 2, HT, .075, .62, [0, .7, 0], [0, 4, 0]);
    } else top(topX0, topX1, 0, .62);
    if (hob >= 0) {
      const g = new T.Group(); g.add(box(.56, .008, .48, M.glass)); const ring = std('ring', { color: '#7c7371', roughness: .4 });
      for (const [a, b, r] of [[-.14, -.11, .075], [.14, -.11, .09], [-.14, .12, .09], [.14, .12, .075]]) { const c = mesh(new T.RingGeometry(r - .003, r, 32), ring, false); c.rotation.x = -Math.PI / 2; g.add(at(c, a, .0046, b)); }
      kit.add(G, g, cx(hob), HT + .004, .31, .6, [0, .8, 0]);
      kit.add(G, kettle(), cx(hob) + .14, HT + .008, .2, .95, [0, .6, 0]);
    }
    return { n, w, cx, hob, sink };
  }
  function ovenBox(w) {
    const g = new T.Group(); g.add(box(w - .02, .56, BD - .02, M.dark)); g.add(at(box(w - .006, .585, .02, M.glass, 'y', .003), 0, 0, BD / 2 + .01));
    const h = cyl(.007, w * .74, M.steel, .007, 10); h.rotation.z = Math.PI / 2; g.add(at(h, 0, .175, BD / 2 + .05));
    g.add(at(mesh(new T.PlaneGeometry(.09, .022), M.led, false), 0, .245, BD / 2 + .0205)); return g;
  }
  function tall(kit, G, m, x, H, t, d) {
    const w = .6, h = H - P, zf = BD + FT / 2 + .001;
    carcass(kit, G, m, x, P, w, h, BD, t, 3);
    kit.add(G, box(w, P - .01, .016, m.front, 'x'), x + w / 2, P / 2, BD - .05, .7, [0, 0, .9]);
    kit.add(G, ovenBox(w), x + w / 2, 1.13, BD / 2, .64, [0, 0, 1.4]);
    door(kit, G, m, x + w / 2, (P + .835) / 2, w, .835 - P, zf, .8, true, d, .22);
    door(kit, G, m, x + w / 2, (1.425 + H) / 2, w, H - 1.425, zf, .83, true, d, -(H - 1.425) / 2 + .16);
    kit.add(G, box(TH, H, BD + .02, m.front), x + w + TH / 2 + .001, H / 2, BD / 2 + .01, .7, [1.2, 0, 0]);
  }

  function kitchen(o) {
    seed = 7; const kit = new Kit(), g = kit.group, m = { body: M.body, handle: M.brass, ...o.m };
    const corner = o.layout !== 'straight', u = o.layout === 'u', A = o.A, B = o.B, C = o.C || B;
    const H = o.up === 'high' ? 2.42 : 2.12, isTall = o.tall && (u || A >= 2.4), tl = isTall ? .6 : 0;
    const x0 = corner ? .6 : 0, x1 = A - (u ? .6 : tl), oven = !isTall;
    const R = run(kit, g, m, { x0, x1, sink: corner ? -1 : 0, hob: -2, oven, topX0: 0, topX1: u ? A : x1 });
    if (corner) {
      const L = new T.Group(); L.position.set(0, 0, B); L.rotation.y = Math.PI / 2; g.add(L);
      const s = u ? tl : 0; run(kit, L, m, { x0: s, x1: B - .6, sink: -2, topX1: B - .62, t0: .08, t1: .3 }); if (u && isTall) tall(kit, L, m, 0, H, .28, 0);
    }
    if (u) { const L = new T.Group(); L.position.set(A, 0, 0); L.rotation.y = -Math.PI / 2; g.add(L); run(kit, L, m, { x0: .6, x1: C, topX0: .62, t0: .08, t1: .3 }); }
    if (isTall && !u) tall(kit, g, m, A - .6, H, .26, 1);

    // стеновая панель и верхние шкафы
    const uy = 1.42, ux1 = u ? A : x1, UD = .32; kit.light = [(x0 + ux1) / 2, uy - .2, .22];
    kit.add(g, box(ux1, uy - HT, .01, M.tile, 'y', .001), ux1 / 2, (HT + uy) / 2, .006, .48, [0, 0, 1.5]);
    if (o.up !== 'none') {
      const segs = []; if (corner) segs.push([0, .6, -1]); for (let i = 0; i < R.n; i++) segs.push([x0 + i * R.w, R.w, i]); if (u) segs.push([A - .6, .6, -1]);
      segs.forEach(([x, w, i], k) => {
        const f = k / segs.length, t = .5 + .12 * f, h = H - uy, zf = UD + FT / 2 + .001;
        if (i === R.hob) {
          carcass(kit, g, m, x, uy + .14, w, h - .14, UD, t, 0); door(kit, g, m, x + w / 2, uy + .14 + (h - .14) / 2, w, h - .14, zf, .8, true, f, -(h - .14) / 2 + .13);
          kit.add(g, box(w - .004, .05, .44, M.steel, 'x', .005), x + w / 2, uy + .112, .22, .66, [0, 0, 1.2]); return;
        }
        if (segs.length > 3 && k === segs.length - 1 && !u) { // открытые полки
          for (const y of [uy + .012, uy + h / 2, H - .012]) kit.add(g, box(w - .002, .024, UD, m.shelf || M.oak, 'x'), x + w / 2, y, UD / 2, t + .05, [0, 0, 1.4]);
          for (const s of [.012, w - .012]) kit.add(g, box(.024, h, UD, m.shelf || M.oak), x + s, uy + h / 2, UD / 2, t, [0, 1.2, 0]);
          ['#dfa196', '#f4d77a', '#7d1f2f'].forEach((c, j) => kit.add(g, jar(c), x + .12 + j * .11, uy + .024, .17, .95, [0, .4, 0]));
          kit.add(g, stack(3, .24, ['#fbf9f5', '#efe0d2']), x + w / 2, uy + h / 2 + .012, .16, .96, [0, .4, 0]); return;
        }
        carcass(kit, g, m, x, uy, w, h, UD, t, 1); door(kit, g, m, x + w / 2, uy + h / 2, w, h, zf, .8 + .06 * f, k % 2 === 0, f, -h / 2 + .13);
      });
      if (o.led) for (const [a, b] of [[x0, x0 + R.hob * R.w], [x0 + (R.hob + 1) * R.w, ux1]]) if (b - a > .1) kit.add(g, mesh(rbox(b - a - .04, .006, .012), M.led, false), (a + b) / 2, uy - .004, .27, .9, [0, 0, .5]);
    }
    if (corner) kit.add(g, vase(), .28, HT, .3, .97, [0, .6, 0]);
    if (R.n > 1) { const i = R.hob === 0 ? 1 : 0; if (corner) { kit.add(g, bowl(), R.cx(i), HT, .33, .98, [0, .5, 0]); } const b = box(.26, .36, .018, M.oak, 'y', .008); b.rotation.x = -.16; kit.add(g, b, R.cx(R.n - 1) + (R.hob === R.n - 1 ? -.4 : .06), HT + .182, .05, .96, [0, .5, 0]); }
    kit.size = [A, H, corner ? Math.max(B, u ? C : 0) : .62]; kit.set(1, 0); return kit;
  }

  /* ---------- шкаф и гардеробная ---------- */
  const CL = ['#7d1f2f', '#f4d77a', '#efe8da', '#2c4668', '#dfa196', '#8c9a78', '#c98a5c'];
  function screws(kit, G, x, ys, zs, t, s) { let i = 0; for (const y of ys) for (const z of zs) {
    const g = new T.Group(), a = cyl(.0055, .05, M.steel, .003, 10), b = cyl(.0095, .005, M.brass, .0095, 14); a.rotation.z = s * Math.PI / 2; b.rotation.z = Math.PI / 2; a.position.x = -s * .025; b.position.x = s * .002; g.add(a, b);
    kit.add(G, g, x, y, z, t + (i++) * .006, [s * .45, 0, 0], [30 * s, 0, 0]); } }
  function filling(kit, G, m, x, w, H, D, k, t, y0) {
    const top = H - .4, shelf = (y, dt = 0) => kit.add(G, box(w, TH, D - .1, m.body, 'x'), x + w / 2, y, (D - .1) / 2 + .01, t + dt, [0, 0, 1.5]);
    shelf(top); kit.add(G, box(Math.min(.42, w * .6), .2, .34, paint('#d9b98c', .9), 'x', .012), x + w * .4, top + .11, .26, t + .24, [0, 0, 1]);
    const zf = D - .12;
    if (k % 3 === 1) { const n = 4; for (let i = 1; i <= n; i++) { const y = y0 + (top - y0) * i / (n + 1); shelf(y, .02 * i); kit.add(G, stack(3 + i % 3, Math.min(.36, w * .6), CL.slice(i)), x + w * (.36 + .28 * (i % 2)), y + TH / 2, .26, t + .26 + i * .01, [0, 0, 1]); } return; }
    const dr = k % 3 === 0 ? 2 : 0;
    for (let i = 0; i < dr; i++) drawer(kit, G, { ...m, front: m.inner || m.body }, x + w / 2, y0 + .11 + i * .22, w - .006, .215, zf, t + .1 + i * .03, i * .4);
    if (dr) shelf(y0 + .45, .06);
    const r = cyl(.0125, w, M.steel, .0125, 14); r.rotation.z = Math.PI / 2; kit.add(G, r, x + w / 2, top - .06, D * .45, t + .14, [0, 0, 1.2]);
    const n = Math.floor(w / .085); for (let i = 0; i < n; i++) kit.add(G, shirt(CL[(i * 3 + k) % 7], dr ? .74 : 1.05 - .1 * (i % 3)), x + (i + .7) * w / (n + .4), top - .06, D * .45, t + .22 + i * .008, [0, .1, 1.1], [0, .8, 0]);
  }
  function wardrobe(o) {
    seed = 11; const kit = new Kit(), g = new T.Group(); kit.group.add(g); g.position.x = o.x || 0;
    const m = { body: M.oak, handle: M.brass, ...o.m }, { W, H, D = .62 } = o, n = o.n || Math.max(1, Math.round(W / .82)), w = (W - TH * (n + 1)) / n, F = o.doors === 'slide' ? D - .1 : D - .02, y0 = .08 + TH;
    kit.add(g, box(W - .01, .08, .016, m.body, 'x'), W / 2, .04, F - .05, 0, [0, 0, 1]);
    kit.add(g, box(W, TH, D, m.body, 'x'), W / 2, .08 + TH / 2, D / 2, .02, [0, 0, 1.8]);
    for (let i = 0; i <= n; i++) { const e = i === 0 || i === n; kit.add(g, box(TH, H - .08 - TH * 2, e ? D : F, m.body), TH / 2 + i * (w + TH), .08 + (H - .08) / 2, (e ? D : F) / 2, .08 + .1 * i / n, e ? [i ? 1.4 : -1.4, .2, 0] : [0, 1.8, 0], e ? [0, 0, i ? -.7 : .7] : null); }
    kit.add(g, box(W, TH, D, m.body, 'x'), W / 2, H - TH / 2, D / 2, .22, [0, 1.2, 0], [0, 0, .12]);
    kit.add(g, box(W - .01, H - .09, .005, m.back || m.body), W / 2, .08 + (H - .08) / 2, .004, .26, [0, 0, -.001]);
    screws(kit, g, W + .001, [.08 + TH / 2, H - TH / 2, H - .4], [.08, D * .5, D - .08], .3, 1);
    screws(kit, g, -.001, [.08 + TH / 2, H - TH / 2], [.08, D * .5, D - .08], .3, -1);
    for (let i = 0; i < n; i++) filling(kit, g, m, TH + i * (w + TH), w, H, F, i, .42 + .08 * i / n, y0);
    if (o.doors === 'slide') {
      const c = Math.max(2, Math.round(W / .85)), dw = (W - 2 * TH) / c + .02, dh = H - .08 - TH * 2 - .012;
      for (const y of [.08 + TH + .004, H - TH - .004]) kit.add(g, box(W - 2 * TH, .008, .085, M.brass, 'x'), W / 2, y, D - .045, .76, [0, 0, 1]);
      for (let i = 0; i < c; i++) {
        const d = new T.Group(), mir = c > 2 && i === 1; d.add(box(dw - .02, dh - .02, .01, mir ? M.mirror : m.front)); for (const s of [-1, 1]) { d.add(at(box(.018, dh, .026, m.handle), s * (dw / 2 - .009), 0, 0)); d.add(at(box(dw, .018, .022, m.handle), 0, s * (dh / 2 - .009), 0)); }
        const dir = i < c - 1 ? 1 : -1; kit.add(g, d, TH + (dw - .02) * (i + .5), .08 + TH + dh / 2 + .006, D - (i % 2 ? .062 : .026), .82 + .1 * i / c, [0, .1, 1.6], [0, i % 2 ? .5 : -.5, 0], { x: i % 2 ? 0 : dir * (dw - .06), d: i / c });
      }
    } else if (o.doors === 'hinge') for (let i = 0; i < n; i++) for (const s of [0, 1]) door(kit, g, m, TH / 2 + (w + TH) * (i + .25 + .5 * s), .08 + (H - .08) / 2, (w + TH) / 2, H - .084, D + FT / 2, .8 + .08 * i / n, !s, i / n, -.1);
    if (o.doors === 'none' && o.led) for (let i = 0; i < n; i++) kit.add(g, mesh(rbox(w - .05, .006, .012), M.led, false), TH + i * (w + TH) + w / 2, H - .4 - .012, F - .13, .9, [0, 0, .5]);
    kit.outline.push({ G: g, x: 0, y: 0, z: 0, w: W, h: H, d: D }); kit.light = [W / 2, H - .5, .9]; kit.size = [W, H, D]; kit.set(1, 0); return kit;
  }

  /* ---------- прихожая ---------- */
  function hallway(o) {
    seed = 5; const { W, H, D = .45 } = o, cw = Math.max(.7, W * .48), kit = wardrobe({ ...o, W: cw, H, D, x: W - cw, doors: 'hinge', n: Math.max(1, Math.round(cw / .85)) });
    const g = new T.Group(); kit.group.add(g); const m = { body: M.oak, handle: M.brass, ...o.m }, L = W - cw, n = Math.round(L / .06);
    kit.add(g, box(L, H - .02, .012, m.front), L / 2, H / 2, .007, .1, [0, 1.4, 0]);
    for (let i = 0; i < n; i++) kit.add(g, box(.03, H - .5 - .34 - .02, .022, M.oak), (i + .5) * L / n, .5 + (H - .84) / 2, .024, .2 + .3 * i / n, [0, 1.2, .3]);
    drawer(kit, g, m, L / 2, .25, L - .02, .3, D - .01, .6, 0); kit.add(g, box(L, .03, D, M.oak, 'x'), L / 2, .435, D / 2, .5, [0, 0, 1.4]); kit.add(g, box(L, .03, D, M.oak, 'x'), L / 2, .085, D / 2, .4, [0, 0, 1.4]); kit.add(g, box(TH, .4, D, M.oak), TH / 2, .25, D / 2, .44, [-1, 0, 0]);
    kit.add(g, box(L - .02, .06, D - .06, paint('#dfa196', .95), 'x', .025), L / 2, .48, D / 2, .72, [0, .8, 0]);
    kit.add(g, box(L, .3, .32, m.front, 'x'), L / 2, H - .16, .16, .55, [0, 1, 0]);
    for (let i = 0; i < 4; i++) { const h = cyl(.012, .07, M.brass, .017); h.rotation.x = Math.PI / 2; kit.add(g, h, L * (i + .7) / 4.4, 1.66, .07, .8 + i * .01, [0, 0, .6]); }
    const c = shirt('#2c4668', .95); c.rotation.y = -Math.PI / 2; kit.add(g, c, L * 1.7 / 4.4, 1.665, .115, .9, [0, .3, .8]); const c2 = shirt('#f4d77a', .8); c2.rotation.y = -Math.PI / 2; kit.add(g, c2, L * 2.7 / 4.4, 1.665, .15, .93, [0, .3, .8]);
    kit.size = [W, H, D]; kit.light = [W / 2, 1.9, .9]; kit.set(1, 0); return kit;
  }

  /* ---------- студия: рендер, свет, отражения ---------- */
  function studio(cv) {
    const mobile = matchMedia('(max-width:760px)').matches;
    const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.16;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 60);
    const es = new T.Scene(), lit = (w, h, d, x, y, z, c, i) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); b.position.set(x, y, z); es.add(b); };
    es.add(new T.Mesh(new T.BoxGeometry(14, 9, 14), new T.MeshBasicMaterial({ color: '#8d8177', side: T.BackSide }))); lit(6, .1, 6, 0, 4.3, 0, '#fff4e2', 3.2); lit(.1, 5, 4, 6.8, .5, 2, '#ffffff', 4); lit(5, 4, .1, 1, .6, 6.8, '#fff1dc', 2.4); lit(.1, 4, 3, -6.8, .5, 0, '#ffd9cc', 1.8);
    const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(es, .035).texture; pm.dispose();
    const sun = new T.DirectionalLight('#fff0d8', 2.5); sun.position.set(6.2, 6.8, 6.4); sun.target.position.set(1.6, .8, .8); sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); sun.shadow.normalBias = .018; sun.shadow.radius = 5; scene.add(sun, sun.target);
    const glow = new T.PointLight('#ffd9a0', 0, 3.2, 1.6); scene.add(glow);
    const dim = k => { sun.intensity = 2.5 * k; for (const m of all) m.envMapIntensity = (m === cache.mirror ? 1.9 : .66) * k; };
    dim(1);
    return { r, scene, cam, sun, glow, dim, resize(w, h) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
  }
  return { T, M, clamp, smooth, rbox, box, cyl, at, mesh, paint, colorMat, glowTex, canvas, room, kitchen, wardrobe, hallway, studio };
})();
