'use strict';
/* Progress photos. Kept in this phone's IndexedDB, never uploaded. Loaded before app.js, which supplies $, esc, ui and friends. */
const POSES = [['front', 'Front'], ['side', 'Side'], ['back', 'Back']];
let PH = [];            // newest first: {id, t, pose, url} where url is the small picture
const FULL = new Map(); // id -> object URL of the large picture, loaded only while needed
let dbP;
const pdb = () => dbP ??= new Promise((ok, no) => {
  const r = indexedDB.open('gymlog-photos', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('meta', { keyPath: 'id' }); r.result.createObjectStore('full') };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { dbP = null; no(r.error) };
});
const ptx = async (mode, fn) => {
  const d = await pdb();
  return new Promise((ok, no) => { const t = d.transaction(['meta', 'full'], mode), r = fn(t.objectStore('meta'), t.objectStore('full')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error) });
};
const jpg = b => new Blob([b], { type: 'image/jpeg' });
const sortPh = () => PH.sort((a, b) => b.t - a.t);
async function loadPhotos() {
  try { PH = (await ptx('readonly', m => m.getAll())).map(p => ({ id: p.id, t: p.t, pose: p.pose, url: URL.createObjectURL(jpg(p.thumb)) })); sortPh(); if (PH.length) softRender() } catch {}
}
function shrink(src, w, h, max) {
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? b.arrayBuffer().then(ok, no) : no(), 'image/jpeg', .85));
}
async function storePhoto(src, w, h, t, pose, id = uid(), keep) {
  const full = keep || await shrink(src, w, h, 1600), thumb = await shrink(src, w, h, 420);
  await ptx('readwrite', (m, f) => { m.put({ id, t, pose, thumb }); f.put(full, id) });
  PH = PH.filter(p => p.id !== id); PH.push({ id, t, pose, url: URL.createObjectURL(jpg(thumb)) }); sortPh(); return id;
}
const decode = blob => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => ok(i); i.onerror = () => { URL.revokeObjectURL(u); no() }; i.src = u });
const fullBuf = id => ptx('readonly', (m, f) => f.get(id));
async function wantFull(ids) {
  for (const id of ids) if (id && !FULL.has(id)) {
    FULL.set(id, ''); try { const b = await fullBuf(id); if (b) FULL.set(id, URL.createObjectURL(jpg(b))) } catch { FULL.delete(id) }
    if (['photo', 'cmp'].includes(sh()?.t)) renderSheet();
  }
}
const dropFull = () => { for (const u of FULL.values()) if (u) URL.revokeObjectURL(u); FULL.clear() };
const pSrc = p => FULL.get(p.id) || p.url;
const poseName = p => POSES.find(x => x[0] === p)?.[1] || 'Front';
const tookToday = () => PH.some(p => sod(p.t) === sod(Date.now()));
const weightAt = t => { const b = bodies().filter(e => isN(e.w) && Math.abs(sod(e.t) - sod(t)) <= 3 * DAY).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0]; return b ? nf(bval(b, 'w')) + ' ' + bu('w') : '' };
const pTile = p => `<button class="ph" data-key="${esc(p.id)}" data-a="phopen" data-x="${esc(p.id)}" aria-label="${poseName(p.pose)}, ${dt(p.t)}"><img src="${p.url}" alt="" draggable="false"><span>${ds(p.t)}</span></button>`;

/* the part shown on the Progress tab */
const photoSec = () => `<section class="sec"><div class="row"><h2>Photos</h2>${PH.length > 1 ? '<button class="lnk" data-a="phcmp">Compare</button>' : ''}</div>
 <div class="strip"><button class="ph add" data-a="cam">${svg('cam')}<span>${tookToday() ? 'Take another' : 'Today’s photo'}</span></button>${PH.slice(0, 12).map(pTile).join('')}</div>
 ${PH.length ? '' : '<p class="note">Take one a day and see the change. Photos stay on this phone.</p>'}${PH.length > 3 ? `<div class="grp"><button class="li" data-a="phall"><span class="tx">All photos</span><span class="end">${PH.length}</span></button></div>` : ''}</section>`;

const PHOTO_SHEETS = {
  photos: s => {
    const l = PH.filter(p => s.g === 'all' || p.pose === s.g), m = new Map;
    for (const p of l) { const k = new Date(p.t).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); m.set(k, [...(m.get(k) || []), p]) }
    return shell('Photos', `${seg([['all', 'All'], ...POSES], s.g, 'phg')}${[...m].map(([k, v]) => `<section class="sec"><h2>${k}</h2><div class="grid">${v.map(pTile).join('')}</div></section>`).join('') || '<p class="note">No photos here yet.</p>'}<div class="grp"><label class="li lnk file">Add from library<input type="file" class="phfile" accept="image/*" multiple></label></div>`, rb('Compare', 'phcmp'));
  },
  photo: s => {
    const p = PH.find(p => p.id === s.p); if (!p) return '';
    const w = weightAt(p.t);
    return shell(dt(p.t), `<div class="vp" id="vp">${PH.map(q => `<div data-key="${esc(q.id)}"><img src="${pSrc(q)}" alt="${poseName(q.pose)}, ${dt(q.t)}" draggable="false"></div>`).join('')}</div>
     <div class="grp">${fr('Date', `<input type="date" data-b="p:t" value="${ymd(p.t)}">`)}${fr('Pose', sel('p:pose', p.pose, POSES))}${w ? fr('Body weight', `<span class="dim num">${w}</span>`, 'div') : ''}</div>
     <div class="grp">${act('Share or save to Photos', 'phshare', p.id)}${act('Delete photo', 'phdel', p.id, 'bad')}</div>`);
  },
  cmp: s => {
    const l = PH.filter(p => p.pose === s.g), o = l.map(p => [p.id, dt(p.t)]), a = l.find(p => p.id === s.a) || l.at(-1), b = l.find(p => p.id === s.b) || l[0];
    if (a) { s.a = a.id; s.b = b.id }
    const wa = a && weightAt(a.t), wb = b && weightAt(b.t), n = a && Math.round(Math.abs(sod(b.t) - sod(a.t)) / DAY);
    return shell('Compare', `${seg(POSES, s.g, 'cmpg')}${l.length < 2 ? `<p class="note">Take at least two ${poseName(s.g).toLowerCase()} photos to compare them.</p>` : `<div class="cmp" id="cmp" style="--v:${s.v}%"><img src="${pSrc(a)}" alt="Before, ${dt(a.t)}" draggable="false"><img class="b" src="${pSrc(b)}" alt="After, ${dt(b.t)}" draggable="false"><i></i><input type="range" id="cmpr" min="0" max="100" value="${s.v}" aria-label="Move the line between the two photos"></div>
     <div class="grp">${fr('Before', sel('s:a', s.a, o))}${fr('After', sel('s:b', s.b, o))}</div><p class="note">${pl(n, 'day')} apart${wa && wb ? `, ${wa} to ${wb}` : ''}</p>`}`);
  }
};

/* called after every render of a sheet */
function photoAfter() {
  const s = sh();
  if (s?.t === 'photo') {
    const v = $('#vp'), i = PH.findIndex(p => p.id === s.p); if (!v || i < 0) return;
    if (!v._on) { v._on = 1; v.scrollLeft = i * v.clientWidth; let t; v.onscroll = () => { clearTimeout(t); t = setTimeout(() => { const q = PH[Math.round(v.scrollLeft / v.clientWidth)], c = sh(); if (q && c?.t === 'photo' && c.p !== q.id) { c.p = q.id; renderSheet() } }, 90) } }
    wantFull([s.p, PH[i + 1]?.id, PH[i - 1]?.id]);
  } else if (s?.t === 'cmp') wantFull([s.a, s.b]);
  else if (!s && FULL.size) dropFull();
}
/* slide the before/after line with a finger */
let cmpOn = false;
const cmpTo = e => { const c = $('#cmp'), r = c.getBoundingClientRect(), v = Math.round(Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100))); sh().v = v; c.style.setProperty('--v', v + '%'); $('#cmpr').value = v };
document.addEventListener('pointerdown', e => { if (e.target.closest('#cmp')) { cmpOn = true; cmpTo(e) } });
document.addEventListener('pointermove', e => { if (cmpOn && $('#cmp')) cmpTo(e) });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => cmpOn = false);
document.addEventListener('input', e => { if (e.target.id === 'cmpr') { sh().v = +e.target.value; $('#cmp').style.setProperty('--v', e.target.value + '%') } });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.classList.contains('phfile')) {
    const files = [...t.files], pose = cam?.pose || (sh()?.t === 'photos' && sh().g !== 'all' ? sh().g : 'front'); t.value = ''; let n = 0, last;
    for (const f of files) try { const i = await decode(f), m = f.name.match(/(20\d\d)-(\d\d)-(\d\d)/); last = await storePhoto(i, i.naturalWidth, i.naturalHeight, m ? onDay(m[0], f.lastModified || Date.now()) : Math.min(f.lastModified || Date.now(), Date.now()), pose); URL.revokeObjectURL(i.src); n++ } catch {}
    if (cam) camClose(); render(); toast(n ? n === 1 ? 'Photo added' : n + ' photos added' : files.length ? 'Couldn’t add that photo' : ''); return;
  }
  if (t.dataset.b?.startsWith('p:')) {
    const p = PH.find(p => p.id === sh()?.p); if (!p) return;
    if (t.dataset.b === 'p:t') p.t = onDay(t.value, p.t); else p.pose = t.value;
    try { await ptx('readwrite', m => { const r = m.get(p.id); r.onsuccess = () => m.put({ ...r.result, t: p.t, pose: p.pose }) }) } catch { toast('Couldn’t save that change') }
    sortPh(); const v = $('#vp'); if (v) v._on = 0; render();
  }
});

/* ---------- camera ---------- */
let cam = null;
const camPrefs = () => { try { return JSON.parse(localStorage.getItem('gymlog-cam')) || {} } catch { return {} } };
const ghostOf = () => PH.find(p => p.pose === cam.pose);
function camDraw() {
  const g = ghostOf(), el = $('#cam');
  el.innerHTML = `<div class="ct"><button data-a="camx" aria-label="Close camera">${svg('x')}</button>${cam.shot ? '' : `<button data-a="camt" aria-label="Self-timer">${svg('clock')}<span>${cam.timer ? cam.timer + ' s' : 'Off'}</span></button>`}</div>
   <div class="stage ${cam.face === 'user' ? 'mir' : ''}">${cam.shot ? `<img class="shot" src="${cam.shot.url}" alt="Your new photo">` : `<video playsinline muted autoplay></video>${g && cam.ghost && !cam.err ? `<img class="ghost" src="${g.url}" alt="">` : ''}`}<b id="cd"></b>${cam.err ? `<p>${esc(cam.err)}</p>` : ''}</div>
   ${cam.shot ? `<div class="cb two"><button data-a="camre">Retake</button><button class="use" data-a="camok">Use photo</button></div>` : `<div class="cp">${POSES.map(([k, t]) => `<button data-a="campose" data-x="${k}" aria-pressed="${k === cam.pose}">${t}</button>`).join('')}</div>
   <div class="cb"><label class="file">Library<input type="file" class="phfile" accept="image/*"></label><button class="sht" data-a="camgo" aria-label="Take photo" ${cam.err ? 'disabled' : ''}></button><button data-a="camflip" aria-label="Switch camera">Flip</button></div><button class="gh" data-a="camghost" ${g ? '' : 'disabled'}>${g ? cam.ghost ? 'Hide last photo' : 'Show last photo' : 'Your next photo can line up with this one'}</button>`}`;
  const v = el.querySelector('video'); if (v && cam.stream) { v.srcObject = cam.stream; v.play().catch(() => {}) }
}
const camOff = () => { cam?.stream?.getTracks().forEach(t => t.stop()); if (cam) cam.stream = null };
async function camOn() {
  const me = cam; camOff();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw 0;
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: me.face, width: { ideal: 1920 }, height: { ideal: 1440 } } });
    if (cam !== me || me.shot || document.hidden) return s.getTracks().forEach(t => t.stop());
    me.stream = s; me.err = '';
  } catch { if (cam !== me) return; me.err = 'The camera isn’t available. Allow it in your iPhone’s settings, or tap Library to take or choose a photo.' }
  camDraw();
}
function camClose() { if (!cam) return; clearInterval(cam.iv); camOff(); if (cam.shot) URL.revokeObjectURL(cam.shot.url); cam = null; const e = $('#cam'); e.classList.remove('on'); e.inert = true; setTimeout(() => { if (!cam) e.innerHTML = '' }, 400) }
function snap() {
  const v = $('#cam video'); if (!v?.videoWidth) return toast('The camera is still starting');
  const vw = v.videoWidth, vh = v.videoHeight, w = Math.min(vw, vh * .75), h = w / .75, c = document.createElement('canvas');
  c.width = w; c.height = h; c.getContext('2d').drawImage(v, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, w, h); buzz();
  c.toBlob(b => { if (!cam) return; cam.shot = { c, url: URL.createObjectURL(b) }; camOff(); camDraw() }, 'image/jpeg', .9);
}
document.addEventListener('visibilitychange', () => { if (!cam || cam.shot) return; if (document.hidden) { clearInterval(cam.iv); cam.iv = 0; camOff() } else camOn() });

const PHOTO_ACTIONS = {
  cam() { cam = { face: 'user', timer: 0, ghost: true, pose: 'front', ...camPrefs(), err: '' }; const e = $('#cam'); e.inert = false; e.classList.add('on'); camDraw(); camOn() },
  camx() { camClose(); render() },
  campose(x) { cam.pose = x; camSave(); camDraw() },
  camghost() { cam.ghost = !cam.ghost; camSave(); camDraw() },
  camt() { cam.timer = { 0: 3, 3: 10, 10: 0 }[cam.timer]; camSave(); camDraw() },
  camflip() { cam.face = cam.face === 'user' ? 'environment' : 'user'; camSave(); camOn() },
  camgo() {
    if (cam.iv) { clearInterval(cam.iv); cam.iv = 0; $('#cd').textContent = ''; return }
    if (!cam.timer) return snap();
    let n = cam.timer; $('#cd').textContent = n; cam.iv = setInterval(() => { if (--n > 0) $('#cd').textContent = n; else { clearInterval(cam.iv); cam.iv = 0; $('#cd').textContent = ''; snap() } }, 1000);
  },
  camre() { URL.revokeObjectURL(cam.shot.url); cam.shot = null; camDraw(); camOn() },
  async camok() {
    if (cam.busy) return; cam.busy = true;
    try { const c = cam.shot.c; await storePhoto(c, c.width, c.height, Date.now(), cam.pose); camClose(); ui.tab = 'progress'; ui.sheets = []; render(); toast('Photo saved on this phone') } catch { if (cam) cam.busy = false; toast('Couldn’t save the photo. Your phone may be out of space.') }
  },
  phall() { open({ t: 'photos', g: 'all' }) }, phg(x) { sh().g = x; renderSheet() },
  phopen(x) { open({ t: 'photo', p: x }) },
  phcmp() { const g = POSES.map(p => p[0]).sort((a, b) => PH.filter(p => p.pose === b).length - PH.filter(p => p.pose === a).length)[0]; open({ t: 'cmp', g, v: 50 }) },
  cmpg(x) { const s = sh(); s.g = x; s.a = s.b = ''; renderSheet() },
  async phshare(x) { const p = PH.find(p => p.id === x); try { await saveFile(new File([await fullBuf(x)], `gym-${ymd(p.t)}-${p.pose}.jpg`, { type: 'image/jpeg' })) } catch { toast('Couldn’t open that photo') } },
  phdel(x) { ask('This photo will be deleted from this phone.', [['Delete photo', 'phdel2', x, 'bad']]) },
  async phdel2(x) { try { await ptx('readwrite', (m, f) => { m.delete(x); f.delete(x) }); const i = PH.findIndex(p => p.id === x); URL.revokeObjectURL(PH[i]?.url); PH.splice(i, 1); close(); render(); toast('Photo deleted') } catch { toast('Couldn’t delete that photo') } }
};
const camSave = () => { try { localStorage.setItem('gymlog-cam', JSON.stringify({ face: cam.face, timer: cam.timer, ghost: cam.ghost, pose: cam.pose })) } catch {} };

/* ---------- backup with photos: a plain, uncompressed zip that opens anywhere ---------- */
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xEDB88320 : n >>> 1; return n });
const crc32 = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ -1) >>> 0 };
async function makeZip(files) {
  const parts = [], dir = []; let at = 0;
  for (const [name, get] of files) {
    const d = new Uint8Array(await get()), n = new TextEncoder().encode(name), c = crc32(d), h = new DataView(new ArrayBuffer(30)), e = new DataView(new ArrayBuffer(46));
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 2048, true); v.setUint32(o + 6, 0x210000, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, d.length, true); v.setUint32(o + 18, d.length, true); v.setUint16(o + 22, n.length, true) };
    h.setUint32(0, 0x04034b50, true); common(h, 4); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); common(e, 6); e.setUint32(42, at, true);
    parts.push(h.buffer, n, new Blob([d])); dir.push(e.buffer, n); at += 30 + n.length + d.length;
  }
  const size = dir.reduce((a, x) => a + x.byteLength, 0), z = new DataView(new ArrayBuffer(22));
  z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, size, true); z.setUint32(16, at, true);
  return new Blob([...parts, ...dir, z.buffer], { type: 'application/zip' });
}
async function readZip(f) {
  const tail = new DataView(await f.slice(Math.max(0, f.size - 65557)).arrayBuffer()); let i = tail.byteLength - 22; while (i >= 0 && tail.getUint32(i, true) !== 0x06054b50) i--; if (i < 0) throw 0;
  const n = tail.getUint16(i + 10, true), at = tail.getUint32(i + 16, true), d = new DataView(await f.slice(at, at + tail.getUint32(i + 12, true)).arrayBuffer()), out = new Map; let p = 0;
  for (let k = 0; k < n; k++) {
    const len = d.getUint32(p + 24, true), nl = d.getUint16(p + 28, true), off = d.getUint32(p + 42, true), stored = d.getUint16(p + 10, true) === 0, name = new TextDecoder().decode(new Uint8Array(d.buffer, p + 46, nl));
    if (stored) out.set(name, async () => { const h = new DataView(await f.slice(off, off + 30).arrayBuffer()), s = off + 30 + h.getUint16(26, true) + h.getUint16(28, true); return f.slice(s, s + len) });
    p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  return out;
}
async function backupFile(log) {
  const day = ymd(Date.now()); if (!PH.length) return new File([JSON.stringify(log)], `gym-log-backup-${day}.json`, { type: 'application/json' });
  const list = PH.map(p => ({ id: p.id, t: p.t, pose: p.pose, file: `photos/gym-${ymd(p.t)}-${p.pose}-${p.id}.jpg` }));
  return new File([await makeZip([['backup.json', () => new TextEncoder().encode(JSON.stringify({ ...log, photos: list }))], ...list.map(p => [p.file, () => fullBuf(p.id)])])], `gym-log-backup-${day}.zip`, { type: 'application/zip' });
}
async function restorePhotos(list, zip) {
  let n = 0; for (const p of Array.isArray(list) ? list : []) try {
    if (!/^[\w-]{1,80}$/.test(p.id) || !isN(p.t) || !POSES.some(x => x[0] === p.pose) || PH.some(q => q.id === p.id)) continue;
    const b = await zip.get(p.file)(), i = await decode(b); await storePhoto(i, i.naturalWidth, i.naturalHeight, p.t, p.pose, p.id, await b.arrayBuffer()); URL.revokeObjectURL(i.src); n++;
  } catch {} return n;
}
