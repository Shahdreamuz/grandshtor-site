(() => {
  const C = JSON.parse(document.getElementById('cfg').textContent);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calc = $('#hisob'), pop = $('#pop');
  let rates = C.rates, style = 'hitech', w = 3, step = 1, sent = false, typing = false;
  const f = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };

  let visit = store.get('grandshtor-visit');
  if (!visit) { visit = 'v-' + Date.now() + '-' + Math.random().toString(36).slice(2); store.set('grandshtor-visit', visit); }
  const tracked = new Set();
  const track = (event) => { if (tracked.has(event)) return; tracked.add(event); fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event, session: visit }), keepalive: true }).catch(() => {}); };

  const wT = () => C.lang === 'uz' || C.lang === 'ru' ? String(w).replace('.', ',') : String(w);
  function draw() {
    $$('[data-w]').forEach((e) => { e.textContent = wT(); });
    $$('[data-rate]').forEach((e) => { e.textContent = f(rates[e.dataset.rate]); });
    $$('[data-q]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.q) === w)));
    $('.ap').textContent = C.approx.replace('%s', C.names[style]);
    $('#total').textContent = f(rates[style] * w);
    $('#rateT').textContent = f(rates[style]);
    const p = $('.pic'); p.src = '/img/' + C.img[style] + '.webp'; p.alt = C.alts[style]; p.style.objectPosition = C.pos[style];
  }
  function go(n) {
    step = n; calc.dataset.step = n;
    $$('[data-pane]').forEach((p) => { p.hidden = Number(p.dataset.pane) !== n; });
    draw();
    if (n === 3) track('lead_open');
    $('[data-pane="' + n + '"] h2').focus({ preventScroll: true });
    if (calc.getBoundingClientRect().top < 0 || innerWidth < 720) calc.scrollIntoView({ block: 'start' });
  }
  const set = (v) => { w = Math.min(12, Math.max(1, Math.round(v * 10) / 10)); draw(); };
  $$('.card').forEach((b) => b.addEventListener('click', () => { style = b.dataset.style; track('calculator_use'); go(2); }));
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.go))));
  $$('[data-d]').forEach((b) => b.addEventListener('click', () => set(w + Number(b.dataset.d))));
  $$('[data-q]').forEach((b) => b.addEventListener('click', () => set(Number(b.dataset.q))));

  const nine = (v) => { let d = v.replace(/\D/g, ''); if (d.startsWith('998')) d = d.slice(3); if (d.length > 9 && d.startsWith('998')) d = d.slice(3); return d.slice(0, 9); };
  const mask = (v) => { const d = nine(v); return '+998 ' + [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' '); };
  $$('.lead').forEach((form) => {
    const tel = $('.tel', form), err = $('.err', form), btn = $('.btn', form), label = btn.textContent, ok = form.nextElementSibling;
    const show = (t) => { err.textContent = t; err.hidden = !t; };
    tel.addEventListener('input', () => { tel.value = mask(tel.value); typing = nine(tel.value).length > 0; tel.removeAttribute('aria-invalid'); show(''); });
    async function send(kind) {
      if (btn.disabled) return;
      if (nine(tel.value).length !== 9) { tel.setAttribute('aria-invalid', 'true'); show(C.err); tel.focus(); return; }
      btn.disabled = true; btn.textContent = C.sending; show('');
      const unknown = kind !== 'price';
      try {
        const r = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: C.lead[kind], phone: mask(tel.value), website: form.elements.website.value, style, width: unknown ? null : w, unknownWidth: unknown, session: visit }) });
        if (!r.ok) throw new Error(r.status);
        sent = true; form.hidden = true; ok.hidden = false;
        $('p', ok).textContent = C['d_' + kind].replace('%s', C.names[style]).replace('%w', wT()).replace('%t', f(rates[style] * w));
        ok.focus();
      } catch { show(C.fail); }
      btn.disabled = false; btn.textContent = label;
    }
    form.addEventListener('submit', (e) => { e.preventDefault(); send(form.dataset.kind); });
    $('.nosize', form)?.addEventListener('click', () => { track('unknown_width'); send('help'); });
  });

  // Yordam oynasi: bir tashrifda bir marta, narx bosqichida yoki raqam yozilayotganda chiqmaydi
  $('.px').addEventListener('click', () => pop.close());
  pop.addEventListener('click', (e) => { if (e.target === pop) pop.close(); });
  if (!store.get('grandshtor-pop')) setTimeout(() => { if (sent || typing || step === 3 || pop.open) return; store.set('grandshtor-pop', '1'); pop.showModal(); }, 25000);

  $$('a[href^="tel:"]').forEach((a) => a.addEventListener('click', () => track('call_click')));
  $$('a[href^="https://t.me/+"]').forEach((a) => a.addEventListener('click', () => track('telegram_click')));
  // Admin paneldagi narxlar "test" belgisi olib tashlangandan keyin ishlaydi
  fetch('/api/settings').then((r) => r.json()).then((s) => { if (s && s.demo === false && s.rates) { rates = { ...rates, ...s.rates }; draw(); } }).catch(() => {});
  draw(); track('page_view');
})();
