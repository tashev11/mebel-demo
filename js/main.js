/* Контакты из config.js и форма заявки. */
{
  const $ = id => document.getElementById(id), tel = 'tel:' + CFG.phone.replace(/[^\d+]/g, '');
  document.querySelectorAll('[data-brand]').forEach(e => e.textContent = CFG.brand);
  document.querySelectorAll('[data-phone]').forEach(e => { e.textContent = CFG.phone; e.href = tel; });
  document.querySelectorAll('[data-tg]').forEach(e => CFG.telegram ? e.href = CFG.telegram : e.remove());
  const f = $('order'), msg = $('msg'), out = $('ready'), err = (id, t) => { const e = $(id), n = $(id + '-err'); n.textContent = t; e.setAttribute('aria-invalid', !!t); return t ? e : null; };
  f.addEventListener('submit', async ev => {
    ev.preventDefault(); const d = Object.fromEntries(new FormData(f)), digits = d.phone.replace(/\D/g, '');
    const bad = [err('name', d.name.trim() ? '' : 'Напишите, как к вам обращаться'), err('phone', digits.length >= 10 && digits.length <= 12 ? '' : 'Нужен номер из 10–11 цифр'), err('agree', d.agree ? '' : 'Без согласия мы не можем принять заявку')].filter(Boolean);
    if (bad.length) return bad[0].focus();
    const text = `Заявка на замер\nИмя: ${d.name}\nТелефон: ${d.phone}\nГород: ${d.ocity}\n${d.comment ? 'Что нужно: ' + d.comment : ''}`.trim(), btn = f.querySelector('[type=submit]');
    if (!CFG.formEndpoint) { $('ready-text').textContent = text; out.hidden = false; msg.textContent = 'Отправка на сайте ещё не подключена. Скопируйте заявку и передайте её по телефону.'; return; }
    btn.disabled = true; msg.textContent = 'Отправляем…';
    try { const r = await fetch(CFG.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); if (!r.ok) throw 0; f.reset(); msg.textContent = 'Заявка отправлена. Перезвоним, чтобы договориться о времени замера.'; }
    catch (e) { msg.textContent = `Не получилось отправить. Попробуйте ещё раз или позвоните: ${CFG.phone}`; } btn.disabled = false;
  });
  $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('ready-text').textContent); $('copy').textContent = 'Скопировано'; } catch (e) { getSelection().selectAllChildren($('ready-text')); } });
}
