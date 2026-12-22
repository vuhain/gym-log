'use strict';
/* Food: what was eaten, saved foods and meals, daily targets, the food database and the barcode scanner.
   Loaded before app.js, which supplies $, esc, ui and friends.
   An entry: {t, n, u, q, b:{k,p,c,f}, fid?}. b is per 100 g or ml, or per portion when u is 'x'. q is the amount. */
const MAC = [['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat']], FKEYS = ['k', 'p', 'c', 'f'];
const fold0 = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const ftot = e => { const m = e.u === 'x' ? e.q : e.q / 100, o = {}; for (const k of FKEYS) o[k] = (e.b[k] || 0) * m; return o };
const fsum = l => l.reduce((a, e) => { const t = ftot(e); for (const k of FKEYS) a[k] += t[k]; return a }, { k: 0, p: 0, c: 0, f: 0 });
let fdv = -1, fdc; const byDay = () => { if (fdv !== ver) { fdv = ver; fdc = new Map; for (const [id, e] of Object.entries(S.food)) { const d = sod(e.t); if (!fdc.has(d)) fdc.set(d, []); fdc.get(d).push({ ...e, id }) } for (const l of fdc.values()) l.sort((a, b) => a.t - b.t) } return fdc };
const dayFood = d => byDay().get(d) || [];
const fday = () => ui.fd || sod(Date.now());
const kc = v => nf(v, 0), amt = e => e.u === 'x' ? e.q === 1 ? '1 portion' : nf(e.q, 2) + ' portions' : nf(e.q, 1) + ' ' + e.u;
const macTxt = t => `${kc(t.p)} g protein, ${kc(t.c)} g carbs, ${kc(t.f)} g fat`;
const FTMP = new Map; // foods on screen that are not saved yet
const fget = id => S.foods[id] ? { ...S.foods[id], id } : FTMP.get(id) || BASICS.find(b => b.id === id);

/* ---------- targets ---------- */
const ACT = [['1.2', 'Mostly sitting'], ['1.375', 'Lightly active'], ['1.55', 'Active'], ['1.725', 'Very active']];
const GOAL = [['-500', 'Lose about 0.5 kg a week'], ['-250', 'Lose about 0.25 kg a week'], ['0', 'Keep my weight'], ['250', 'Gain about 0.25 kg a week']];
const latestKg = () => { const b = bodies().find(e => isN(e.w)); return b && conv(b.w, b.u, 'kg') };
/* Mifflin-St Jeor resting energy x activity, plus or minus the goal. Never below resting energy. */
function calcT(o, kg) {
  const age = new Date().getFullYear() - o.by, cm = o.hu === 'in' ? o.h * 2.54 : o.h;
  if (!(o.h > 0) || !(o.by > 0) || !(kg > 0)) return { why: 'Fill in your birth year, height and weight.' };
  if (cm < 120 || cm > 230 || kg < 30 || kg > 300 || age > 100 || age < 0) return { why: 'Check your birth year, height and weight.' };
  if (age < 18) return { why: 'This formula is made for adults. Under 18, ask a doctor or dietitian for a target and type it in.' };
  const m2 = (cm / 100) ** 2, rest = 10 * kg + 6.25 * cm - 5 * age + ({ m: 5, f: -161 }[o.sex] ?? -78);
  let g = +o.goal, note = ''; if (g < 0 && kg / m2 < 18.5) { g = 0; note = 'You’re already light for your height, so this keeps your weight steady.' }
  let k = rest * o.act + g; if (k < rest) { k = rest; note = 'Set to your resting energy, the lowest this will suggest.' }
  k = Math.round(k / 10) * 10; const ref = Math.min(kg, 27 * m2), p = Math.round(ref * (g < 0 ? 2 : 1.8) / 5) * 5, f = Math.round(k * .28 / 9 / 5) * 5;
  return { k, p, f, c: Math.max(0, Math.round((k - 4 * p - 9 * f) / 4 / 5) * 5), note };
}
const target = () => { const o = S.state.food; if (!o) return null; const t = o.mode === 'own' ? o.own : calcT(o, latestKg()); return t?.k > 0 ? t : null };

/* ---------- the Food tab ---------- */
const meter = (v, t) => `<i class="mt0"><i style="width:${t ? Math.min(100, v / t * 100) : 0}%"></i></i>`;
function foodTab() {
  const d = fday(), now = sod(Date.now()), l = dayFood(d), s = fsum(l), t = target(), ws = wkStart(d), days = [...Array(7)].map((_, i) => plus(ws, i)), ks = days.map(x => fsum(dayFood(x)).k), mx = Math.max(t?.k || 0, ...ks, 1);
  const w = [...Array(7)].map((_, i) => dayFood(plus(now, -1 - i))).filter(x => x.length), avg = w.length > 1 && fsum(w.flat()), left = t && Math.round(t.k) - Math.round(s.k);
  return `<div class="in"><h1>Food</h1><section class="card"><div class="row" style="gap:0"><h3>${d === now ? 'Today' : d === plus(now, -1) ? 'Yesterday' : dt(d)}</h3>${ico('l', 'fgo', 'Previous day', plus(d, -1))}<button class="ico" data-a="fgo" data-x="${plus(d, 1)}" aria-label="Next day" ${d >= now ? 'disabled' : ''}>${svg('r')}</button></div>
   <p class="fbig num">${t ? kc(Math.abs(left)) : kc(s.k)} <span>${t ? left < 0 ? 'kcal over' : 'kcal left' : 'kcal'}</span></p>${t ? meter(s.k, t.k) + `<p class="dim num">${kc(s.k)} of ${kc(t.k)} eaten</p>` : '<button class="lnk" style="justify-self:start" data-a="ftarget">Set a daily target</button>'}
   <div class="stats mac">${MAC.map(([k, n]) => `<div><b class="num">${kc(s[k])}<small>${t?.[k] > 0 ? ' / ' + kc(t[k]) : ''} g</small></b>${t?.[k] > 0 ? meter(s[k], t[k]) : ''}<span>${n}</span></div>`).join('')}</div></section>
   ${btn('Add food', 'fadd')}
   ${l.length ? `<section class="sec"><h2>Eaten</h2><div class="grp">${l.map(e => swipe(`<button class="li" data-a="fedit" data-x="${esc(e.id)}"><span class="tx"><b>${esc(e.n)}</b><span class="dim">${e.u === 'x' && e.q === 1 ? '' : amt(e) + ', '}${kc(ftot(e).p)} g protein</span></span><span class="end num"><strong>${kc(ftot(e).k)}</strong></span></button>`, 'fdel', esc(e.id))).join('')}</div></section>` : `<p class="note">Nothing logged ${d === now ? 'yet today' : 'on this day'}.</p>`}
   <section class="card"><div class="fwk">${days.map((x, i) => `<button data-a="fgo" data-x="${x}" ${x > now ? 'disabled' : ''} ${x === d ? 'aria-current="date"' : ''} aria-label="${dt(x)}, ${kc(ks[i])} kcal"><span><i style="height:${ks[i] ? Math.max(4, Math.round(ks[i] / mx * 56)) : 0}px"></i></span>${new Date(x).toLocaleDateString(undefined, { weekday: 'narrow' })}</button>`).join('')}</div>${avg ? `<p class="dim">Average over ${w.length} logged days: ${kc(avg.k / w.length)} kcal, ${kc(avg.p / w.length)} g protein</p>` : ''}</section>
   <section class="grp">${l.length > 1 ? `<button class="li" data-a="fmsave"><span class="tx">Save as a meal</span></button>` : ''}<button class="li" data-a="ftarget"><span class="tx">Daily target</span><span class="end">${t ? kc(t.k) + ' kcal' : 'Not set'}</span></button></section></div>`;
}

/* ---------- adding food ---------- */
let FS = { q: '', st: '', l: [] }; // the last database search
const row = (f, plusOne) => { const meal = f.items, t = meal ? fsum(f.items) : null; if (!S.foods[f.id]) FTMP.set(f.id, f);
  return `<div class="li fd" data-key="${esc(f.id)}"><button class="tx" data-a="fpick" data-x="${esc(f.id)}"><b>${esc(f.n)}</b><span class="dim">${meal ? `Meal, ${pl(meal.length, 'food')}, ${kc(t.k)} kcal` : `${f.br ? esc(f.br) + ', ' : ''}${kc(f.b.k)} kcal ${f.u === 'x' ? 'a portion' : 'per 100 ' + f.u}`}</span></button>${plusOne ? ico('plus', 'fagain', `Add ${f.n}${meal ? '' : ', ' + amt({ ...f, q: f.q || 1 })}`, f.id) : ''}</div>` };
function foodList(s) {
  const words = fold0(s.q).split(/\s+/).filter(Boolean), hit = f => { const h = fold0(f.n + ' ' + (f.br || '')); return words.every(w => h.includes(w)) };
  const mine = Object.entries(S.foods).map(([id, f]) => ({ ...f, id })).filter(hit).sort((a, b) => (b.t || 0) - (a.t || 0));
  if (!words.length) return mine.length ? `<section class="sec"><h2>Recent and saved</h2><div class="grp">${mine.slice(0, 60).map(f => row(f, true)).join('')}</div></section>` : '<p class="note">Search by name in Czech or English, or scan a barcode. What you add appears here next time.</p>';
  const first = w => (a, b) => (fold0(b.n).startsWith(w) || fold0(b.br).startsWith(w)) - (fold0(a.n).startsWith(w) || fold0(a.br).startsWith(w));
  const base = BASICS.filter(b => !S.foods[b.id] && hit(b)).sort(first(words[0])), on = FS.q === s.q.trim(), db = on ? FS.l.filter(f => !S.foods[f.id]) : [];
  return `${mine.length ? `<section class="sec"><h2>Yours</h2><div class="grp">${mine.slice(0, 20).map(f => row(f, true)).join('')}</div></section>` : ''}
   ${base.length ? `<section class="sec"><h2>Common foods</h2><div class="grp">${base.slice(0, 12).map(f => row(f)).join('')}</div></section>` : ''}
   <section class="sec">${db.length || on ? '<h2>Products</h2>' : ''}${db.length ? `<div class="grp">${db.map(f => row(f)).join('')}</div>` : ''}
   ${on && FS.st === 'load' ? '<p class="note" role="status">Searching…</p>' : on && FS.st === 'err' ? `<p class="note">${esc(FS.msg)}</p>` + btn('Try again', 'fsearch', '', 'sec2') : on ? `${db.length ? '' : `<p class="note">No products found${FS.cz ? ' in Czechia' : ''}.</p>`}${FS.cz ? btn('Search all countries', 'fworld', '', 'sec2') : ''}${db.length ? '<p class="note">From Open Food Facts, filled in by volunteers. Compare with the label if a number looks off.</p>' : ''}` : btn('Search products', 'fsearch', '', 'sec2')}</section>`;
}
const listDraw = () => { const s = sh(), e = $('#flist'); if (s?.t === 'fadd' && e) put$(e, foodList(s)) };
const bcalc = b => { const v = 4 * (b.p || 0) + 4 * (b.c || 0) + 9 * (b.f || 0); return Math.round(v) };
const fline = s => { const t = ftot({ ...s, q: s.q || 0 }); return `<p class="fbig num">${kc(t.k)} <span>kcal</span></p><div class="stats mac">${MAC.map(([k, n]) => `<div><b class="num">${nf(t[k])}<small> g</small></b><span>${n}</span></div>`).join('')}</div>` };
const nutr = s => `${fr('Calories', nfld('s:b.k', s.b.k, 'Calories', 'kcal', 'kc'), 'div')}${MAC.map(([k, n]) => fr(n, nfld('s:b.' + k, s.b[k], n, 'g', 'g1'), 'div')).join('')}`;
const nameF = (s, ph) => `<label class="fr"><input class="lft" data-b="s:n" value="${esc(s.n)}" placeholder="${ph}" aria-label="Name" maxlength="80"></label>`;
const FOOD_SHEETS = {
  fadd: s => shell('Add food', `<div class="fsr"><input id="fq" class="srch" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" placeholder="Search food" aria-label="Search food" value="${esc(s.q)}"><button class="ico" data-a="scan" aria-label="Scan a barcode">${svg('scan')}</button></div><div class="two"><button class="btn sec2" data-a="fquick">Quick add</button><button class="btn sec2" data-a="fnew">New food</button></div><div id="flist" class="flist">${foodList(s)}</div>`, rb('Done', 'close'), ''),
  fitem: s => { const am = s.u === 'x' ? [.5, 1, 1.5, 2] : [...new Set([s.srv, 50, 100, 150, 200].filter(v => v > 0))].sort((a, b) => a - b);
    return shell(s.n, `${s.br ? `<p class="note" style="margin-bottom:-16px">${esc(s.br)}</p>` : ''}<section class="card" id="fline">${fline(s)}</section><section class="sec"><div class="grp">${fr('Amount', nfld('s:q', s.q, 'Amount', s.u === 'x' ? s.q === 1 ? 'portion' : 'portions' : s.u, s.u === 'x' ? 'px' : 'gr'), 'div')}${s.eid ? fr('Date', `<input type="date" data-b="s:date" value="${s.date}">`) : ''}</div>${chips(am.map(v => [String(v), nf(v, 2) + (s.u === 'x' ? '' : ' ' + s.u)]), String(s.q), 'famt')}</section>${btn(s.eid ? 'Save' : 'Add', 'fsave')}<div class="grp">${s.id && S.foods[s.id] ? act('Edit nutrition', 'ffix') + act('Remove from saved foods', 'fforget', s.id, 'bad') : s.eid ? '' : act('Edit nutrition', 'ffix')}${s.eid ? act('Delete', 'fdel', s.eid, 'bad') : ''}</div>`, '', 'Back') },
  fquick: s => shell(s.eid ? 'Edit' : 'Quick add', `<div class="grp">${nameF(s, 'Name, optional')}</div><section class="sec"><div class="grp">${nutr(s)}</div><p class="note">Leave calories empty to work them out from protein, carbs and fat.</p></section>${btn(s.eid ? 'Save' : 'Add', 'fqsave')}${s.eid ? `<div class="grp">${act('Delete', 'fdel', s.eid, 'bad')}</div>` : ''}`, '', 'Back'),
  ffood: s => shell(s.id ? 'Edit food' : 'New food', `<div class="grp">${nameF(s, 'Name')}${fr('Nutrition is for', sel('s:u', s.u, [['g', '100 g'], ['ml', '100 ml'], ['x', 'One portion']]))}</div><section class="sec"><div class="grp">${nutr(s)}</div><p class="note">Copy the numbers from the label. Leave calories empty to work them out.</p></section>${s.u === 'x' ? '' : `<div class="grp">${fr('Usual amount', nfld('s:srv', s.srv, 'Usual amount', s.u, 'gr'), 'div')}</div>`}${s.code ? `<p class="note">Barcode ${esc(s.code)}. Scanning it again will find this food.</p>` : ''}`, rb('Save', 'ffsave'), 'Cancel'),
  fmeal: s => { const m = S.foods[s.id]; if (!m) return ''; return shell(m.n, `<section class="card">${fline({ u: 'x', q: 1, b: fsum(m.items) })}</section><div class="grp">${m.items.map(e => `<div class="li"><span class="tx"><b>${esc(e.n)}</b><span class="dim">${amt(e)}</span></span><span class="end num">${kc(ftot(e).k)}</span></div>`).join('')}</div>${btn('Add meal', 'fagain', s.id)}<div class="grp">${act('Delete meal', 'fforget', s.id, 'bad')}</div>`, '', 'Back') },
  fmsave: s => shell('Save as a meal', `<div class="grp">${nameF(s, 'Name, such as Usual breakfast')}</div><div class="grp">${s.l.map((e, i) => fr(esc(e.n) + ' <span class="dim">' + amt(e) + '</span>', sw(`s:l.${i}.on`, e.on))).join('')}</div>`, rb('Save', 'fmsave2'), 'Cancel'),
  ftarget: s => { const kg = latestKg(), w = isN(s.w) ? conv(s.w, s.wu, 'kg') : 0, t = s.mode === 'auto' ? calcT(s, w) : null;
    return shell('Daily target', `${seg([['auto', 'Work it out'], ['own', 'Type my own']], s.mode, 'fmode')}${s.mode === 'own' ? `<section class="sec"><div class="grp">${fr('Calories', nfld('s:own.k', s.own.k, 'Calories', 'kcal', 'kc'), 'div')}${MAC.map(([k, n]) => fr(n, nfld('s:own.' + k, s.own[k], n, 'g', 'g5'), 'div')).join('')}</div><p class="note">Only calories are needed.${bcalc(s.own) ? ` Your protein, carbs and fat add up to ${kc(bcalc(s.own))} kcal.` : ''}</p></section>`
      : `<section class="card" id="ftres">${t.k ? fline({ u: 'x', q: 1, b: t }) + (t.note ? `<p class="dim">${t.note}</p>` : '') : `<p class="dim">${t.why}</p>`}</section><div class="grp">${fr('Weight', nfld('s:w', s.w, 'Weight', s.wu, 'f'), 'div')}${fr('Height', nfld('s:h', s.h, 'Height', s.hu, 'r'), 'div')}${fr('Birth year', `<input inputmode="numeric" maxlength="4" data-b="s:by" value="${s.by || ''}" placeholder="Such as 1995">`)}${fr('Sex', sel('s:sex', s.sex, [['m', 'Male'], ['f', 'Female'], ['n', 'Rather not say']]))}</div><div class="grp">${fr('Day to day', sel('s:act', s.act, ACT))}${fr('Goal', sel('s:goal', s.goal, GOAL))}</div><p class="note">An estimate (Mifflin-St Jeor formula). Count your training in “Day to day”: three or four workouts a week is about Active. It follows your latest weight. If your weight doesn’t move as planned after 2 to 3 weeks, type your own.</p>`}${S.state.food ? `<div class="grp">${act('Remove target', 'ftclear', '', 'bad')}</div>` : ''}`, rb('Save', 'ftsave'), 'Cancel') }
};
/* called when a number changes on the pad */
function foodLive(b) { const s = sh(); if (s?.t === 'fitem' && b === 's:q') $('#fline').innerHTML = fline(s) }

const eatAt = () => ui.fd && ui.fd !== sod(Date.now()) ? onDay(ymd(ui.fd), Date.now()) : Date.now();
const cleanB = b => { const o = {}; for (const k of FKEYS) o[k] = isN(b[k]) ? rd(b[k], 2) : 0; if (!isN(b.k)) o.k = bcalc(b); return o };
const keepFood = (f, q) => { const { id, n, br, u, b, srv, code } = f; put('foods', id, { n, u, b, q, t: Date.now(), ...(br ? { br } : {}), ...(srv ? { srv } : {}), ...(code ? { code } : {}) }) };
function eat(list, msg) { const ids = list.map(() => uid()), t = eatAt(); list.forEach((e, i) => put('food', ids[i], { t: t + i, n: e.n, u: e.u, q: e.q, b: e.b, ...(e.fid ? { fid: e.fid } : {}) })); buzz(); toast(msg, () => { for (const i of ids) put('food', i, null); render() }) }
const FOOD_ACTIONS = {
  fgo(x) { ui.fd = +x === sod(Date.now()) ? 0 : +x; render() },
  fadd() { open({ t: 'fadd', q: '' }) },
  fpick(x) { const f = fget(x); if (!f) return; if (f.items) return open({ t: 'fmeal', id: x }); open({ ...clone(f), t: 'fitem', q: f.q || (f.u === 'x' ? 1 : f.srv || 100) }) },
  fagain(x) { const f = S.foods[x]; if (!f) return; if (f.items) eat(f.items, f.n + ' added'); else eat([{ ...f, q: f.q || (f.u === 'x' ? 1 : f.srv || 100), fid: x }], f.n + ' added'); put('foods', x, { ...f, t: Date.now() }); if (sh()?.t === 'fmeal') ui.sheets = []; render() },
  famt(x) { sh().q = +x; renderSheet() },
  fsave() { const s = sh(); if (!(s.q > 0)) return toast('Enter the amount');
    if (s.eid) { const o = S.food[s.eid]; put('food', s.eid, { ...o, q: s.q, t: onDay(s.date, o.t) }); close(); render(); return }
    keepFood(s, s.q); eat([{ ...s, fid: s.id }], s.n + ' added'); ui.sheets = []; render() },
  fedit(x) { const e = S.food[x]; if (!e) return; if (!e.fid) return open({ ...clone(e), t: 'fquick', eid: x, id: '' }); const f = fget(e.fid); open({ ...clone(e), t: 'fitem', eid: x, id: '', br: f?.br, srv: f?.srv, date: ymd(e.t) }) },
  fdel(x) { if (sh()) { const d = S.food[x]; put('food', x, null); ui.sheets = []; render(); toast('Deleted', () => { put('food', x, d); render() }) } else fold(x, () => del('food', x, 'Deleted')) },
  fquick() { open({ t: 'fquick', n: '', b: { k: '', p: '', c: '', f: '' } }) },
  fqsave() { const s = sh(), b = cleanB(s.b), n = s.n.trim() || 'Quick add'; if (!(b.k > 0)) return toast('Enter calories or protein, carbs and fat'); if (s.eid) { put('food', s.eid, { ...S.food[s.eid], n, b }); close(); render() } else { eat([{ n, u: 'x', q: 1, b }], n + ' added'); ui.sheets = []; render() } },
  fnew() { open({ t: 'ffood', n: sh()?.q?.trim?.() || '', u: 'g', srv: '', b: { k: '', p: '', c: '', f: '' } }) },
  ffix() { const s = clone(sh()); open({ ...s, t: 'ffood' }) },
  ffsave() { const s = sh(), n = s.n.trim(); if (!n) return toast('Give the food a name'); const b = cleanB(s.b); if (!FKEYS.some(k => b[k] > 0)) return toast('Enter the numbers from the label'); if (s.u !== 'x' && (b.k > 950 || b.p + b.c + b.f > 105)) return toast('That’s too much for 100 ' + s.u + '. Check the numbers.');
    const id = s.id || 'f' + uid(), q = s.u === 'x' ? 1 : s.srv > 0 ? s.srv : s.q > 0 && s.id ? s.q : 100, f = { id, n, br: s.br, u: s.u, b, srv: s.u === 'x' ? 0 : s.srv, code: s.code }; keepFood(f, q); close(); if (sh()?.t === 'fitem') close(); A.fpick(id); render() },
  fforget(x) { const d = S.foods[x]; put('foods', x, null); close(); render(); toast(d.n + ' removed', () => { put('foods', x, d); render() }) },
  fmsave() { open({ t: 'fmsave', n: '', l: dayFood(fday()).map(({ n, u, q, b, fid }) => ({ n, u, q, b, ...(fid ? { fid } : {}), on: true })) }) },
  fmsave2() { const s = sh(), n = s.n.trim(), l = s.l.filter(e => e.on).map(({ on, ...e }) => e); if (!n) return toast('Give the meal a name'); if (!l.length) return toast('Choose at least one food'); put('foods', 'm' + uid(), { n, items: l, t: Date.now() }); close(); render(); toast(n + ' saved. Find it under Add food.') },
  ftarget() { const o = S.state.food || {}, c = cfg(), kg = latestKg(); open({ t: 'ftarget', mode: 'auto', sex: 'm', by: '', h: '', hu: len(), act: '1.55', goal: '0', ...clone(o), own: { k: '', p: '', c: '', f: '', ...o.own }, wu: c.u, w: kg ? rd(conv(kg, 'kg', c.u)) : '', w0: kg ? rd(conv(kg, 'kg', c.u)) : '' }) },
  fmode(x) { sh().mode = x; renderSheet() },
  ftsave() { const s = sh(), { mode, sex, by, h, hu, act, goal, own } = s; if (mode === 'own' ? !(own.k > 0) : !calcT(s, isN(s.w) ? conv(s.w, s.wu, 'kg') : 0).k) return toast(mode === 'own' ? 'Enter your calories' : 'Fill in the details first'); put('state', 'food', { mode, sex, by: +by || '', h, hu, act, goal, own }); if (mode === 'auto' && s.w !== s.w0) put('body', uid(), { t: Date.now(), w: s.w, u: s.wu, lu: len() }); close(); render(); toast('Target saved') },
  ftclear() { put('state', 'food', null); close(); render() },
  fsearch() { $('#fq')?.blur(); offSearch(sh().q.trim(), true) }, fworld() { offSearch(sh().q.trim(), false) },
  scan() { scanOpen() }, scanx() { scanClose() }, scango() { const v = $('#scode').value.replace(/\D/g, ''); if (v.length < 8) return toast('Enter the 8 to 14 digits under the bars'); found(v) }
};
document.addEventListener('input', e => { if (e.target.id === 'fq') { sh().q = e.target.value; listDraw() } else if (sh()?.t === 'ftarget' && e.target.dataset.b) setTimeout(() => sh()?.t === 'ftarget' && renderSheet()); else if (sh()?.t === 'ffood' && e.target.dataset.b === 's:u') setTimeout(renderSheet) });
document.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'fq' && e.target.value.trim()) A.fsearch(); if (e.target.id === 'scode') A.scango() });

/* ---------- Open Food Facts: only the search text or barcode is sent ---------- */
const OFFF = 'code,product_name,product_name_cs,product_name_en,brands,nutriments,serving_quantity,quantity,product_quantity_unit,nutrition_data_per';
const num = v => { v = typeof v === 'string' ? parseFloat(v) : v; return isN(v) && v >= 0 ? v : null };
function offItem(p) {
  const m = p?.nutriments || {}, kj = num(m['energy-kj_100g']) ?? num(m.energy_100g), k = num(m['energy-kcal_100g']) ?? (kj == null ? null : kj / 4.184), n = String([p?.product_name_cs, p?.product_name, p?.product_name_en].find(x => x && typeof x === 'string') || '').trim(), code = String(p?.code || '').replace(/\D/g, '');
  const b = { k, p: num(m.proteins_100g) ?? 0, c: num(m.carbohydrates_100g) ?? 0, f: num(m.fat_100g) ?? 0 };
  if (!n || !code || k == null || k > 950 || b.p + b.c + b.f > 105) return null;
  const srv = num(p.serving_quantity), br = (Array.isArray(p.brands) ? p.brands[0] : String(p.brands || '').split(',')[0] || '').replace(/^[a-z]{2}:/, '').trim();
  return { id: 'o' + code, code, n: n.slice(0, 80), br: (br[0]?.toUpperCase() || '') + br.slice(1, 40), u: p.product_quantity_unit === 'ml' || p.nutrition_data_per === '100ml' || /\d\s*(ml|cl|l)\b/i.test(p.quantity || '') ? 'ml' : 'g', srv: srv > 0 && srv < 2000 ? rd(srv) : 0, b: cleanB(b) };
}
const offGet = async url => { const c = new AbortController, t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.status === 404) return null; if (!r.ok) throw { busy: r.status === 429 || r.status >= 500 }; return await r.json() } finally { clearTimeout(t) } };
const offMsg = e => !navigator.onLine ? 'You’re offline. Your saved and common foods still work.' : e?.busy ? 'The food database is busy. Try again in a minute.' : 'Couldn’t reach the food database. Try again.';
async function offSearch(q, cz) {
  if (!q) return; const me = FS = { q, st: 'load', l: cz ? [] : FS.l, cz }; listDraw();
  try {
    const text = q.replace(/[^\p{L}\p{N}\s%,.-]/gu, ' ').trim(), u = new URLSearchParams({ q: text + (cz ? ' countries:"en:czech-republic"' : ''), langs: 'cs,en', page_size: 50, fields: OFFF, ...(cz ? {} : { sort_by: '-unique_scans_n' }) });
    const j = await offGet('https://search.openfoodfacts.org/search?' + u), seen = new Set; if (FS !== me) return;
    me.l = (j?.hits || []).map(offItem).filter(f => f && !seen.has(f.id) && seen.add(f.id)); me.st = 'ok'; if (cz && !me.l.length) return offSearch(q, false);
  } catch (e) { if (FS !== me) return; me.st = 'err'; me.msg = offMsg(e) }
  listDraw();
}

/* ---------- barcode scanner ---------- */
let scn = null, zxP;
const zx = () => zxP ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/zxing_reader.js'; s.onload = () => { ZXingWASM.prepareZXingModule({ overrides: { locateFile: p => 'vendor/' + p }, fireImmediately: true }).then(ok, no) }; s.onerror = no; document.head.append(s) }).catch(e => { zxP = null; throw e });
const scanOff = () => { clearTimeout(scn?.tm); scn?.stream?.getTracks().forEach(t => t.stop()); if (scn) scn.stream = null };
function scanMsg(t) { const e = $('#scan p'); if (e) e.textContent = t }
async function scanOpen() {
  const e = $('#scan'), me = scn = { last: '' }; document.activeElement?.blur?.(); e.innerHTML = `<div class="ct"><button data-a="scanx" aria-label="Close scanner">${svg('x')}</button></div><div class="stage scs"><video playsinline muted autoplay></video><i></i></div><p role="status">Starting the camera</p><div class="scn"><input id="scode" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="Or type the number" aria-label="Barcode number"><button data-a="scango">Find</button></div>`;
  e.inert = false; e.classList.add('on'); await scanCam(me);
}
async function scanCam(me) {
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw 0;
    const [st] = await Promise.all([navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(s => { if (scn !== me || document.hidden) { s.getTracks().forEach(t => t.stop()); return null } me.stream = s; const v = $('#scan video'); v.srcObject = s; v.play().catch(() => {}); return s }), zx()]);
    if (!st || scn !== me) return; scanMsg('Hold the barcode in the frame, about 20 cm away'); scanLoop(me);
  } catch { if (scn !== me) return; scanOff(); scanMsg('The camera isn’t available. Allow it in your iPhone’s settings, or type the number under the bars.') }
}
async function scanLoop(me) {
  if (scn !== me || !me.stream || me.busy) return; const v = $('#scan video');
  if (v?.videoWidth) try {
    const w = v.videoWidth, h = v.videoHeight, cw = Math.round(w * .96), ch = Math.round(Math.min(h, cw * .75)), k = Math.min(1, 1280 / cw), c = me.c ??= document.createElement('canvas'); c.width = cw * k; c.height = ch * k; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(v, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, c.width, c.height);
    const r = (await ZXingWASM.readBarcodes(x.getImageData(0, 0, c.width, c.height), { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 })).find(r => r.isValid), code = r?.text.replace(/\D/g, '');
    if (scn !== me) return; if (code) { if (code === me.last) { buzz(); return found(code) } me.last = code }
  } catch {}
  me.tm = setTimeout(() => scanLoop(me), 150);
}
function scanClose() { scanOff(); scn = null; const e = $('#scan'); e.classList.remove('on'); e.inert = true; setTimeout(() => { if (!scn) e.innerHTML = '' }, 400) }
async function found(code) {
  const me = scn; if (!me || me.busy) return; const c13 = code.length === 12 ? '0' + code : code, mine = Object.entries(S.foods).find(([, f]) => f.code && f.code.padStart(13, '0') === c13.padStart(13, '0'));
  if (mine) { scanClose(); return A.fpick(mine[0]) }
  if (/^2\d{12}$/.test(c13)) { me.last = ''; clearTimeout(me.tm); scanMsg('This is the shop’s own label, so its number isn’t in any database. Close this and search by name.'); me.tm = setTimeout(() => scanLoop(me), 4000); return }
  me.busy = true; clearTimeout(me.tm); scanMsg('Looking up ' + c13);
  try {
    const j = await offGet(`https://world.openfoodfacts.org/api/v2/product/${c13}.json?fields=${OFFF}`), f = offItem(j?.product && { ...j.product, code: c13 }); if (scn !== me) return; scanClose();
    if (f) { FTMP.set(f.id, f); return A.fpick(f.id) }
    const n = j?.product?.product_name_cs || j?.product?.product_name || ''; open({ t: 'ffood', n: String(n).slice(0, 80), u: 'g', srv: '', b: { k: '', p: '', c: '', f: '' }, code: c13 }); toast(n ? 'Its nutrition is missing. Copy it from the label.' : 'Not in the database. Copy it from the label.');
  } catch (e) { if (scn !== me) return; me.busy = false; me.last = ''; scanMsg(offMsg(e)); me.tm = setTimeout(() => scanLoop(me), 4000) }
}
document.addEventListener('visibilitychange', () => { if (!scn) return; if (document.hidden) scanOff(); else scanCam(scn) });

/* ---------- restoring a backup ---------- */
const okB = b => b && typeof b === 'object' && FKEYS.every(k => isN(b[k]) && b[k] >= 0) ? { k: b.k, p: b.p, c: b.c, f: b.f } : null;
const okE = e => { const b = okB(e?.b); return b && typeof e.n === 'string' && ['g', 'ml', 'x'].includes(e.u) && isN(e.q) && e.q >= 0 ? { n: e.n, u: e.u, q: e.q, b, ...(typeof e.fid === 'string' ? { fid: e.fid } : {}) } : null };
function restoreFood(j) {
  let n = 0; const ids = o => Object.entries(o && typeof o === 'object' ? o : {}).filter(([id]) => /^[\w-]{1,80}$/.test(id));
  for (const [id, d] of ids(j.food)) { const e = okE(d); if (e && isN(d.t)) { put('food', id, { t: d.t, ...e }); n++ } }
  for (const [id, d] of ids(j.foods)) { if (typeof d?.n !== 'string') continue; const t = isN(d.t) ? d.t : 0; if (Array.isArray(d.items)) { const l = d.items.map(okE).filter(Boolean); if (l.length) { put('foods', id, { n: d.n, items: l, t }); n++ } continue }
    const e = okE({ ...d, q: isN(d.q) ? d.q : 100 }); if (e) { put('foods', id, { ...e, t, ...(typeof d.br === 'string' ? { br: d.br } : {}), ...(isN(d.srv) ? { srv: d.srv } : {}), ...(/^\d{8,14}$/.test(d.code) ? { code: d.code } : {}) }); n++ } }
  const o = j.state?.food; if (o && ['auto', 'own'].includes(o.mode)) { const v = x => isN(x) ? x : '', w = o.own || {}; put('state', 'food', { mode: o.mode, sex: ['m', 'f', 'n'].includes(o.sex) ? o.sex : 'n', by: v(o.by), h: v(o.h), hu: o.hu === 'in' ? 'in' : 'cm', act: ACT.some(a => a[0] === o.act) ? o.act : '1.55', goal: GOAL.some(a => a[0] === o.goal) ? o.goal : '0', own: { k: v(w.k), p: v(w.p), c: v(w.c), f: v(w.f) } }) }
  return n;
}
