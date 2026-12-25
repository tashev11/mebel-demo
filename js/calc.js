/* Калькулятор: одни и те же параметры строят 3D-модель и считают цену. */
{
  const $ = id => document.getElementById(id), f = $('calc-form'), cv = $('calc-scene'), rub = n => Math.round(n).toLocaleString('ru-RU') + '\u00a0₽', KEY = 'mebel-calc-1';
  const r = CFG.rates, opt = (name, items, v) => Object.entries(items).map(([k, x]) => `<label class="chip"><input type="radio" id="${name}-${k}" name="${name}" value="${k}"${k === v ? ' checked' : ''}><span>${x.name || x}</span></label>`).join('');
  $('f-facade').innerHTML = opt('facade', CFG.facades, 'enamel'); $('f-top').innerHTML = opt('top', CFG.tops, 'quartz'); $('f-hard').innerHTML = opt('hard', CFG.hardware, 'soft'); $('f-city').innerHTML = opt('city', CFG.cities, 'chelny');
  $('f-color').innerHTML = CFG.colors.map(c => `<label class="sw" title="${c.name}"><input type="radio" id="color-${c.id}" name="color" value="${c.id}"${c.id === 'cherry' ? ' checked' : ''}><i style="background:${c.hex}"></i><span>${c.name}</span></label>`).join('');
  const RANGES = { A: { straight: [1.8, 5, 3], corner: [2.2, 4.6, 3.4], u: [2.6, 4.6, 3.4] } };

  const read = () => { const d = Object.fromEntries(new FormData(f)); for (const k of ['A', 'B', 'C', 'W', 'H']) d[k] = +d[k]; for (const k of ['tall', 'led', 'splash']) d[k] = !!d[k]; return d; };
  const set = o => { for (const [k, v] of Object.entries(o)) { const e = f.elements[k]; if (!e) continue; if (e instanceof RadioNodeList) { if ([...e].some(q => q.value === String(v))) e.value = v; } else if (e.type === 'checkbox') e.checked = !!v; else e.value = v; } };

  function price(s) {
    const L = [], add = (n, v) => v > 0 && L.push([n, v]), F = CFG.facades[s.facade].price, Hw = CFG.hardware[s.hard].price;
    if (s.type === 'kitchen') {
      const c = s.layout !== 'straight', u = s.layout === 'u', low = s.A + (c ? s.B - .6 : 0) + (u ? s.C - .6 : 0), tall = s.tall ? 1 : 0, base = Math.max(.6, low - tall * .6), up = s.up === 'none' ? 0 : Math.max(0, s.A - (u ? 0 : tall * .6)), hh = s.up === 'high' ? 1 : .7;
      add('Корпуса', base * r.lower + up * (s.up === 'high' ? r.upperHigh : r.upper) + tall * r.tall);
      add('Фасады', (base * .74 + up * hh + tall * 1.4) * F); add('Столешница', base * CFG.tops[s.top].price);
      add('Фурнитура', (Math.round(base / .6) + Math.round(up / .6) + tall * 2) * Hw); if (s.splash) add('Стеновая панель', up * r.splash || s.A * r.splash); if (s.led && up) add('Подсветка', up * r.led);
    } else {
      const area = s.W * s.H, open = s.type === 'closet', fr = open ? 0 : s.type === 'hall' ? area * .62 : area, n = Math.max(1, Math.round(s.W / .82));
      add('Корпус и наполнение', area * r.body * (open ? 1.25 : 1.1)); add('Фасады', fr * F); add('Фурнитура', n * Hw * 1.6); if (s.type === 'wardrobe' && s.doors === 'slide') add('Раздвижная система', s.W * r.slide); if (s.led && s.type !== 'hall') add('Подсветка', s.W * r.led);
    }
    const sum = L.reduce((a, x) => a + x[1], 0); add('Сборка и установка', sum * r.install); add('Доставка: ' + CFG.cities[s.city].name, CFG.cities[s.city].delivery);
    return { L, total: L.reduce((a, x) => a + x[1], 0) };
  }
  const M1 = x => x.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' м';
  const NAMES = { kitchen: { straight: 'Прямая кухня', corner: 'Угловая кухня', u: 'П-образная кухня' }, wardrobe: 'Шкаф', closet: 'Гардеробная', hall: 'Прихожая' };
  function describe(s) {
    const k = s.type === 'kitchen', dim = k ? [s.A, ...(s.layout !== 'straight' ? [s.B] : []), ...(s.layout === 'u' ? [s.C] : [])].map(M1).join(' × ') : `${M1(s.W)} × ${M1(s.H)}`;
    const o = [k ? NAMES.kitchen[s.layout] : NAMES[s.type], dim]; if (s.type !== 'closet') o.push(`фасады ${CFG.facades[s.facade].name}, ${CFG.colors.find(c => c.id === s.color).name.toLowerCase()}`);
    if (k) o.push('столешница: ' + CFG.tops[s.top].name.toLowerCase()); o.push('фурнитура: ' + CFG.hardware[s.hard].name.toLowerCase()); return o.join(', ');
  }

  /* ---- модель ---- */
  let st, kit, rm, az = .62, el = .3, b = 1, anim = 0, on = false, need = true, sig = '';
  const { T, M, clamp, smooth } = MEB;
  try { st = MEB.studio(cv); } catch (e) { cv.closest('.view').classList.add('nogl'); }
  function build(s, animate) {
    if (!st) return;
    const front = MEB.colorMat(CFG.colors.find(c => c.id === s.color)), top = { hpl: M.hpl, wood: M.oak, quartz: M.stone }[s.top], hi = 2.7; let w, d, win;
    if (kit) kit.dispose(); if (rm) { rm.traverse(o => o.geometry && o.geometry.dispose()); rm.removeFromParent(); }
    if (s.type === 'kitchen') {
      const c = s.layout !== 'straight'; w = s.A + (s.layout === 'u' ? .06 : .4); d = c ? Math.max(s.B, s.layout === 'u' ? s.C : 0) + .6 : 2; if (c && s.B >= 1.6) win = [.7, Math.min(1.7, s.B - (s.layout === 'u' && s.tall ? .7 : .15)), 1.05, 2.15]; if (win && win[1] - win[0] < .5) win = null;
      kit = MEB.kitchen({ ...s, m: { front, top } });
    } else { w = s.W + .5; d = 1.8; const o = { W: s.W, H: s.H, led: s.led, m: { front, inner: M.oak } }; kit = s.type === 'hall' ? MEB.hallway(o) : MEB.wardrobe({ ...o, doors: s.type === 'closet' ? 'none' : s.doors }); }
    rm = MEB.room({ w, d, h: hi, win }); st.scene.add(rm, kit.group); kit.box = [w, hi, d]; st.sun.target.position.set(w / 2, .8, d / 3); st.sun.position.set(w / 2 + 4.6, 6.8, 6.6);
    st.glow.position.set(...kit.light); st.glow.intensity = s.led && (s.type === 'kitchen' || s.type === 'closet') ? 1.6 : 0; b = animate ? 0 : 1; anim = animate ? performance.now() : 0; kit.set(b); need = true;
  }
  let open = 0, openT = 0;
  function render(now) {
    requestAnimationFrame(render); if (!on || !kit || document.hidden) return;
    if (anim) { b = clamp((now - anim) / 1900); if (b >= 1) anim = 0; need = true; }
    if (Math.abs(openT - open) > .001) { open += (openT - open) * .07; need = true; } if (!need) return; need = false; kit.set(b, open); shot();
  }
  function shot() {
    const [w, h, d] = kit.box, asp = st.cam.aspect, R = Math.hypot(w, h, d) / 2, fov = 28 * Math.PI / 360, dist = R / Math.sin(Math.atan(Math.tan(fov) * Math.min(1, asp * .92))) * .87, c = [w / 2, h * .38, d * .42];
    st.cam.position.set(c[0] + Math.sin(az) * Math.cos(el) * dist, c[1] + Math.sin(el) * dist, c[2] + Math.cos(az) * Math.cos(el) * dist); st.cam.lookAt(...c); st.r.render(st.scene, st.cam);
  }
  if (st) {
    new ResizeObserver(() => { st.resize(cv.clientWidth, cv.clientHeight); need = true; if (kit && on) shot(); }).observe(cv); new IntersectionObserver(e => { on = e[0].isIntersecting; need = true; }, { rootMargin: '100px' }).observe(cv);
    let q = null; cv.addEventListener('pointerdown', e => { q = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!q) return; az = clamp(az - (e.clientX - q[0]) * .006, -.35, 1.35); if (e.pointerType === 'mouse') el = clamp(el + (e.clientY - q[1]) * .004, .04, 1.1); q = [e.clientX, e.clientY]; need = true; });
    for (const x of ['pointerup', 'pointercancel']) cv.addEventListener(x, () => q = null);
    cv.addEventListener('keydown', e => { const k = { ArrowLeft: .12, ArrowRight: -.12 }[e.key]; if (k) { e.preventDefault(); az = clamp(az + k, -.35, 1.35); need = true; } });
    $('open-doors').addEventListener('click', e => { openT = openT ? 0 : 1; e.currentTarget.setAttribute('aria-pressed', !!openT); e.currentTarget.textContent = openT ? 'Закрыть' : 'Открыть дверцы'; }); requestAnimationFrame(render);
  }

  function update(animate) {
    let s = read(); if (s.type === 'kitchen') { const [a, z] = RANGES.A[s.layout]; f.elements.A.min = a; f.elements.A.max = z; s = read(); }
    f.querySelectorAll('[data-for]').forEach(e => { const on = e.dataset.for.split(' ').some(t => t === s.type || t === s.type + '-' + s.layout); e.hidden = !on; });
    for (const k of ['A', 'B', 'C', 'W', 'H']) { const e = f.elements[k]; $('o-' + k).textContent = M1(s[k]); e.style.setProperty('--v', (e.value - e.min) / (e.max - e.min) * 100 + '%'); }
    const { L, total } = price(s), lo = Math.round(total * (1 - r.spread) / 1000) * 1000, hi = Math.round(total * (1 + r.spread) / 1000) * 1000, mx = Math.max(...L.map(x => x[1]));
    $('sum2').textContent = $('sum').textContent = `${lo.toLocaleString('ru-RU')} – ${rub(hi)}`; $('what').textContent = describe(s);
    $('bars').innerHTML = L.map(([n, v]) => `<li><span>${n}</span><b>${rub(Math.round(v / 100) * 100)}</b><i style="width:${(v / mx * 100).toFixed(1)}%"></i></li>`).join('');
    window.CALC_TEXT = `${describe(s)}. Ориентир: ${lo.toLocaleString('ru-RU')} – ${rub(hi)}`; const n = JSON.stringify({ ...s, city: 0, facade: 0, hard: 0, splash: 0 }); if (n !== sig) { sig = n; build(s, animate); }
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return s;
  }
  f.addEventListener('input', e => update(e.target.type !== 'range')); f.addEventListener('submit', e => e.preventDefault());
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) set(s); } catch (e) {} update(false);
  let seen = still; new IntersectionObserver((e, o) => { if (e[0].isIntersecting && !seen) { seen = true; o.disconnect(); if (kit) { b = 0; anim = performance.now(); } } }, { threshold: .35 }).observe(cv);
  document.querySelectorAll('[data-preset]').forEach(a => a.addEventListener('click', () => { set(JSON.parse(a.dataset.preset)); update(!still); }));
  $('to-form').addEventListener('click', () => { $('comment').value = window.CALC_TEXT; const c = f.elements.city.value; document.querySelector(`#order [name=ocity][value="${CFG.cities[c].name}"]`).checked = true; });
  window.CALC = { set, update, price, read, get st() { return st; }, get kit() { return kit; }, shot, view: (a, e) => { az = a; el = e; } };
}
