/* Скролл-история: готовая кухня → замер → чертёж → сборка → шкаф. */
{
  const { T, M, clamp, smooth, box, cyl, at, mesh, paint, glowTex, canvas } = MEB;
  const sec = document.getElementById('story'), cv = document.getElementById('scene'), labels = document.getElementById('labels');
  const caps = [...sec.querySelectorAll('.cap')], blade = document.getElementById('blade'), stops = [...document.querySelectorAll('#tape a')];
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const END = 7.5, W = 3.6, D = 2.8, H = 2.6;
  const track = (keys, p) => { let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; const [a, x] = keys[i], [b, y] = keys[i + 1], k = smooth((p - a) / (b - a)); return x + (y - x) * k; };
  const RED = new T.MeshBasicMaterial({ color: '#ff2a1f', toneMapped: false }), LINE = new T.MeshBasicMaterial({ color: '#fff4e4', toneMapped: false });

  let st; try { st = MEB.studio(cv); } catch (e) { sec.classList.add('still', 'nogl'); }
  if (st) {
    const { scene, cam } = st;
    scene.add(MEB.room({ w: W, d: D, h: H, win: [.72, 1.72, 1.05, 2.15] }));
    const C = Object.fromEntries(CFG.colors.map(c => [c.id, MEB.colorMat(c)]));
    const kit = MEB.kitchen({ layout: 'corner', A: W, B: 2.1, up: 'std', tall: true, led: true, m: { front: C.cherry, top: M.stone, shelf: C.oak } });
    const ward = MEB.wardrobe({ W: 2.6, H: 2.4, D: .64, x: .5, doors: 'slide', led: false, m: { front: C.milk, inner: C.oak, body: C.oak } });
    ward.set(0); scene.add(kit.group, ward.group);

    /* ---- замер ---- */
    const mg = new T.Group(); scene.add(mg);
    const beam = (m, th = .007) => { const o = new T.Mesh(new T.BoxGeometry(1, 1, 1), m); o.userData.th = th; mg.add(o); return o; };
    const stretch = (o, a, b, k) => { const t = o.userData.th; o.visible = k > .001; for (const [i, x] of ['x', 'y', 'z'].entries()) { const e = a[i] + (b[i] - a[i]) * k; o.position[x] = (a[i] + e) / 2; o.scale[x] = Math.max(t, Math.abs(e - a[i])); } };
    const lv = new T.Group(), eye = [2.45, 1.02, 1.75]; lv.position.set(eye[0], 0, eye[2]); mg.add(lv);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, l = cyl(.011, .98, M.dark, .016); l.position.set(Math.cos(a) * .17, .45, Math.sin(a) * .17); l.rotation.set(Math.sin(a) * -.36, 0, Math.cos(a) * .36); lv.add(l); }
    lv.add(at(cyl(.045, .05, M.dark), 0, .92, 0)); const head = new T.Group(); head.position.y = 1.02; lv.add(head);
    head.add(box(.13, .15, .11, paint('#e23a2e', .4), 'y', .02)); head.add(at(box(.09, .05, .012, M.glass, 'y', .005), 0, .02, -.056)); head.add(at(box(.012, .05, .07, M.glass, 'y', .005), -.066, .02, 0));
    const spark = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#ff4a38', blending: T.AdditiveBlending, transparent: true, depthWrite: false })); spark.scale.setScalar(.42); spark.position.set(-.06, .02, -.06); head.add(spark);
    const halo = canvas(8, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
    const hm = new T.MeshBasicMaterial({ map: halo, color: '#ff2a1f', transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide });
    const hb = new T.Mesh(new T.PlaneGeometry(1, .16), hm), hl = hb.clone(), hv = hb.clone(); hl.rotation.y = Math.PI / 2; hv.rotation.z = Math.PI / 2; mg.add(hb, hl, hv);
    const LH = beam(RED), LL = beam(RED), LV = beam(RED), LF = beam(RED);
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(new Float32Array(27), 3));
    const fan = new T.Mesh(fg, new T.MeshBasicMaterial({ color: '#ff2a1f', transparent: true, opacity: .13, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false, toneMapped: false })); fan.frustumCulled = false; mg.add(fan);
    // рулетка
    const tick = canvas(1024, 32, (g, w, h) => { g.fillStyle = '#ffd23c'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a0c12'; for (let i = 0; i < 100; i++) g.fillRect(i * w / 100, 0, 2, i % 10 ? (i % 5 ? 9 : 15) : 24); });
    const bl = new T.Mesh(new T.BoxGeometry(1, .004, .05), new T.MeshStandardMaterial({ map: tick, roughness: .4, emissive: '#ffd23c', emissiveIntensity: .25 })); bl.castShadow = true; mg.add(bl);
    const cs = new T.Group(); cs.add(box(.13, .12, .07, paint('#e23a2e', .4), 'y', .025)); const cap = cyl(.042, .075, M.dark); cap.rotation.x = Math.PI / 2; cs.add(cap); mg.add(cs);
    // размерные линии
    const dims = [
      { a: [.02, 2.38, .03], b: [W - .02, 2.38, .03], mm: W * 1000, n: 'Стена' },
      { a: [.03, 2.38, .06], b: [.03, 2.38, D - .06], mm: D * 1000, n: 'Глубина' },
      { a: [W - .14, .02, .03], b: [W - .14, H - .02, .03], mm: H * 1000, n: 'Потолок' },
    ].map(d => ({ ...d, l: beam(LINE, .009), e: [0, 1].map(() => { const o = beam(LINE, .009); const y = d.a[1] === d.b[1]; o.scale.set(y ? .012 : .1, y ? .1 : .012, .012); return o; }) }));
    // выводы
    const pins = [{ p: [.02, .55, 1.15], n: 'Вода' }, { p: [2.1, 1.15, .02], n: 'Розетка' }, { p: [1.62, 2.12, .02], n: 'Вентиляция' }].map((q, i) => { const o = new T.Mesh(new T.RingGeometry(.05, .066, 32), new T.MeshBasicMaterial({ color: '#ffd23c', toneMapped: false, transparent: true, side: T.DoubleSide })); o.position.set(...q.p); if (!i) o.rotation.y = Math.PI / 2; const dot = new T.Mesh(new T.CircleGeometry(.022, 20), o.material); o.add(dot); mg.add(o); return { ...q, o }; });

    /* ---- чертёж: рёбра всех шкафов растут одновременно ---- */
    kit.group.updateMatrixWorld(true);
    const edges = [], tags = [];
    kit.outline.forEach((q, i) => {
      const v = (a, b, c) => q.G.localToWorld(new T.Vector3(q.x + a * q.w, q.y + b * q.h, c * q.d));
      for (const [s, e] of [[[0, 0, 0], [1, 0, 0]], [[0, 1, 0], [1, 1, 0]], [[0, 0, 1], [1, 0, 1]], [[0, 1, 1], [1, 1, 1]], [[0, 0, 0], [0, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[0, 0, 1], [0, 1, 1]], [[1, 0, 1], [1, 1, 1]], [[0, 0, 0], [0, 0, 1]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [0, 1, 1]], [[1, 1, 0], [1, 1, 1]]]) edges.push([v(...s), v(...e), i / kit.outline.length]);
      if (q.G === kit.group && q.y < .2 && q.w > .3) tags.push({ p: v(.5, .5, 1), n: Math.round(q.w * 1000) + '' });
    });
    const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), LINE, edges.length), mx = new T.Matrix4(), qi = new T.Quaternion(), ps = new T.Vector3(), sc = new T.Vector3(); im.frustumCulled = false; scene.add(im);
    const draft = (g, th) => { im.visible = g > .001 && th > .0001; if (im.visible) { edges.forEach(([a, b, o], i) => { const k = smooth(g * 1.8 - o * .8); ps.copy(a).lerp(b, k / 2); sc.set(Math.max(th, Math.abs(b.x - a.x) * k), Math.max(th, Math.abs(b.y - a.y) * k), Math.max(th, Math.abs(b.z - a.z) * k)); if (k < .001) sc.setScalar(0); im.setMatrixAt(i, mx.compose(ps, qi, sc)); }); im.instanceMatrix.needsUpdate = true; } };

    /* ---- подписи ---- */
    const mkL = (cls = '') => { const e = document.createElement('span'); e.className = cls; labels.append(e); return e; };
    const dl = dims.map(() => mkL()), pl = pins.map(p => { const e = mkL('pin'); e.textContent = p.n; return e; }), tl = tags.map(t => { const e = mkL('mod'); e.textContent = t.n; return e; }), tp = mkL('tape');
    const v3 = new T.Vector3(); let vw = 1, vh = 1, wide = true;
    const place = (e, p, a) => { e.style.opacity = a; if (a < .01) return; v3.set(...(p.isVector3 ? p.toArray() : p)).project(cam); e.style.transform = `translate(${((v3.x + 1) / 2 * vw).toFixed(1)}px,${((1 - v3.y) / 2 * vh).toFixed(1)}px) translate(-50%,-50%)`; };
    const mm = x => Math.round(x).toLocaleString('ru-RU') + ' мм';

    /* ---- камера ---- */
    const K = [
      [0, 7.0, 3.5, 8.2, 1.75, 1.12, 1.0], [.9, 6.3, 3.1, 8.2, 1.75, 1.15, 1.0], [1.7, 5.0, 2.5, 8.9, 1.75, 1.15, .8], [2.25, 3.6, 2.2, 9.2, 1.8, 1.15, .5], [2.8, 5.6, 3.9, 7.4, 1.7, .95, .8],
      [3.5, 5.6, 3.1, 6.2, 1.7, .8, .8], [4.3, 4.0, 2.4, 7.4, 1.8, 1.2, .5], [5.0, 5.4, 2.2, 6.6, 1.75, 1.1, .6], [5.5, 6.8, 3.2, 7.8, 1.75, 1.15, .9],
      [5.95, 6.2, 2.5, 6.2, 1.85, 1.2, .5], [6.35, 5.6, 2.5, 4.0, 2.4, 1.45, .4], [7.0, 4.1, 1.9, 7.8, 1.8, 1.2, .4], [7.5, 6.3, 2.8, 7.4, 1.8, 1.15, .8]];
    const col = [[0, '#f4d77a'], [.35, '#f4d77a'], [.95, '#4a0e1c'], [2.6, '#4a0e1c'], [3.05, '#f4d77a'], [5.6, '#f4d77a'], [6, '#f2b5a7'], [7.5, '#f2b5a7']].map(([p, c]) => [p, new T.Color(c)]), cc = new T.Color();
    let mxp = 0, myp = 0, sx = 0, sy = 0; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mxp = e.clientX / innerWidth - .5; myp = e.clientY / innerHeight - .5; } }, { passive: true });

    function draw(p, intro, time) {
      const dark = track([[.3, 0], [.9, 1], [2.55, 1], [3.05, 0]].concat([[9, 0]]), p);
      let kb = track([[0, 1], [.22, 1], [.9, 0], [2.5, 0], [3.45, .37], [3.62, .4], [4.4, .6], [4.6, .63], [5.15, 1], [5.72, 1], [6.02, 0], [9, 0]], p);
      if (p < .22) kb = Math.min(kb, intro);
      kit.set(kb, p > 4 ? track([[5.1, 0], [5.35, 1], [5.45, 1], [5.68, 0], [9, 0]], p) : 0); kit.group.visible = kb > .002;
      const wb = track([[5.92, 0], [6.6, .56], [6.72, .58], [7.15, 1], [9, 1]], p); ward.group.visible = wb > .002; if (wb > .002) ward.set(wb, track([[7.15, 0], [7.42, 1], [9, 1]], p));
      st.dim(1 - .84 * dark); st.glow.position.set(...(p > 5.8 ? [1.8, 1.9, 1.3] : kit.light)); st.glow.intensity = p > 5.8 ? .6 * wb : 1.5 * smooth((kb - .9) / .1);

      const m = track([[.75, 0], [1.75, 1], [9, 1]], p), out = 1 - smooth((p - 2.35) / .2); mg.visible = m > .001 && p < 2.6;
      const seg = (a, b) => smooth((m - a) / (b - a));
      if (mg.visible) {
        lv.scale.setScalar(Math.max(.001, seg(0, .14) * out)); head.rotation.y = Math.sin(p * 9) * .12;
        const h = seg(.12, .4) * out, L = eye[1] + .02, vx = 3.3 - 1.75 * seg(.3, .95), vv = seg(.24, .4) * out;
        stretch(LH, [W, L, .012], [0, L, .012], h); stretch(LL, [.012, L, 0], [.012, L, D], seg(.3, .5) * out); stretch(LV, [vx, 0, .012], [vx, H, .012], vv); stretch(LF, [vx, .006, 0], [vx + (eye[0] - vx) * .8, .006, 1.4], 0);
        hb.visible = hl.visible = hv.visible = fan.visible = h > .01; hm.opacity = .55 * out;
        hb.scale.x = Math.max(.001, W * h); hb.position.set(W - W * h / 2, L, .016); const q = seg(.3, .5); hl.scale.x = Math.max(.001, D * q); hl.position.set(.016, L, D * q / 2); hv.scale.x = Math.max(.001, H * vv); hv.position.set(vx, H * vv / 2, .017);
        const f = fg.attributes.position, E = [eye[0] - .06, L, eye[2] - .06]; [E, [W, L, .02], [W - W * h, L, .02], E, [.02, L, 0], [.02, L, D * q], E, [vx, 0, .02], [vx, H * vv, .02]].forEach((a, i) => f.setXYZ(i, ...a)); f.needsUpdate = true;
        const tk = seg(.42, .78) * out, X = .02 + (W - .1) * tk; cs.visible = bl.visible = tk > .003; bl.scale.x = X; bl.position.set(X / 2, .02, .42); tick.repeat.x = X; cs.position.set(X + .05, .062, .42); cs.rotation.z = Math.sin(X * 14) * .03;
        place(tp, [X, .3, .42], tk > .02 ? smooth(tk * 6) * (1 - seg(.86, .96)) : 0); tp.textContent = mm(W * 1000 * tk);
        dims.forEach((d, i) => { const k = seg(.5 + i * .12, .74 + i * .12) * out; stretch(d.l, d.a, d.b, k); d.e.forEach((o, j) => { o.visible = k > (j ? .97 : .01); o.position.set(...(j ? d.b : d.a)); }); place(dl[i], d.a.map((x, j) => x + (d.b[j] - x) * k / 2), smooth(k * 4)); dl[i].textContent = d.n + ' ' + mm(d.mm * k); });
        pins.forEach((q, i) => { const k = seg(.6 + i * .1, .72 + i * .1) * out; q.o.scale.setScalar(Math.max(.001, k * (1 + .12 * Math.sin(time * 4 + i)))); place(pl[i], [q.p[0] + (i ? 0 : .02), q.p[1] - .15, q.p[2]], k); });
      } else for (const e of [...dl, ...pl, tp]) e.style.opacity = 0;
      const g = track([[1.85, 0], [2.5, 1], [9, 1]], p), go = 1 - smooth((p - 3) / .4); draft(p < 3.45 ? g : 0, .0085 * go);
      tags.forEach((t, i) => place(tl[i], t.p, p < 3.2 ? smooth(g * 3 - 1.6 - i * .1) * (1 - smooth((p - 2.65) / .2)) : 0));

      sx += (mxp - sx) * .06; sy += (myp - sy) * .06;
      const k = K.findIndex((q, i) => i === K.length - 2 || p <= K[i + 1][0]), A = K[k], B = K[k + 1], e = smooth((p - A[0]) / (B[0] - A[0])), c = A.map((x, i) => x + (B[i] - x) * e);
      const z = Math.max(wide ? 1 : 1.36, (wide ? 1.42 : 1.02) / cam.aspect), a = sx * -.16 + (1 - intro) * .5, dx = (c[1] - c[4]) * z, dz = (c[3] - c[6]) * z;
      cam.position.set(c[4] + dx * Math.cos(a) + dz * Math.sin(a), c[5] + (c[2] - c[5]) * z + sy * .6, c[6] + dz * Math.cos(a) - dx * Math.sin(a)); cam.lookAt(c[4], c[5], c[6]);
      const ci = col.findIndex((q, i) => i === col.length - 2 || p <= col[i + 1][0]); cc.copy(col[ci][1]).lerp(col[ci + 1][1], clamp((p - col[ci][0]) / (col[ci + 1][0] - col[ci][0])));
      sec.style.setProperty('--stage', '#' + cc.getHexString()); sec.classList.toggle('night', dark > .5);
      st.r.render(scene, cam);
    }
    function captions(p) {
      caps.forEach((c, i) => { const m = i ? i + .1 : 0, lo = i === 0 ? 9 : .5, dd = p - m, a = dd < 0 ? smooth((lo + dd) / .16) : (i === caps.length - 1 ? 1 : smooth(((i ? .46 : .5) - dd) / .16)); c.style.opacity = a; c.style.visibility = a < .02 ? 'hidden' : 'visible'; c.style.transform = `translateY(${((1 - a) * Math.sign(-dd || 1) * 26).toFixed(1)}px)`; });
      blade.style.transform = `scaleX(${p / END})`; stops.forEach((s, i) => s.classList.toggle('on', p >= +s.dataset.p - .3 && (i === stops.length - 1 || p < +stops[i + 1].dataset.p - .3)));
    }
    const size = () => { vw = cv.clientWidth; vh = cv.clientHeight; if (!vw) return; wide = vw > 820; st.resize(vw, vh); if (still) cam.setViewOffset(vw, vh, 0, 0, vw, vh); else wide ? cam.setViewOffset(vw, vh, -vw * .2, -vh * .01, vw, vh) : cam.setViewOffset(vw, vh, 0, vh * .19, vw, vh); dirty = true; };
    let p = 0, dirty = true, on = true, t0 = performance.now(), last = 0;
    const target = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)) * END; };
    window.STORY = { draw, st, go: x => { p = x; draw(x, 1, 0); captions(x); }, off: () => on = false };
    if (still) { sec.classList.add('still'); size(); draw(0, 1, 0); new ResizeObserver(() => { size(); draw(0, 1, 0); }).observe(cv); }
    else {
      size(); p = target(); draw(p, 1, 0); captions(p); new ResizeObserver(() => { size(); draw(p, 1, 0); }).observe(cv);
      new IntersectionObserver(e => on = e[0].isIntersecting).observe(sec);
      const loop = now => {
        requestAnimationFrame(loop); if (!on || document.hidden) return;
        const dt = Math.min(.05, (now - last) / 1000), q = target(), time = (now - t0) / 1000, intro = clamp(.42 + time / 2.6 * .58); last = now;
        const d = q - p; p += d * (1 - Math.exp(-dt * 7)); if (Math.abs(d) < .0004) p = q;
        const live = Math.abs(d) > .0004 || time < 3 || Math.abs(mxp - sx) + Math.abs(myp - sy) > .002 || (p > .8 && p < 2.6);
        if (live || dirty) { draw(p, intro, time); captions(p); dirty = false; }
      };
      requestAnimationFrame(loop);
      stops.forEach(s => s.addEventListener('click', e => { e.preventDefault(); const r = sec.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (+s.dataset.p + .12) / END * (r.height - innerHeight), behavior: 'smooth' }); }));
    }
  }
}
