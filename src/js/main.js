const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', b === on));
/* With a mouse, things open on hover; a tap or key press always works */
const onHover = (el, fn) => {
  let wait;
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') wait = setTimeout(fn, 90); });
  el.addEventListener('pointerleave', () => clearTimeout(wait));
};

/* ---------- Header ---------- */
{
  const nav = $('.nav'), menu = $('#menu'), toggle = $('.nav-toggle'), mega = $('.has-mega'), megaBtn = $('.mega-btn'), wide = matchMedia('(min-width: 1021px)');
  const setMenu = on => { menu.classList.toggle('is-open', on); document.documentElement.classList.toggle('menu-open', on); toggle.setAttribute('aria-expanded', on); toggle.textContent = on ? 'Close' : 'Menu'; };
  const setMega = on => { mega.classList.toggle('open', on); megaBtn.setAttribute('aria-expanded', on); };
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  let wait;
  megaBtn.addEventListener('click', () => { clearTimeout(wait); setMega(!mega.classList.contains('open')); });
  wide.addEventListener('change', () => { setMenu(false); setMega(false); });
  const later = (on, ms) => e => { if (e.pointerType === 'mouse' && wide.matches) { clearTimeout(wait); wait = setTimeout(() => { if (on || !mega.querySelector(':focus-visible')) setMega(on); }, ms); } };
  mega.addEventListener('pointerenter', later(true, 90)); mega.addEventListener('pointerleave', later(false, 220));
  mega.addEventListener('focusout', e => { if (wide.matches && e.relatedTarget && !mega.contains(e.relatedTarget)) setMega(false); });
  document.addEventListener('pointerdown', e => { if (wide.matches && !mega.contains(e.target)) setMega(false); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (mega.classList.contains('open') && wide.matches) { setMega(false); megaBtn.focus(); }
    else if (menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
  const stick = () => nav.classList.toggle('stuck', scrollY > 24);
  addEventListener('scroll', stick, { passive: true }); stick();
}

/* ---------- What is your building telling you ---------- */
{
  const tells = $$('.tell'), wide = matchMedia('(min-width: 901px)');
  const open = (t, on = true) => tells.forEach(x => { const yes = x === t && on; x.classList.toggle('on', yes); $('button', x).setAttribute('aria-expanded', yes); });
  tells.forEach(t => {
    const b = $('button', t);
    b.addEventListener('click', () => open(t, wide.matches || !t.classList.contains('on')));
    onHover(b, () => { if (wide.matches) open(t); });
  });
  wide.addEventListener('change', () => { if (wide.matches && !tells.some(t => t.classList.contains('on'))) open(tells[0]); });
}

/* ---------- Choose a button, see its photo ---------- */
$$('[data-pick]').forEach(g => {
  const tabs = $$('button[data-i]', g), links = $$('a[data-i]', g), parts = $$('[data-p]', g);
  const show = i => { parts.forEach(p => p.classList.toggle('on', +p.dataset.p === i)); tabs.forEach((t, n) => t.setAttribute('aria-pressed', n === i)); links.forEach((x, n) => x.classList.toggle('on', n === i)); };
  tabs.forEach((b, i) => { b.addEventListener('click', () => show(i)); onHover(b, () => show(i)); });
  /* in a list of links the photo follows the pointer; a click still opens the page */
  links.forEach((a, i) => { onHover(a, () => show(i)); a.addEventListener('focus', () => show(i)); });
});

/* ---------- Ticked signs travel to the contact form ---------- */
$$('.signs').forEach(box => {
  const btn = $('.btn', box), plain = btn.textContent, base = btn.getAttribute('href');
  const update = () => {
    const on = $$('input:checked', box).map(i => i.value);
    btn.textContent = on.length ? `Send ${on.length === 1 ? 'this' : 'these ' + on.length} in an enquiry` : plain;
    btn.href = base + (on.length ? '&note=' + encodeURIComponent(on.join('\n')) : '');
  };
  box.addEventListener('change', update); update();
});

/* ---------- Plant drawing ---------- */
if ($('#rooms')) {
  $('#rooms').innerHTML = [0, 1, 2, 3, 4].map(f => { const y = 122 + f * 61.6; return `<path d="M588 ${y + 14}H300M574 ${y + 26}H300"/>` + [290, 390, 490].map(x => `<rect x="${x}" y="${y + 9}" width="46" height="21"/><path d="M${x + 8} ${y + 38}v7M${x + 23} ${y + 38}v11M${x + 38} ${y + 38}v7"/>`).join(''); }).join('');
  const says = {
    control: 'Reads the whole plant and decides what should run: how many chillers, which pumps, and how fast the fans turn.',
    towers: 'Release the building’s heat to the outside air. The system can slow the fans when less heat needs to go.',
    cpump: 'Carries warm water from the chillers up to the towers, and cooled water back down.',
    chiller: 'Make the cold water. Running the right number at the right load is where much of the saving is found.',
    wpump: 'Sends chilled water up through the building. Its speed can follow demand instead of staying at full.',
    rooms: 'Where the result is felt. As people arrive and the sun moves, cooling demand changes and the plant follows.'
  };
  const btns = $$('.parts button'), parts = $$('.part');
  const show = k => { btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.part === k)); parts.forEach(p => p.classList.toggle('on', p.dataset.p === k)); $('#partSay').textContent = says[k]; };
  [...btns, ...parts].forEach(x => { const f = () => show(x.dataset.part || x.dataset.p); x.addEventListener('click', f); onHover(x, f); });
  show('control');
}

/* ---------- Maintenance year: opens on the current month ---------- */
if ($('.months')) {
  const months = $$('.months li'), phases = $$('.phases button'), span = phases.map(b => +b.style.getPropertyValue('--n'));
  const phaseOf = m => span.findIndex((n, i) => m < span.slice(0, i + 1).reduce((a, b) => a + b));
  const setPhase = p => {
    const b = phases[p]; press(phases, b);
    months.forEach((x, m) => x.classList.toggle('on', phaseOf(m) === p));
    $('#phase').innerHTML = `<small>${b.dataset.when}</small><h3>${b.textContent}</h3><p>${b.dataset.say}</p>`;
  };
  phases.forEach((b, i) => { b.addEventListener('click', () => setPhase(i)); onHover(b, () => setPhase(i)); });
  months.forEach((x, m) => { x.addEventListener('click', () => setPhase(phaseOf(m))); onHover(x, () => setPhase(phaseOf(m))); });
  setPhase(phaseOf(new Date().getMonth()));
}

/* ---------- Photo points ---------- */
$$('.pinned').forEach(box => {
  const pins = $$('.pin', box), notes = $$('.shot-note p', box.parentNode);
  pins.forEach((p, i) => { const show = () => { press(pins, p); notes.forEach((n, k) => { n.hidden = k !== i; }); }; p.addEventListener('click', show); onHover(p, show); });
});

/* ---------- Before and after ---------- */
$$('.cmp').forEach(box => {
  const input = $('input', box), say = $('.demo-say', box.closest('.demo'));
  let mine = false;
  const set = n => box.style.setProperty('--cut', n + '%');
  input.addEventListener('input', () => { mine = true; const v = +input.value; set(v); const t = say.dataset[v < 30 ? 'high' : v > 70 ? 'low' : 'mid']; if (say.textContent !== t) say.textContent = t; });
  /* one small nudge when it comes into view, to show that it moves */
  if (!calm) new IntersectionObserver((e, o) => {
    if (!e[0].isIntersecting) return; o.disconnect(); const t0 = performance.now();
    const step = t => { if (mine) return; const p = clamp((t - t0) / 1800, 0, 1); set(50 + Math.sin(p * Math.PI * 2) * 16 * (1 - p * .3)); if (p < 1) requestAnimationFrame(step); else set(50); };
    requestAnimationFrame(step);
  }, { threshold: .5 }).observe(box);
});

/* ---------- Lens over two photos ---------- */
$$('.peer').forEach(box => {
  const stops = $$('.stops button', box.closest('.demo')), at = stops.map(b => [+b.dataset.x, +b.dataset.y]), find = box.dataset.find;
  const now = { x: at[0][0], y: at[0][1] }, goal = { ...now }; let raf = 0;
  const draw = () => { box.style.setProperty('--x', now.x * box.offsetWidth + 'px'); box.style.setProperty('--y', now.y * box.offsetHeight + 'px'); box.style.setProperty('--rad', clamp(box.offsetHeight * .24, 52, 230) + 'px'); };
  const tick = () => { const dx = goal.x - now.x, dy = goal.y - now.y, k = calm ? 1 : .18; now.x += dx * k; now.y += dy * k; draw(); raf = Math.hypot(dx, dy) > .0008 && !calm ? requestAnimationFrame(tick) : 0; };
  const go = (x, y) => {
    goal.x = x; goal.y = y; if (!raf) raf = requestAnimationFrame(tick);
    let near = 0, best = 9; at.forEach(([a, b], i) => { const d = Math.hypot((a - x) * 1.77, b - y); if (d < best) { best = d; near = i; } });
    if (find) { const hit = Math.hypot((at[find][0] - x) * 1.77, at[find][1] - y) < .2; box.classList.toggle('found', hit); if (near == find && !hit) near = 0; }
    if (stops[near].getAttribute('aria-pressed') !== 'true') press(stops, stops[near]);
  };
  const follow = e => { const r = box.getBoundingClientRect(); go(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)); };
  box.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) follow(e); });
  box.addEventListener('pointerdown', follow);
  stops.forEach((b, i) => b.addEventListener('click', () => go(...at[i])));
  new ResizeObserver(draw).observe(box);
});

/* ---------- A temperature for every room ---------- */
if ($('.flat')) {
  const rooms = $$('.flat .room'), out = $('#loadOut'), bar = $('#loadBar');
  const paint = () => {
    let sum = 0;
    rooms.forEach(r => {
      const t = +r.dataset.t, warm = (t - 18) / 10; sum += 28 - t;
      r.style.setProperty('--c', warm < .6 ? '0 113 188' : '229 86 31'); r.style.setProperty('--s', .05 + Math.abs(warm - .6) * .62);
      $('output', r).textContent = t + '°'; const [a, b] = $$('button', r); a.disabled = t <= 18; b.disabled = t >= 28;
    });
    const p = 15 + sum / 40 * 85; bar.style.width = p + '%';
    const w = p < 35 ? 'gently' : p < 62 ? 'moderately' : p < 85 ? 'hard' : 'flat out'; if (out.textContent !== w) out.textContent = w;
  };
  rooms.forEach(r => $$('button', r).forEach((b, i) => b.addEventListener('click', () => { r.dataset.t = clamp(+r.dataset.t + (i ? 1 : -1), 18, 28); paint(); })));
  paint();
}

/* ---------- Heat pump modes ---------- */
if ($('.villa')) { const b = $$('.modes button'); b.forEach(x => { const f = () => { $('.villa').dataset.mode = x.dataset.mode; press(b, x); }; x.addEventListener('click', f); onHover(x, f); }); }

/* ---------- Chillers: choose one ---------- */
if ($('.choose-pic')) {
  const choices = $$('.choice'), machines = $$('.machine');
  choices.forEach((c, i) => $('button', c).addEventListener('click', () => { choices.forEach((x, n) => { x.classList.toggle('on', n === i); $('button', x).setAttribute('aria-expanded', n === i); }); machines.forEach((m, n) => m.classList.toggle('on', n === i)); }));
}

/* ---------- Plant: how much runs at each level of demand ---------- */
const demand = $('#demand');
if (demand) {
  const units = k => $$(`.part[data-p=${k}] path`).slice(-3);
  const set = () => {
    const d = +demand.value, c = clamp(Math.ceil(d / 34), 1, 3);
    $('#demandOut').textContent = d + '%';
    ['chiller', 'towers'].forEach(k => units(k).forEach((p, i) => p.classList.toggle('rest', i >= c)));
    $('#demandSay').textContent = c === 3 ? 'All three chillers and towers run, with the pumps close to full speed.' : c === 2 ? 'Two chillers carry the load and one rests. The pumps slow down to match.' : 'One chiller is enough. Two rest, and the pumps turn slowly.';
  };
  demand.addEventListener('input', set); set();
}

/* ---------- Enquiry form. Posts to api/enquiry.php, which lives on the server ---------- */
const form = $('#enquiry');
if (form) {
  const note = $('#formNote'), q = new URLSearchParams(location.search), service = $('#f-service');
  if ([...service.options].some(o => o.value === q.get('service'))) service.value = q.get('service');
  if (q.get('note')) $('#f-msg').value = q.get('note').slice(0, 1000).split('\n').map(l => '- ' + l).join('\n') + '\n\n';
  const wants = { name: 'Please add your name.', reach: 'Please add a phone number or email so we can reply.', message: 'Please tell us briefly what you need.' };
  const mark = (f, msg) => {
    let e = f.parentNode.querySelector('.err');
    if (!msg) { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); e?.remove(); return; }
    if (!e) { e = document.createElement('span'); e.className = 'err'; e.id = f.id + '-err'; f.after(e); }
    e.textContent = msg; f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', e.id);
  };
  form.addEventListener('input', e => { if (e.target.value.trim()) mark(e.target, ''); });
  const send = $('button[type=submit]', form);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (send.disabled) return;
    const bad = Object.keys(wants).map(n => form.elements[n]).filter(f => { const b = !f.value.trim(); mark(f, b ? wants[f.name] : ''); return b; });
    if (bad.length) { bad[0].focus(); return; }
    const data = Object.fromEntries(new FormData(form));
    send.disabled = true; note.textContent = 'Sending your enquiry…';
    try {
      const r = await fetch('api/enquiry.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(r.status);
      form.reset(); service.dispatchEvent(new Event('change'));
      note.textContent = 'Thank you. Your enquiry has been sent.';
    } catch {
      /* nothing typed is lost: offer the same enquiry as an email */
      const body = `Name: ${data.name}\nContact: ${data.reach}\nService: ${data.service}\n\n${data.message}`, a = document.createElement('a');
      a.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Enquiry: ' + data.service)}&body=${encodeURIComponent(body)}`;
      a.textContent = 'send it by email';
      note.replaceChildren('Your enquiry could not be sent. Please ', a, ' or call us.');
    }
    send.disabled = false;
  });
}

/* ---------- Contact page: photo and quick picks follow the service ---------- */
const reach = $('.reach');
if (reach) {
  const picks = JSON.parse(reach.dataset.picks), sel = $('#f-service'), msg = $('#f-msg'), box = document.createElement('div');
  box.className = 'quick'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Common reasons, tap to add'); sel.closest('.field').after(box);
  const lines = () => msg.value.split('\n');
  const sync = () => $$('button', box).forEach(b => b.setAttribute('aria-pressed', lines().includes('- ' + b.textContent)));
  const swap = first => {
    const [name, list] = picks[sel.value];
    if (!first || new URLSearchParams(location.search).has('service')) { const im = new Image(); im.alt = ''; im.src = `assets/img/${name}.webp`; im.decode().catch(() => {}).then(() => $('.reach-pic img').replaceWith(im)); }
    box.replaceChildren(...list.map(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { const l = '- ' + t, a = lines(); msg.value = a.includes(l) ? a.filter(x => x !== l).join('\n') : (msg.value.trim() ? msg.value.trimEnd() + '\n' : '') + l + '\n'; msg.dispatchEvent(new Event('input', { bubbles: true })); }); return b; }));
    sync();
  };
  sel.addEventListener('change', () => swap(false)); msg.addEventListener('input', sync); swap(true);
}

$('#yr').textContent = new Date().getFullYear();
