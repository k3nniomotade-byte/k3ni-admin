// K3ni admin. Everything is edited as a draft on this device. Publish writes the finished pages to GitHub.
(function () {
  // the first one holds the content this page reads. The second joins in once its site has the same page files
  const REPOS = [
    { repo: 'k3nniomotade-byte/k3nniomotade-byte.github.io', url: 'https://k3nniomotade-byte.github.io/', name: 'GitHub link' },
    { repo: 'k3nniomotade-byte/K3ni-portfolio-website-', url: 'https://k3ni-portfolio.vercel.app/', name: 'Vercel link' }
  ];
  const ROOT = new URL('../', location.href.split('#')[0]).href; // the portfolio, one step above this page
  const API = 'https://api.github.com/', Kit = window.K3Kit, R = window.K3Render;
  const TEST = !/^(k3nniomotade-byte\.github\.io|localhost|127\.0\.0\.1)$/.test(location.hostname);
  const KEYLINK = 'https://github.com/settings/personal-access-tokens/new?name=K3ni+admin&description=Lets+the+K3ni+admin+page+publish+my+site&target_name=k3nniomotade-byte&expires_in=366&contents=write';
  const $ = s => document.querySelector(s), view = $('#view'), esc = R.esc;
  const el = (tag, attrs, ...kids) => { const n = document.createElement(tag); for (const k in attrs || {}) { const v = attrs[k]; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'html') n.innerHTML = v; else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v); } n.append(...kids.flat().filter(x => x != null && x !== false)); return n; };
  const clone = x => JSON.parse(JSON.stringify(x)), uid = () => 's' + Math.random().toString(36).slice(2, 9);
  const slug = s => String(s || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = { grip: 'M8 6h.01M16 6h.01M8 12h.01M16 12h.01M8 18h.01M16 18h.01', more: 'M5 12h.01M12 12h.01M19 12h.01', back: 'M19 12H5M12 5l-7 7 7 7' };

  let C, base, blobs = new Map(), undoS = [], redoS = [], open = new WeakSet(), leave = null;

  // ---- storage on this device
  const db = new Promise(ok => { try { const r = indexedDB.open('k3ni-admin', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('files'); }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
  const store = async (s, mode, fn) => { const d = await db; if (!d) return; return new Promise((ok, no) => { const t = d.transaction(s, mode), q = fn(t.objectStore(s)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error || new Error('This device could not save the draft')); }); };
  const kv = { get: k => store('kv', 'readonly', s => s.get(k)).catch(() => {}), set: (k, v) => store('kv', 'readwrite', s => s.put(v, k)) };
  const key = { get: () => { try { return localStorage.getItem('k3-key') || sessionStorage.getItem('k3-key') || ''; } catch (e) { return ''; } }, set: (v, keep) => { try { localStorage.removeItem('k3-key'); sessionStorage.removeItem('k3-key'); if (v) (keep ? localStorage : sessionStorage).setItem('k3-key', v); } catch (e) {} } };

  // ---- changes, undo, autosave
  const say = t => { $('#saved').textContent = t; };
  const plain = x => { const y = clone(x); delete y.version; delete y.updated; return JSON.stringify(y); };
  const dirty = () => plain(C) !== plain(base);
  let snapT, saveT, warned;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(async () => { try { await kv.set('draft', { C, base }); say(dirty() ? 'Draft saved' : 'Up to date'); } catch (e) { say('Not saved on this device'); if (!warned) { warned = true; toast('This device is out of space for drafts. Publish soon, or free up storage.'); } } }, 350); };
  const snap = () => { clearTimeout(snapT); const j = JSON.stringify(C); if (undoS[undoS.length - 1] !== j) { undoS.push(j); if (undoS.length > 80) undoS.shift(); redoS = []; } marks(); };
  const marks = () => { $('#undo').disabled = undoS.length < 2; $('#redo').disabled = !redoS.length; $('#publish').disabled = !dirty(); };
  const touch = now => { if (now) snap(); else { clearTimeout(snapT); snapT = setTimeout(snap, 600); } $('#publish').disabled = false; say('Saving'); save(); preview.later(); };
  const step = (a, b) => { snap(); if (a === undoS ? undoS.length < 2 : !redoS.length) return; if (a === undoS) redoS.push(undoS.pop()); else undoS.push(redoS.pop()); C = JSON.parse(undoS[undoS.length - 1]); marks(); save(); route(true); };
  $('#undo').onclick = () => step(undoS); $('#redo').onclick = () => step(redoS);
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); step(e.shiftKey ? redoS : undoS); } if (e.key === 'Escape' && !$('#sheet').hidden) sheet.close(); });

  let toastT; const toast = (t, act, fn) => { const b = $('#toast'); b.replaceChildren(el('span', {}, t), act ? el('button', { type: 'button', onclick: () => { b.hidden = true; fn(); } }, act) : ''); b.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { b.hidden = true; }, 6000); };
  const sheet = { back: null, busy: false,
    open(title, ...kids) { if ($('#sheet').hidden) sheet.back = document.activeElement; $('#sheet-t').textContent = title; $('#sheet-b').replaceChildren(...kids.flat().filter(Boolean)); $('#sheet').hidden = false; document.body.style.overflow = 'hidden'; $('.sheet-in').scrollTop = 0; $('#sheet-x').focus({ preventScroll: true }); },
    close() { if (sheet.busy) return; $('#sheet').hidden = true; document.body.style.overflow = ''; if (sheet.back && sheet.back.isConnected) sheet.back.focus({ preventScroll: true }); } };
  $('#sheet-x').onclick = sheet.close; $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') sheet.close(); });
  const menu = (title, items) => sheet.open(title, el('div', { class: 'menu' }, items.filter(Boolean).map(([t, fn, bad]) => el('button', { type: 'button', class: bad ? 'bad' : '', onclick: () => { sheet.close(); fn(); } }, t))));
  const btn = (t, fn, c) => el('button', { type: 'button', class: c || 'second', onclick: fn }, t);

  // ---- media
  const src = p => blobs.has(p) ? blobs.get(p).url : ROOT + p;
  const addBlob = async (path, blob) => { blobs.set(path, { blob, url: URL.createObjectURL(blob) }); await store('files', 'readwrite', s => s.put(blob, path)).catch(() => toast('This file is too large to keep in the draft on this device. Publish before you close the page.')); };
  const thumbOf = p => { const m = C.media[p] || {}; if (m.video) { const v = Object.entries(C.media).find(([, x]) => x.of === p); return v ? v[0] : m.poster || ''; } return m.small || p; };
  const canvas = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); return c; };
  const toBlob = (c, q) => new Promise(ok => c.toBlob(b => b && b.type === 'image/webp' ? ok(b) : c.toBlob(ok, 'image/jpeg', q), 'image/webp', q));
  const freeName = (n, e) => { n = slug(n) || 'file'; let i = 1, p; do { p = `m/${n}${i > 1 ? '-' + i : ''}`; i++; } while (Object.keys(C.media).concat([...blobs.keys()], Object.keys(base.media || {})).some(k => k.replace(/\.\w+$/, '') === p)); return p + e; };
  async function addImage(file) {
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)) throw new Error('Use a JPG, PNG or WebP picture.');
    const bmp = await createImageBitmap(file).catch(() => { throw new Error('This picture could not be opened.'); });
    const n = file.name.replace(/\.\w+$/, ''), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height * .8)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const big = file.type === 'image/gif' ? file : await toBlob(canvas(bmp, w, h), .82), e = big.type === 'image/webp' ? '.webp' : big.type === 'image/gif' ? '.gif' : '.jpg', p = freeName(n, e);
    const m = { w, h, kb: Math.round(big.size / 1024), alt: '', added: Date.now() };
    await addBlob(p, big);
    if (w > 900 && e !== '.gif') { const s = await toBlob(canvas(bmp, 720, Math.round(h * 720 / w)), .8), sp = p.replace(/(\.\w+)$/, '-720$1'); await addBlob(sp, s); m.small = sp; }
    C.media[p] = m; return p;
  }
  async function addVideo(file) {
    if (file.size > 40e6) throw new Error('This video is ' + Math.round(file.size / 1e6) + ' MB. Keep it under 40 MB, or use a YouTube link.');
    const url = URL.createObjectURL(file), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('This video type does not play in browsers. Save it as MP4 and try again.')); setTimeout(() => no(new Error('This video took too long to open.')), 20000); });
    await new Promise(ok => { v.onseeked = ok; v.currentTime = Math.min(1.5, (v.duration || 1) / 4); setTimeout(ok, 4000); });
    const w = v.videoWidth, h = v.videoHeight, k = Math.min(1, 960 / Math.max(w, h)), p = freeName(file.name.replace(/\.\w+$/, ''), /webm/.test(file.type) ? '.webm' : '.mp4');
    const still = await toBlob(canvas(v, Math.round(w * k), Math.round(h * k)), .82), sp = freeName(p.slice(2).replace(/\.\w+$/, '') + '-poster', still.type === 'image/webp' ? '.webp' : '.jpg');
    await addBlob(p, file); await addBlob(sp, still); URL.revokeObjectURL(url);
    C.media[p] = { w, h, kb: Math.round(file.size / 1024), alt: '', video: 1, poster: sp, secs: Math.round(v.duration || 0), added: Date.now() };
    C.media[sp] = { w: Math.round(w * k), h: Math.round(h * k), kb: Math.round(still.size / 1024), alt: '', poster: 1, of: p };
    if (file.size > 12e6) toast('Added. It is ' + Math.round(file.size / 1e6) + ' MB, so it will load slowly on mobile data.');
    return p;
  }
  const upload = (kind, many) => new Promise(ok => { const f = $('#file'); f.value = ''; f.accept = kind === 'video' ? 'video/mp4,video/webm,video/quicktime' : kind === 'image' ? 'image/jpeg,image/png,image/webp,image/gif' : 'image/*,video/mp4,video/webm'; f.multiple = !!many;
    f.onchange = async () => { const out = []; say('Adding'); for (const x of f.files) { try { out.push(await (x.type.startsWith('video') ? addVideo(x) : addImage(x))); } catch (e) { toast(e.message); } } if (out.length) touch(true); else marks(), say(''); ok(out); }; f.click(); });
  const used = p => { const j = JSON.stringify([C.home, C.projects, C.site]); return j.split(JSON.stringify(p)).length - 1; };
  const items = kind => Object.entries(C.media).filter(([, m]) => !m.poster || m.video).filter(([, m]) => kind === 'any' || !!m.video === (kind === 'video')).sort((a, b) => (b[1].added || 0) - (a[1].added || 0));
  const library = (kind, pick) => el('div', { class: 'lib' }, items(kind).map(([p, m]) => el('button', { type: 'button', onclick: () => pick(p) }, el('span', { class: 't' }, thumbOf(p) ? el('img', { src: src(thumbOf(p)), alt: '', loading: 'lazy' }) : ''), p.slice(2) + (m.video ? ', video' : ''))));
  const choose = (kind, done) => sheet.open(kind === 'video' ? 'Choose a video' : 'Choose a picture', el('div', { class: 'btns' }, btn('Upload from this device', async () => { const r = await upload(kind); if (r[0]) { sheet.close(); done(r[0]); } }, 'main')), library(kind, p => { sheet.close(); done(p); }));

  // ---- fields
  const L = (label, node, hint) => { const id = 'f' + uid(), t = node.matches && node.matches('input,textarea,select') ? node : null; if (t) t.id = id; return el('div', { class: 'f' }, t ? el('label', { for: id }, label) : el('p', { class: 'lab' }, label), node, hint ? el('p', { class: 'hint' }, hint) : ''); };
  const redraw = () => route(true);
  const FIELD = {
    text: (o, f) => L(f.label, el('input', { type: 'text', value: o[f.k] || '', placeholder: f.ph, autocomplete: 'off', oninput: e => { o[f.k] = e.target.value; if (f.after) f.after(o); touch(); } }), f.hint),
    area: (o, f) => { const t = el('textarea', { rows: f.rows || 3, oninput: e => { o[f.k] = e.target.value; touch(); } }); t.value = o[f.k] || ''; return L(f.label, t, f.hint); },
    select: (o, f) => { const cur = o[f.k] || f.options[0][0], set = v => { o[f.k] = v; touch(true); redraw(); };
      if (f.options.length > 4) { const s = el('select', { onchange: e => set(e.target.value) }, f.options.map(([v, t]) => el('option', { value: v, selected: v === cur }, t))); return L(f.label, s, f.hint); }
      return L(f.label, el('div', { class: 'seg', role: 'group', 'aria-label': f.label }, f.options.map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: () => set(v) }, t))), f.hint); },
    toggle: (o, f) => { const on = o[f.k] === undefined ? !!f.on : !!o[f.k]; return el('div', { class: 'f' }, el('button', { type: 'button', class: 'tog', role: 'switch', 'aria-checked': String(on), onclick: () => { o[f.k] = !on; touch(true); redraw(); } }, f.label, el('i', {}))); },
    color: (o, f) => { const v = /^#[0-9a-f]{6}$/i.test(o[f.k] || '') ? o[f.k] : '#141414', t = el('input', { type: 'text', value: o[f.k] || '', placeholder: '#E8432E', spellcheck: 'false', 'aria-label': f.label, oninput: e => { let x = e.target.value.trim(); if (/^[0-9a-f]{6}$/i.test(x)) x = '#' + x; if (/^#[0-9a-f]{6}$/i.test(x)) { o[f.k] = x.toUpperCase(); c.value = x.toLowerCase(); touch(); } } });
      const c = el('input', { type: 'color', value: v.toLowerCase(), 'aria-label': f.label + ', picker', oninput: e => { o[f.k] = e.target.value.toUpperCase(); t.value = o[f.k]; touch(); } }), set = x => { o[f.k] = x; t.value = x; c.value = x.toLowerCase(); touch(true); };
      return L(f.label, el('div', {}, el('div', { class: 'cols' }, c, t), f.swatches ? el('div', { class: 'sw' }, f.swatches.map(x => el('button', { type: 'button', 'aria-label': 'Use ' + x, onclick: () => set(x) }, el('i', { style: 'background:' + x })))) : '')); },
    image: (o, f) => { const v = o[f.k], pick = () => choose('image', p => { o[f.k] = { src: p, alt: (C.media[p] || {}).alt || '' }; touch(true); redraw(); });
      return L(f.label, el('div', { class: 'pick' }, el('button', { type: 'button', class: 'pic', 'aria-label': 'Choose a picture', onclick: pick }, v && v.src ? el('img', { src: src(thumbOf(v.src)), alt: '' }) : ''), el('div', { class: 'x' }, el('div', { class: 'seg' }, btn(v && v.src ? 'Change' : 'Add picture', pick), v && v.src && !f.must ? btn('Remove', () => { o[f.k] = null; touch(true); redraw(); }, 'link') : ''),
        v && v.src && !f.noAlt ? el('input', { type: 'text', value: v.alt || '', placeholder: 'Describe the picture', 'aria-label': 'Describe the picture, for people who cannot see it', oninput: e => { v.alt = e.target.value; const m = C.media[v.src]; if (m) m.alt = v.alt; touch(); } }) : ''))); },
    video: (o, f) => { const v = o[f.k], pick = () => choose('video', p => { const m = C.media[p] || {}, still = m.poster && m.poster !== 1 ? m.poster : (Object.entries(C.media).find(([, x]) => x.of === p) || [''])[0]; o[f.k] = { src: p, poster: still }; touch(true); redraw(); });
      return el('div', {}, L(f.label, el('div', { class: 'pick' }, el('button', { type: 'button', class: 'pic', 'aria-label': 'Choose a video', onclick: pick }, v && v.src && v.poster ? el('img', { src: src(v.poster), alt: '' }) : ''), el('div', { class: 'x' }, el('div', { class: 'seg' }, btn(v && v.src ? 'Change' : 'Add video', pick), v && v.src ? btn('Remove', () => { o[f.k] = null; touch(true); redraw(); }, 'link') : ''), v && v.src ? el('p', { class: 'hint' }, v.src.slice(2)) : ''))),
        v && v.src ? el('button', { type: 'button', class: 'tog', role: 'switch', 'aria-checked': String(!!v.full), onclick: () => { if (v.full) { v.kept = v.full; delete v.full; } else { v.full = v.kept || v.src; delete v.kept; } touch(true); redraw(); } }, 'Show a Play with sound button', el('i', {})) : '',
        v && v.src ? btn('Change the still picture', () => choose('image', p => { v.poster = p; touch(true); redraw(); }), 'link') : ''); },
    link: (o, f) => { const list = [['contact.html', 'Start a project page'], ['index.html', 'Home page'], ...C.projects.map(p => [p.file, p.name])], cur = o[f.k] || '', known = list.some(x => x[0] === cur), other = !known && cur !== '' || o['_' + f.k];
      const s = el('select', { onchange: e => { const v = e.target.value; if (v === '*') { Object.defineProperty(o, '_' + f.k, { value: 1, configurable: true, enumerable: false }); o[f.k] = known ? '' : cur; } else { delete o['_' + f.k]; o[f.k] = v; } touch(true); redraw(); } }, el('option', { value: '', selected: !cur }, 'No link'), list.map(([v, t]) => el('option', { value: v, selected: v === cur && !other }, t)), el('option', { value: '*', selected: !!other }, 'Another website'));
      return el('div', {}, L(f.label, s), other ? FIELD.text(o, { k: f.k, label: 'Address', ph: 'https://' }) : ''); },
    project: (o, f) => L(f.label, el('select', { onchange: e => { o[f.k] = e.target.value; touch(true); redraw(); } }, el('option', { value: '' }, 'Choose a project'), C.projects.map(p => el('option', { value: p.id, selected: p.id === o[f.k] }, p.name)))),
    tag: (o, f) => { const s = el('select', { onchange: e => { o[f.k] = e.target.value; touch(true); redraw(); } }, el('option', { value: '' }, 'All projects'), C.tags.map(t => el('option', { value: t.id, selected: t.id === o[f.k] }, t.name))); return L(f.label, s); },
    tags: (o, f) => L(f.label, el('div', { class: 'seg' }, C.tags.map(t => { const on = (o.tags || []).includes(t.id); return el('button', { type: 'button', 'aria-pressed': String(on), onclick: () => { o.tags = on ? o.tags.filter(x => x !== t.id) : [...(o.tags || []), t.id]; touch(true); redraw(); } }, dot(t), t.name); }), btn('New tag', () => editTag(null, t => { o.tags = [...(o.tags || []), t.id]; }), 'link')), f.hint),
    items: (o, f) => { const a = o[f.k] = o[f.k] || [];
      const name = x => f.title === 'project' ? (C.projects.find(p => p.id === x.project) || {}).name : x[f.title];
      return el('div', { class: 'f' }, el('p', { class: 'lab' }, f.label), sortable(a, (x, i) => el('div', { class: 'item' }, row({ list: a, i, title: name(x) || (f.one[0].toUpperCase() + f.one.slice(1) + ' ' + (i + 1)), img: x.image && x.image.src ? thumbOf(x.image.src) : x.video && x.video.poster || '', noImg: !f.fields.some(q => /image|video/.test(q.t)), color: x.hex, onopen: () => { open.has(x) ? open.delete(x) : open.add(x); redraw(); }, expanded: open.has(x), what: f.one }), open.has(x) ? el('div', { class: 'item-b' }, form(x, f.fields)) : '')),
        el('div', { class: 'btns' }, btn('Add ' + f.one, () => { const n = f.make(); a.push(n); open.add(n); touch(true); redraw(); }), f.fields.some(q => q.t === 'image') ? btn('Add several pictures', async () => { const r = await upload('image', true); r.forEach(p => { const n = f.make(); n.image = { src: p, alt: '' }; if (f.title !== 'project') n[f.title] = ''; a.push(n); }); if (r.length) { touch(true); redraw(); } }, 'link') : '')); }
  };
  const form = (o, fields) => fields.filter(f => !f.when || f.when(o)).map(f => FIELD[f.t](o, f));
  const dot = t => el('i', { style: `display:inline-block;width:10px;height:10px;transform:rotate(45deg);background:${t.color};${''}` });

  // ---- rows that can be opened, moved and removed
  const move = (a, i, j) => { if (j < 0 || j >= a.length) return; a.splice(j, 0, a.splice(i, 1)[0]); touch(true); redraw(); };
  const fresh = x => { const y = clone(x); (function id(z) { if (z && typeof z === 'object') { if (z.id && z.type) z.id = uid(); Object.values(z).forEach(id); } })(y); return y; };
  function row(r) {
    const x = r.list[r.i], gone = () => { const at = r.list.indexOf(x); if (at < 0) return; r.list.splice(at, 1); touch(true); redraw(); if (r.ongone) r.ongone(); toast((r.title || 'It') + ' was removed.', 'Undo', () => step(undoS)); };
    return el('div', { class: 'r' + (x.hidden ? ' off' : '') }, el('button', { type: 'button', class: 'grip', 'aria-label': 'Drag to move ' + r.title, html: ico(I.grip) }),
      el('button', { type: 'button', class: 'r-main', onclick: r.onopen, 'aria-expanded': r.expanded === undefined ? null : String(r.expanded) }, r.noImg ? (r.color ? el('span', { class: 'no', style: 'background:' + r.color }) : '') : r.img ? el('img', { src: src(r.img), alt: '', loading: 'lazy' }) : el('span', { class: 'no' }), el('span', { class: 'r-t' }, el('b', {}, r.title), r.sub ? el('span', {}, r.sub, x.hidden ? ', hidden' : '') : x.hidden ? el('span', {}, 'Hidden') : '')),
      el('button', { type: 'button', class: 'more', 'aria-label': 'More for ' + r.title, html: ico(I.more), onclick: () => menu(r.title, [
        ['Edit', r.onopen], r.i > 0 && ['Move up', () => move(r.list, r.i, r.i - 1)], r.i < r.list.length - 1 && ['Move down', () => move(r.list, r.i, r.i + 1)],
        r.dup !== false && ['Duplicate', () => { r.list.splice(r.i + 1, 0, r.dup ? r.dup(x) : fresh(x)); touch(true); redraw(); }], r.hide !== false && [x.hidden ? 'Show on the site' : 'Hide from the site', () => { x.hidden = !x.hidden; touch(true); redraw(); }], ...(r.extra || []), r.keep ? null : ['Delete', gone, true]]) }));
  }
  function sortable(a, draw) {
    const box = el('div', { class: 'rows' }, a.map((x, i) => draw(x, i)));
    box.addEventListener('pointerdown', e => {
      const g = e.target.closest('.grip'); if (!g) return; const it = [...box.children].find(c => c.contains(g)), inner = g.closest('.rows'); if (inner !== box) return; e.preventDefault(); e.stopPropagation(); g.setPointerCapture(e.pointerId);
      const from = [...box.children].indexOf(it); let y0 = e.clientY; const r = it.querySelector('.r') || it; r.classList.add('drag');
      const mv = v => { let d = v.clientY - y0; const n = it.nextElementSibling, p = it.previousElementSibling; if (n && d > n.offsetHeight * .55) { const h = n.offsetHeight; n.after(it); y0 += h; d -= h; } else if (p && -d > p.offsetHeight * .55) { const h = p.offsetHeight; p.before(it); y0 -= h; d += h; } it.style.transform = `translateY(${d}px)`; it.style.position = 'relative'; it.style.zIndex = 3; };
      const up = () => { g.removeEventListener('pointermove', mv); it.style.cssText = ''; r.classList.remove('drag'); const to = [...box.children].indexOf(it); if (to !== from) { a.splice(to, 0, a.splice(from, 1)[0]); touch(true); redraw(); } };
      g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up, { once: true }); g.addEventListener('pointercancel', up, { once: true });
    });
    return box;
  }

  // ---- live preview: two frames, the new one shows once it is ready
  const preview = (() => {
    const box = $('.pv-box'), F = [0, 1].map(() => { const f = el('iframe', { title: 'Preview', tabindex: '-1' }); box.append(f); return f; }); let cur = 0, page = null, timer, wide = false, focus = null, turn = 0;
    const size = () => { if (!page) return; const w = wide ? 1280 : 390, bw = box.clientWidth, bh = box.clientHeight, k = Math.min(1, wide ? bw / w : Math.max(bw / w > 1 ? 1 : bw / w, .4)); F.forEach(f => { f.style.width = w + 'px'; f.style.height = Math.max(bh / k, wide ? 0 : bh) + 'px'; f.style.transform = `scale(${k}) translateX(-50%)`; }); };
    const html = quiet => { const r = R.make(C, { preview: true }); let h; if (page === 'home') h = r.home(); else if (page === 'contact') h = r.contact(); else { const p = C.projects.find(x => x.id === page); if (!p) return ''; h = r.project(p); }
      for (const [p, b] of blobs) if (h.includes(p)) h = h.split(p).join(b.url); h = h.replace('<head>', '<head><base href="' + esc(ROOT) + '">'); return quiet ? h.replace('<html', '<html data-quiet') : h; };
    const draw = (quiet, then) => {
      if (!page) return; size();
      // some browsers keep the frame apart from this page: show it without scrolling along
      try { F[0].contentDocument.body; } catch (e) { const h = html(quiet); F[0].srcdoc = h; F[0].classList.add('on'); return; }
      const me = ++turn, old = F[cur], f = F[1 - cur], y = old.contentWindow ? old.contentWindow.scrollY : 0, h = html(quiet); if (!h) return;
      const d = f.contentDocument; d.open(); d.write(h); d.close();
      const ready = () => { if (me !== turn) return; const w = f.contentWindow; if (y && quiet) w.scrollTo(0, y); setTimeout(() => { if (me !== turn) return; if (y && quiet) w.scrollTo(0, y); f.classList.add('on'); old.classList.remove('on'); cur = 1 - cur; old.contentDocument.querySelectorAll('video').forEach(v => v.pause()); setTimeout(() => d.documentElement.removeAttribute('data-quiet'), 500); if (focus) find(focus, quiet); if (then) then(w); }, 90); };
      let done = false; const once = () => { if (!done) { done = true; ready(); } }; f.contentWindow.addEventListener('load', once); setTimeout(once, 1500);
      d.addEventListener('click', e => { if (e.target.closest('a[href]')) e.preventDefault(); if (e.target.closest('.play,.car-nav,.filter,summary')) return; e.preventDefault(); const s = e.target.closest('[data-sid]'); if (s) { location.hash = page === 'home' ? 'home--' + s.dataset.sid : page === 'contact' ? 'contact-page' : `project-${page}--${s.dataset.sid}`; } }, true);
      d.head.append(Object.assign(d.createElement('style'), { textContent: '[data-sid]{cursor:pointer}[data-sid].sel::after{content:"";position:absolute;inset:0;border:3px solid #1769E0;z-index:40;pointer-events:none}[data-sid].sel{position:relative}' }));
    };
    const find = (sid, still) => { if (!F[cur].contentDocument) return; const w = F[cur].contentWindow, s = w && w.document.querySelector(`[data-sid="${sid}"]`); if (!s) return; w.document.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); s.classList.add('sel'); const r = s.getBoundingClientRect(); if (!still || r.bottom < 60 || r.top > w.innerHeight - 60) w.scrollTo(0, r.top + w.scrollY - 60); };
    $('#pv-size').onclick = e => { wide = !wide; e.target.textContent = wide ? 'Phone' : 'Computer'; draw(true); };
    $('#pv-hide').onclick = e => { document.body.classList.remove('big'); $('#pv-big').textContent = 'Larger'; e.target.textContent = document.body.classList.toggle('nopv') ? 'Show' : 'Hide'; setTimeout(size, 60); };
    $('#pv-big').onclick = e => { document.body.classList.remove('nopv'); $('#pv-hide').textContent = 'Hide'; e.target.textContent = document.body.classList.toggle('big') ? 'Smaller' : 'Larger'; size(); setTimeout(size, 60); };
    $('#pv-play').onclick = () => { const f = focus; focus = null; draw(false, w => { focus = f; const s = f && w.document.querySelector(`[data-sid="${f}"]`), top = s ? s.getBoundingClientRect().top + w.scrollY : 0, a = Math.max(0, top - w.innerHeight), b = s ? top + s.offsetHeight - w.innerHeight * .4 : w.document.body.scrollHeight; w.scrollTo(0, a); const T = Math.min(9000, 2200 + (b - a) * 1.1); let t0; const go = t => { if (!F.some(x => x.contentWindow === w && x.classList.contains('on'))) return; t0 = t0 || t; const p = Math.min(1, (t - t0) / T); w.scrollTo(0, a + (b - a) * p); if (p < 1) requestAnimationFrame(go); }; setTimeout(() => requestAnimationFrame(go), 500); }); };
    new ResizeObserver(size).observe(box);
    return { show(p, sid) { const change = p !== page; page = p; focus = sid || null; $('#pv').hidden = false; size(); if (change) draw(false); else if (sid) find(sid); }, hide() { page = null; $('#pv').hidden = true; F.forEach(f => { f.classList.remove('on'); if (f.contentDocument) { f.contentDocument.open(); f.contentDocument.close(); } }); }, later() { clearTimeout(timer); if (page) timer = setTimeout(() => draw(true), 320); }, redraw: () => draw(true) };
  })();

  // ---- sections
  const nameOf = s => s.type === 'custom' ? s.name || 'Section' : (Kit.built[s.type] || ['Section'])[0];
  const about = s => { const t = s.type === 'custom' ? (s.blocks.find(b => b.text) || {}).text : s.text || s.heading || s.title || s.word1 && s.word1 + ' ' + s.word2; return String(t || '').replace(/\n/g, ' ').slice(0, 60); };
  function thumb(s) { // a small drawing of the template
    const o = [], A = (x, y, w, h, c) => o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`), dark = s.bg === 'ink', red = s.bg === 'red', ink = dark ? '#F4F2EE' : '#141414', mid = dark ? '#77736c' : red ? '#a02a1a' : '#bdb8ae';
    const pic = (x, y, w, h) => { A(x, y, w, h, mid); o.push(`<path d="M${x + w / 2} ${y + h / 2 - 5}l5 5l-5 5l-5-5z" fill="${red ? '#141414' : '#E8432E'}"/>`); };
    const text = (b, x, y, w) => { let e = y; b.forEach(q => { if (q.type === 'heading') { const h = { s: 6, m: 8, l: 11, xl: 18 }[q.size]; A(x, e, w * .8, h, ink); e += h + 6; } else if (q.type === 'sub') { A(x, e, w * .6, 5, ink); e += 11; } else if (q.type === 'text' || q.type === 'quote') { [1, .95, .6].forEach(k => { A(x, e, w * k, q.type === 'quote' ? 6 : 3, q.type === 'quote' ? ink : mid); e += q.type === 'quote' ? 11 : 7; }); e += 3; } else if (q.type === 'button') { A(x, e + 2, 34, 11, red ? '#141414' : '#E8432E'); e += 18; } else if (q.type === 'list' || q.type === 'faq') { [0, 1, 2].forEach(() => { A(x, e, w, 1, mid); A(x, e + 5, w * .4, 4, ink); e += 16; }); } }); return e; };
    o.push(`<rect width="160" height="106" fill="${red ? '#E8432E' : dark ? '#141414' : '#F4F2EE'}"/>`);
    const b = s.blocks, m = b.filter(q => /image|video|embed/.test(q.type)), t = b.filter(q => !/image|video|embed|cards|projects/.test(q.type)), c = b.find(q => /cards|projects/.test(q.type));
    if (s.layout === 'cover') { A(0, 0, 160, 106, '#8d887e'); o.push('<path d="M80 22l8 8l-8 8l-8-8z" fill="#E8432E"/>'); text(t, 10, 62, 120); }
    else if (s.layout === 'side') { if (s.card) A(6, 10, 148, 86, '#e2ded6'); const L = s.mediaSide === 'left'; text(t, L ? 90 : 14, 30, 56); m.length > 1 ? [-20, 30, 80].forEach(y => pic(90, y, 58, 44)) : pic(L ? 12 : 90, 16, 58, 74); }
    else { let y = text(t, s.align === 'center' ? 34 : 12, m.length || c ? 12 : 30, s.align === 'center' ? 92 : 128); if (m.length) pic(s.width === 'bleed' ? 0 : 12, y, s.width === 'bleed' ? 160 : 136, 98 - y); if (c) { const f = s.fx, n = f === 'stack' ? 0 : 4; if (f === 'stack') [0, 1, 2].forEach(i => { A(12, y + i * 13, 136, 60, i % 2 ? '#cbc6bc' : '#dedad1'); pic(96, y + 5 + i * 13, 46, 50); }); else if (f === 'coverflow') { pic(18, y + 10, 34, 46); pic(108, y + 10, 34, 46); pic(54, y + 2, 52, 62); } else for (let i = 0; i < n; i++) pic((f === 'none' ? 12 : 12) + i * 47, y, 42, f === 'none' ? 48 : 60); } if (s.fx === 'marquee' && !c) { A(-20, 34, 90, 30, ink); A(84, 34, 100, 30, ink); } }
    return `<svg viewBox="0 0 160 106" aria-hidden="true">${o.join('')}</svg>`;
  }
  const adder = (list, at, done) => {
    const put = s => { s.id = uid(); list.splice(at !== undefined ? at : list.length && list[list.length - 1].type === 'contact' ? list.length - 1 : list.length, 0, s); touch(true); sheet.close(); done(s); }, own = C.saved || [], proj = list !== C.home;
    const built = proj ? Object.entries(Kit.built).filter(([, v]) => v[2]) : Object.entries(Kit.built).filter(([k, v]) => !v[2] && !C.home.some(s => s.type === k));
    sheet.open('Add a section', own.length ? [el('h3', {}, 'My templates'), el('div', { class: 'tpl' }, own.map((x, i) => el('button', { type: 'button', onclick: () => put(fresh(x.s)), html: thumb(Object.assign({ blocks: [] }, x.s)) + esc(x.name) }))), btn('Manage my templates', () => menu('Delete a template', own.map((x, i) => [x.name, () => { own.splice(i, 1); touch(true); toast('Template deleted.', 'Undo', () => step(undoS)); }, true])), 'link')] : '',
      Kit.list.map(([g, l]) => [el('h3', {}, g), el('div', { class: 'tpl' }, l.map(([n, s]) => el('button', { type: 'button', onclick: () => put(Object.assign(clone(s), { name: n })), html: thumb(s) + esc(n) })))]).flat(),
      built.length ? [el('h3', {}, proj ? 'Made for project pages' : 'Bring back'), el('div', { class: 'menu' }, built.map(([k, v]) => el('button', { type: 'button', onclick: () => put(v[2] ? v[2]() : clone((base.home.find(s => s.type === k)) || { type: k })) }, v[0])))] : '');
  };
  const sectionList = (list, go) => [sortable(list, (s, i) => row({ list, i, title: nameOf(s), sub: about(s), noImg: true, onopen: () => go(s), dup: s.type === 'custom' || Kit.built[s.type] && Kit.built[s.type][2] ? null : false, extra: [['Add a section under it', () => adder(list, i + 1, go)], s.type === 'custom' && ['Save as my template', () => saveTpl(s)]] })), el('div', { class: 'btns' }, btn('Add a section', () => adder(list, undefined, go), 'main'))];
  const saveTpl = s => { const inp = el('input', { type: 'text', value: s.name || '', 'aria-label': 'Template name' }); sheet.open('Save as my template', L('Name', inp), el('div', { class: 'btns' }, btn('Save template', () => { (C.saved = C.saved || []).push({ name: inp.value.trim() || 'My template', s: clone(s) }); touch(true); sheet.close(); toast('Saved. You will find it at the top of Add a section.'); }, 'main'))); };
  const demo = id => { const n = /lines|fill|carousel|sideways|marquee|coverflow|stack|sticky/.test(id) ? 3 : 1; return `<div class="demo ${id}">${'<i></i>'.repeat(n)}</div>`; };
  const anims = (s, k, list, label) => L(label, el('div', { class: 'ani', role: 'group', 'aria-label': label }, list.map(([id, n, ok, why]) => { const can = !ok || ok(s); return el('button', { type: 'button', 'aria-pressed': String((s[k] || 'none') === id), 'aria-disabled': can ? null : 'true', onclick: () => { if (!can) return toast(why + '.'); s[k] = id; touch(true); redraw(); if (id !== 'none') setTimeout(() => $('#pv-play').click(), 450); }, html: demo(id) + '<span>' + n + '</span>' }); })));
  function sectionView(s, list, back, pageKey) {
    const head = [el('a', { class: 'back', href: '#' + back, html: ico(I.back) + 'All sections' }), el('h1', {}, nameOf(s))];
    const foot = el('div', { class: 'group btns' }, btn('Add a section under this', () => adder(list, list.indexOf(s) + 1, n => { location.hash = back + '--' + n.id; })), s.type === 'custom' ? btn('Save as my template', () => saveTpl(s), 'link') : '', btn(s.hidden ? 'Show on the site' : 'Hide from the site', () => { s.hidden = !s.hidden; touch(true); redraw(); }, 'link'), btn('Delete section', () => { list.splice(list.indexOf(s), 1); touch(true); location.hash = back; toast('Section deleted.', 'Undo', () => step(undoS)); }, 'link bad'));
    const speed = s.enter && s.enter !== 'none' ? FIELD.select(s, { k: 'speed', label: 'Speed', options: [['normal', 'Normal'], ['slow', 'Slow'], ['fast', 'Fast']] }) : '';
    if (s.type !== 'custom') return [head, s.hidden ? el('p', { class: 'alert' }, 'This section is hidden from the site.') : '', form(s, (Kit.built[s.type] || ['', []])[1]), /hero|contact|films/.test(s.type) ? '' : el('div', { class: 'group' }, el('h2', {}, 'Animation'), anims(s, 'enter', Kit.enter, 'How it appears'), speed), foot];
    const parts = s.blocks, add = () => sheet.open('Add to this section', el('div', { class: 'menu' }, Object.entries(Kit.blocks).map(([k, v]) => el('button', { type: 'button', onclick: () => { const b = v[2](); parts.push(b); open.add(b); touch(true); sheet.close(); redraw(); } }, v[0]))));
    const lab = b => b.type === 'cards' ? b.items.length + ' cards' : b.type === 'list' || b.type === 'faq' ? b.items.length + ' lines' : String(b.text || b.caption || b.url || '').replace(/\n/g, ' ').slice(0, 48);
    return [head, s.hidden ? el('p', { class: 'alert' }, 'This section is hidden from the site.') : '',
      el('h2', { style: 'margin-bottom:12px' }, 'Content'), sortable(parts, (b, i) => el('div', { class: 'item' }, row({ list: parts, i, title: (Kit.blocks[b.type] || ['Part'])[0], sub: lab(b), img: b.image && b.image.src ? thumbOf(b.image.src) : b.video && b.video.poster, noImg: !/image|video/.test(b.type), expanded: open.has(b), onopen: () => { open.has(b) ? open.delete(b) : open.add(b); redraw(); } }), open.has(b) ? el('div', { class: 'item-b' }, form(b, Kit.blocks[b.type][1])) : '')),
      el('div', { class: 'btns' }, btn('Add text, picture, video or more', add, 'main')),
      el('div', { class: 'group' }, el('h2', {}, 'Scroll animation'), anims(s, 'fx', Kit.fx, 'What it does while you scroll'), s.fx === 'carousel' || s.fx === 'coverflow' ? FIELD.toggle(s, { k: 'auto', label: 'Move by itself until touched' }) : '', anims(s, 'enter', Kit.enter, 'How it appears'), speed),
      el('div', { class: 'group' }, el('h2', {}, 'Layout and colour'), form(s, Kit.style)),
      el('div', { class: 'group' }, FIELD.text(s, { k: 'name', label: 'Name in this list' })), foot];
  }

  // ---- screens
  const V = {};
  const tagLine = p => (p.tags || []).map(id => C.tags.find(t => t.id === id)).filter(Boolean);
  V.projects = () => [el('h1', {}, 'Projects'), C.projects.length ? sortable(C.projects, (p, i) => row({ list: C.projects, i, title: p.name || 'Untitled', sub: tagLine(p).map(t => t.name).join(', ') || 'No tag yet', img: p.peek && thumbOf(p.peek.src), onopen: () => { location.hash = 'project-' + p.id; }, dup: x => { const y = fresh(x); y.id = uid(); y.name = x.name + ' copy'; y.file = freeFile(y.name); y.hidden = true; y.seoTitle = ''; return y; } })) : el('p', { class: 'note' }, 'Add your first project.'), el('div', { class: 'btns' }, btn('Add a project', newProject, 'main'))];
  const KEEP = ['index', 'contact', 'admin', '404', 'case-study'];
  const freeFile = (n, me) => { const s = slug(n) || 'project'; let i = 1, f; do { f = s + (i > 1 || KEEP.includes(s) ? '-' + (i > 1 ? i : 'project') : '') + '.html'; i++; } while (C.projects.some(p => p !== me && p.file === f)); return f; };
  function newProject() {
    const d = { name: '', kind: '', tags: [], start: 'full' }, box = el('div');
    const draw = () => box.replaceChildren(L('Project name', el('input', { type: 'text', value: d.name, oninput: e => { d.name = e.target.value; } })), L('What it is', el('input', { type: 'text', value: d.kind, placeholder: 'Coffee brand and packaging', oninput: e => { d.kind = e.target.value; } })),
      L('Tags', el('div', { class: 'seg' }, C.tags.map(t => el('button', { type: 'button', 'aria-pressed': String(d.tags.includes(t.id)), onclick: () => { d.tags = d.tags.includes(t.id) ? d.tags.filter(x => x !== t.id) : [...d.tags, t.id]; draw(); } }, dot(t), t.name)))),
      L('Start with', el('div', { class: 'seg' }, [['full', 'Full case study'], ['short', 'Short page'], ['empty', 'Empty page']].map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(d.start === v), onclick: () => { d.start = v; draw(); } }, t)))),
      el('div', { class: 'btns' }, btn('Create project', () => { const n = d.name.trim(); if (!n) return toast('Give the project a name first.'); const mk = k => Object.assign(Kit.built[k][2](), { id: uid() });
        const p = { id: uid(), file: freeFile(n), name: n, kind: d.kind.trim(), tags: d.tags, year: String(new Date().getFullYear()), scope: '', link: '', lead: '', about: '', hidden: false, seoTitle: '', seoText: '', peek: null, peekShape: 'tall', cover: null, coverRatio: '16/9', sections: d.start === 'full' ? ['idea', 'reel', 'pics', 'guide'].map(mk) : d.start === 'short' ? ['pics'].map(mk) : [] };
        C.projects.unshift(p); touch(true); sheet.close(); location.hash = 'project-' + p.id; }, 'main')));
    draw(); sheet.open('Add a project', box); box.querySelector('input').focus();
  }
  V.project = (id, sid) => {
    const p = C.projects.find(x => x.id === id); if (!p) { location.hash = 'projects'; return []; }
    const back = 'project-' + id, s = sid && sid !== 'top' && p.sections.find(x => x.id === sid); preview.show(p.id, sid || null);
    if (s) return sectionView(s, p.sections, back);
    return [el('a', { class: 'back', href: '#projects', html: ico(I.back) + 'All projects' }), el('h1', {}, p.name || 'Untitled'), p.hidden ? el('p', { class: 'alert' }, 'This project is hidden. Only you can see it here.') : '',
      form(p, [{ k: 'name', label: 'Name', t: 'text', after: x => { view.querySelector('h1').textContent = x.name || 'Untitled'; if (!base.projects.some(b => b.id === x.id)) x.file = freeFile(x.name, x); } }, { k: 'kind', label: 'What it is', t: 'text', ph: 'Drinks brand' }, { k: 'tags', label: 'Tags', t: 'tags', hint: 'Real brand, Concept, Ongoing project, or any tag you make.' }, { k: 'year', label: 'Year', t: 'text' }, { k: 'scope', label: 'What you made', t: 'text', ph: 'Brand identity, website, launch film' }, { k: 'link', label: 'Website link', t: 'text', ph: 'https://' }, { k: 'lead', label: 'One line that sums it up', t: 'area', rows: 2 }, { k: 'about', label: 'About the project', t: 'area', rows: 5 }]),
      el('div', { class: 'group' }, el('h2', {}, 'Pictures'), form(p, [{ k: 'peek', label: 'Picture in the project list', t: 'image' }, { k: 'peekShape', label: 'Its shape', t: 'select', options: [['tall', 'Tall'], ['wide', 'Wide']] }, { k: 'cover', label: 'Large picture at the top of the page', t: 'image' }, { k: 'coverRatio', label: 'Its shape', t: 'select', options: [['16/9', 'Wide'], ['16/10', 'Screen'], ['4/3', 'Photo']] }])),
      el('div', { class: 'group' }, el('h2', {}, 'Page sections'), sectionList(p.sections, x => { location.hash = back + '--' + x.id; })),
      el('div', { class: 'group' }, el('h2', {}, 'In Google and shared links'), form(p, [{ k: 'seoTitle', label: 'Title', t: 'text', ph: `${p.name}, ${p.kind || 'project'} | ${C.site.name}` }, { k: 'seoText', label: 'Description', t: 'area', rows: 2 }]), el('p', { class: 'hint', style: 'margin-top:14px;color:var(--grey)' }, 'Page address: ' + p.file)),
      el('div', { class: 'group btns' }, btn(p.hidden ? 'Show on the site' : 'Hide from the site', () => { p.hidden = !p.hidden; touch(true); redraw(); }), btn('Delete project', () => sheet.open(`Delete ${p.name}?`, el('p', { class: 'note' }, 'Its page leaves the site the next time you publish. You can bring it back with Undo, or later from the history.'), el('div', { class: 'btns' }, btn('Delete project', () => { C.projects.splice(C.projects.indexOf(p), 1); touch(true); sheet.close(); location.hash = 'projects'; toast(p.name + ' was deleted.', 'Undo', () => step(undoS)); }, 'main'), btn('Keep it', sheet.close, 'link'))), 'link bad'))];
  };
  V.home = (x, sid) => { const s = sid && C.home.find(q => q.id === sid); preview.show('home', s ? sid : null); if (s) return sectionView(s, C.home, 'home'); return [el('h1', {}, 'Home page'), el('p', { class: 'note' }, 'Tap a section to edit it. Drag the dots to move it.'), sectionList(C.home, q => { location.hash = 'home--' + q.id; })]; };
  let mediaKind = 'any';
  V.media = () => [el('h1', {}, 'Media'), el('div', { class: 'btns', style: 'margin-top:0' }, btn('Upload', async () => { await upload('any', true); redraw(); }, 'main')), el('div', { class: 'f' }, el('div', { class: 'seg' }, [['any', 'All'], ['image', 'Pictures'], ['video', 'Videos']].map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(mediaKind === v), onclick: () => { mediaKind = v; redraw(); } }, t)))),
    library(mediaKind, p => { const m = C.media[p], n = used(p), alt = el('input', { type: 'text', value: m.alt || '', oninput: e => { m.alt = e.target.value; touch(); } });
      sheet.open(p.slice(2), m.video ? el('video', { src: src(p), poster: thumbOf(p) ? src(thumbOf(p)) : null, controls: true, playsinline: true, style: 'width:100%;max-height:50vh;background:#141414' }) : el('img', { src: src(p), alt: '', style: 'max-width:100%;max-height:50vh;display:block' }), el('p', { class: 'note', style: 'margin-top:12px' }, `${m.w} by ${m.h}, ${m.kb > 1024 ? (m.kb / 1024).toFixed(1) + ' MB' : m.kb + ' KB'}. ${n ? 'Used on the site.' : 'Not used yet.'}`), m.video ? '' : L('Describe the picture', alt, 'Used whenever you add this picture somewhere new.'),
        el('div', { class: 'btns' }, btn('Remove from the library', () => { if (n) return toast('This file is still used on the site. Take it out there first.'); Object.keys(C.media).forEach(k => { if (C.media[k].of === p) delete C.media[k]; }); delete C.media[p]; touch(true); sheet.close(); redraw(); toast('Removed.', 'Undo', () => step(undoS)); }, 'link bad'))); })];
  const COL = ['#1F8A4C', '#7A4FD0', '#1769E0', '#F2A516', '#12A5A0', '#E8432E', '#D6428F', '#141414', '#7C8A00', '#8A5A3C'];
  function editTag(t, done) {
    const n = t || { id: '', name: '', color: COL.find(c => !C.tags.some(x => x.color === c)) || COL[0] }, w = clone(n), inp = el('input', { type: 'text', value: w.name, placeholder: 'Ongoing project', oninput: e => { w.name = e.target.value; } });
    const local = el('div'), draw = () => { const c = FIELD.color({ get color() { return w.color; }, set color(v) { w.color = v; } }, { k: 'color', label: 'Colour', t: 'color', swatches: COL }); local.replaceChildren(c, el('div', { class: 'f' }, el('button', { type: 'button', class: 'tog', role: 'switch', 'aria-checked': String(!!w.caption), onclick: () => { w.caption = !w.caption; draw(); } }, 'Also show it beside the name under pictures', el('i', {})))); }; draw();
    sheet.open(t ? 'Edit tag' : 'New tag', L('Name', inp), local, el('div', { class: 'btns' }, btn(t ? 'Save tag' : 'Add tag', () => { w.name = inp.value.trim(); if (!w.name) return toast('Give the tag a name.'); if (C.tags.some(x => x !== t && x.name.toLowerCase() === w.name.toLowerCase())) return toast('You already have a tag with that name.'); if (t) Object.assign(t, w); else { w.id = uid(); C.tags.push(w); if (done) done(w); } touch(true); sheet.close(); redraw(); }, 'main')));
    inp.focus();
  }
  V.tags = () => [el('h1', {}, 'Tags'), el('p', { class: 'note' }, 'Tags tell people what kind of project they are looking at. Each one has its own colour, and visitors can filter your work by them.'),
    sortable(C.tags, (t, i) => { const n = C.projects.filter(p => (p.tags || []).includes(t.id)).length, r = row({ list: C.tags, i, title: t.name, sub: n ? `On ${n} project${n > 1 ? 's' : ''}` : 'Not used yet', noImg: true, onopen: () => editTag(t), dup: false, hide: false, ongone: () => C.projects.forEach(p => { p.tags = (p.tags || []).filter(x => x !== t.id); }) }); const d = dot(t); d.style.cssText += 'width:16px;height:16px;flex:none;margin:0 6px'; r.querySelector('.r-main').prepend(d); return r; }), el('div', { class: 'btns' }, btn('New tag', () => editTag(), 'main'))];
  V.more = () => { const has = !!key.get(); return [el('h1', {}, 'More'), el('div', { class: 'rows' }, [['details', 'Site details', 'Name, contact, links and colours'], ['contact-page', 'Start a project page', 'Title, note and questions'], ['history', 'History', 'Go back to an earlier version'], ['connect', 'Publishing key', has ? 'Connected on this device' : 'Not connected yet'], ['backup', 'Backup', 'Save or load a copy of your content']].map(([h, t, d]) => el('a', { class: 'r', href: '#' + h, style: 'text-decoration:none' }, el('span', { class: 'r-t', style: 'padding:12px 0' }, el('b', {}, t), el('span', {}, d))))), el('div', { class: 'btns' }, el('a', { class: 'link', href: ROOT, target: '_blank', rel: 'noopener', style: 'display:inline-flex;align-items:center' }, 'Open the site'), key.get() && !dirty() ? btn('Send everything again', publish, 'link') : '')]; };
  const up = () => el('a', { class: 'back', href: '#more', html: ico(I.back) + 'More' });
  V.details = () => { preview.show('home'); const S = C.site; return [up(), el('h1', {}, 'Site details'), form(S, [{ k: 'email', label: 'Email', t: 'text' }, { k: 'whatsapp', label: 'WhatsApp number', t: 'text', hint: 'With the country code.' }, { k: 'instagram', label: 'Instagram link', t: 'text', ph: 'https://instagram.com/...' }, { k: 'linkedin', label: 'LinkedIn link', t: 'text' }, { k: 'behance', label: 'Behance link', t: 'text' }]),
    el('div', { class: 'group' }, el('h2', {}, 'Colours'), form(S, [{ k: 'accent', label: 'Main colour', t: 'color' }, { k: 'paper', label: 'Background', t: 'color' }, { k: 'ink', label: 'Text', t: 'color' }]), el('div', { class: 'btns' }, btn('Put the original colours back', () => { S.accent = '#E8432E'; S.paper = '#F4F2EE'; S.ink = '#141414'; touch(true); redraw(); }, 'link'))),
    el('div', { class: 'group' }, el('h2', {}, 'Opening'), form(S, [{ k: 'opening', label: 'Show the kite opening on the first visit', t: 'toggle', on: true }])),
    el('div', { class: 'group' }, el('h2', {}, 'In Google and shared links'), form(S, [{ k: 'title', label: 'Title', t: 'text' }, { k: 'description', label: 'Description', t: 'area', rows: 3 }, { k: 'share', label: 'Picture shown when you share the link', t: 'image', must: true, noAlt: true }]))]; };
  V['contact-page'] = () => { preview.show('contact'); return [up(), el('h1', {}, 'Start a project page'), form(C.contact, [{ k: 'title', label: 'Title, one line each', t: 'area', rows: 2 }, { k: 'note', label: 'Text', t: 'area', rows: 3 }, { k: 'faqHeading', label: 'Questions heading', t: 'text' }, { k: 'faq', label: 'Questions', t: 'items', one: 'question', title: 'q', make: () => ({ q: 'New question', a: '' }), fields: [{ k: 'q', label: 'Question', t: 'text' }, { k: 'a', label: 'Answer', t: 'area', rows: 4 }] }])]; };
  V.backup = () => { const inp = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { try { const j = JSON.parse(await inp.files[0].text()); check(j); C = Object.assign(j, { version: C.version }); touch(true); toast('Loaded as a draft. Look it over, then publish.', 'Undo', () => step(undoS)); } catch (e) { toast('That file is not a K3ni backup.'); } } });
    return [up(), el('h1', {}, 'Backup'), el('p', { class: 'note' }, 'A backup holds your text, tags, sections and settings. Pictures and videos stay in GitHub.'), el('div', { class: 'btns' }, btn('Save a backup', () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(C, null, 1)], { type: 'application/json' })), download: 'k3ni-backup-' + new Date().toLocaleDateString('en-CA') + '.json' }); a.click(); if (TEST) toast('The test copy cannot save files. It works on your real site.'); }, 'main'), btn('Load a backup', () => inp.click()), inp),
      dirty() ? el('div', { class: 'group' }, el('h2', {}, 'Draft'), el('p', { class: 'note' }, 'Throw away every change since the last time you published.'), el('div', { class: 'btns' }, btn('Discard my draft', () => { C = clone(base); touch(true); toast('Draft discarded.', 'Undo', () => step(undoS)); redraw(); }, 'link bad'))) : '']; };
  const check = j => { if (!j || !Array.isArray(j.projects) || !Array.isArray(j.home) || !Array.isArray(j.tags) || !j.site || !j.media) throw new Error('bad'); };

  // ---- GitHub
  const testNote = 'This is the test copy, so it cannot reach GitHub. Try everything here, then publish from the real admin page.';
  async function gh(path, o) {
    o = o || {}; let r;
    try { r = await fetch(API + path, { method: o.method || 'GET', cache: 'no-store', headers: Object.assign({ Authorization: 'Bearer ' + (o.key || key.get()), Accept: o.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, o.body ? { 'Content-Type': 'application/json' } : {}), body: o.body ? JSON.stringify(o.body) : undefined }); }
    catch (e) { throw Object.assign(new Error(TEST ? testNote : 'GitHub could not be reached. Check your connection and try again.'), { net: 1 }); }
    if (!r.ok) { const m = await r.json().catch(() => ({})); throw Object.assign(new Error(r.status === 401 ? 'GitHub did not accept the key. It may have expired, so make a new one.' : r.status === 403 || r.status === 404 ? 'The key cannot open ' + path.split('/').slice(1, 3).join('/') + '. Make sure that repository is ticked and Contents is set to Read and write.' : 'GitHub said: ' + (m.message || r.status)), { status: r.status }); }
    return o.raw ? r.text() : r.json();
  }
  V.connect = () => { const has = key.get(), inp = el('input', { type: 'password', autocomplete: 'off', placeholder: 'github_pat_...', spellcheck: 'false' }), out = el('p', { class: 'note', role: 'status' }); let keep = true;
    const tog = el('button', { type: 'button', class: 'tog', role: 'switch', 'aria-checked': 'true', onclick: () => { keep = !keep; tog.setAttribute('aria-checked', String(keep)); } }, 'Remember it on this device', el('i', {}));
    return [up(), el('h1', {}, 'Publishing key'), TEST ? el('p', { class: 'alert' }, testNote) : '', has ? [el('p', { class: 'note' }, 'This device can publish your site. Only you can use this page to change it, because the key lives on this device and nowhere else.'), el('div', { class: 'btns' }, btn('Disconnect this device', () => { key.set(''); redraw(); toast('Disconnected.'); }, 'link bad'))] : [
      el('p', { class: 'note' }, 'Anyone can open this page, but nobody can publish without your key. You make it once in GitHub.'),
      el('ol', { class: 'steps', style: 'margin-top:18px' }, [['Open GitHub’s key page', 'Sign in as k3nniomotade-byte. The name and permission are already filled in.'], ['Under Repository access, choose Only select repositories', 'Tick k3nniomotade-byte.github.io and K3ni-portfolio-website-.'], ['Tap Generate token and copy it', 'GitHub shows it once.'], ['Paste it below', 'Never send this key to anyone, not even in a chat.']].map(([a, b]) => el('li', {}, el('b', {}, a), el('span', {}, b)))),
      el('div', { class: 'btns' }, el('a', { class: 'second', href: KEYLINK, target: '_blank', rel: 'noopener', style: 'display:inline-flex;align-items:center;text-decoration:none' }, 'Open GitHub’s key page')), L('Your key', inp), tog, el('div', { class: 'btns' }, btn('Connect', async e => { const k = inp.value.trim(); if (!k) return toast('Paste the key first.'); e.target.disabled = true; out.className = 'note'; out.textContent = 'Checking with GitHub'; try { for (const r of REPOS) { const x = await gh('repos/' + r.repo, { key: k }); if (!x.permissions || !x.permissions.push) throw new Error('The key can see ' + r.repo.split('/')[1] + ' but cannot change it. Set Contents to Read and write.'); } key.set(k, keep); inp.value = ''; toast('Connected. You can publish now.'); await pull(); location.hash = 'projects'; } catch (x) { out.className = 'bad'; out.textContent = x.message; e.target.disabled = false; } }, 'main')), out]]; };
  V.history = () => { const box = el('div', {}, el('p', { class: 'note' }, key.get() ? 'Loading' : 'Connect your publishing key to see earlier versions.')); if (key.get()) gh(`repos/${REPOS[0].repo}/commits?path=content.json&per_page=30`).then(l => box.replaceChildren(l.length ? el('div', { class: 'rows' }, l.map((c, i) => el('div', { class: 'r' }, el('span', { class: 'r-t', style: 'padding:12px 0' }, el('b', {}, new Date(c.commit.author.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })), el('span', {}, i ? c.commit.message.split('\n')[0] : 'Live now')), i ? btn('Load', async () => { try { const j = JSON.parse(await gh(`repos/${REPOS[0].repo}/contents/content.json?ref=${c.sha}`, { raw: true })); check(j); C = Object.assign(j, { version: base.version }); touch(true); toast('Loaded as a draft. Publish it to go back to this version.', 'Undo', () => step(undoS)); } catch (e) { toast(e.message); } }, 'link') : ''))) : el('p', { class: 'note' }, 'Nothing published from this page yet.'))).catch(e => box.replaceChildren(el('p', { class: 'bad' }, e.message)));
    return [up(), el('h1', {}, 'History'), box]; };

  // the newest published content, so two devices do not overwrite each other
  async function pull() { if (!key.get()) return; const j = JSON.parse(await gh(`repos/${REPOS[0].repo}/contents/content.json`, { raw: true })); check(j); if (j.version === base.version) return; if (!dirty()) { C = clone(j); base = j; undoS = [JSON.stringify(C)]; redoS = []; save(); marks(); route(true); } else conflict(j); }
  const conflict = j => sheet.open('The site was changed somewhere else', el('p', { class: 'note' }, 'A newer version was published from another device after you started this draft.'), el('div', { class: 'btns' }, btn('Load the newer version', () => { C = clone(j); base = j; undoS.push(JSON.stringify(C)); sheet.close(); save(); marks(); redraw(); toast('Loaded. Undo brings your draft back.', 'Undo', () => step(undoS)); }, 'main'), btn('Keep my draft', () => { base = j; sheet.close(); save(); marks(); toast('Publishing now will replace the newer version.'); })));

  const problems = () => { const out = [], P = (t, h, stop) => out.push({ t, h, stop }), seen = {};
    const text = (o, h, where) => (function w(x) { if (typeof x === 'string') { if (Kit.SAMPLE.includes(x.trim())) out.sample = out.sample || P(`${where} still has sample text: ${x}`, h); return; } if (x && typeof x === 'object') { if (x.src && 'alt' in x && !x.alt && !/share/.test(x.src)) P(`${where} has a picture without a description`, h); Object.entries(x).forEach(([k, v]) => { if (!['saved', 'name', 'type', 'id'].includes(k) || k === 'name' && !x.type) w(v); }); } })(o);
    if (!C.home.some(s => !s.hidden)) P('The home page has no sections', 'home', true);
    C.home.filter(s => !s.hidden).forEach(s => { text(s, 'home--' + s.id, nameOf(s)); empty(s, 'home--' + s.id, P); });
    C.projects.filter(p => !p.hidden).forEach(p => { const h = 'project-' + p.id; if (!p.name.trim()) P('A project has no name', h, true); if (seen[p.file] || KEEP.includes(p.file.replace('.html', ''))) P(`${p.name} has the same address as another page`, h, true); seen[p.file] = 1; if (!p.peek) P(`${p.name} has no picture in the list`, h); if (!p.cover) P(`${p.name} has no large picture`, h); if (!p.lead) P(`${p.name} has no summary line`, h); if (!(p.tags || []).length) P(`${p.name} has no tag`, h); if (p.link && !R.url(p.link)) P(`${p.name} has a website link that does not work`, h); p.sections.filter(s => !s.hidden).forEach(s => { text(s, h + '--' + s.id, p.name + ', ' + nameOf(s)); empty(s, h + '--' + s.id, P); }); });
    const u = {}; return out.filter(x => { const k = x.t + x.h; return u[k] ? false : u[k] = true; }); };
  const empty = (s, h, P) => { (s.blocks || []).forEach(b => { if (b.type === 'image' && !b.image || b.type === 'video' && !b.video) P(`${nameOf(s)} has an empty ${b.type === 'image' ? 'picture' : 'video'}, which stays off the site`, h); if (b.type === 'button' && !R.url(b.link)) P(`${nameOf(s)} has a button that goes nowhere`, h); }); if (['pics', 'reel', 'guide'].includes(s.type) && !(s.items || s.clips || []).some(x => x.image && x.image.src || x.video && x.video.src)) P(`${nameOf(s)} is empty, so hide it or add to it`, h); };
  const changes = () => { const o = [], B = base; C.projects.forEach(p => { const b = B.projects.find(x => x.id === p.id); if (!b) o.push('New project: ' + p.name); else if (JSON.stringify(b) !== JSON.stringify(p)) o.push('Project changed: ' + p.name); }); B.projects.forEach(b => { if (!C.projects.some(p => p.id === b.id)) o.push('Project removed: ' + b.name); }); const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (!same(C.projects.filter(p => B.projects.some(b => b.id === p.id)).map(p => p.id), B.projects.filter(b => C.projects.some(p => p.id === b.id)).map(p => p.id))) o.push('Project order changed'); if (!same(C.home, B.home)) o.push('Home page changed'); if (!same(C.tags, B.tags)) o.push('Tags changed'); if (!same(C.site, B.site)) o.push('Site details changed'); if (!same(C.contact, B.contact)) o.push('Start a project page changed'); const n = [...blobs.keys()].filter(p => C.media[p] && !B.media[p] && C.media[p].of === undefined).length; if (n) o.push(n + (n > 1 ? ' new files' : ' new file')); return o.length ? o : ['Library or saved templates changed']; };

  $('#publish').onclick = () => { snap(); const p = problems(), stop = p.some(x => x.stop);
    sheet.open('Publish', el('ul', { class: 'steps' }, changes().map(t => el('li', {}, t))), p.length ? el('div', { class: 'group' }, el('h3', { style: 'margin-bottom:8px' }, stop ? 'Fix these first' : 'Worth a look first'), el('div', { class: 'menu' }, p.slice(0, 12).map(x => el('button', { type: 'button', class: x.stop ? 'bad' : '', style: 'font-size:16px;line-height:1.3;padding:10px 0', onclick: () => { sheet.close(); location.hash = x.h; } }, x.t))), p.length > 12 ? el('p', { class: 'note' }, `And ${p.length - 12} more.`) : '') : '',
      TEST ? el('p', { class: 'alert', style: 'margin-top:24px' }, testNote) : !key.get() ? el('p', { class: 'note', style: 'margin-top:20px' }, 'Connect your publishing key first. It takes about two minutes and you do it once.') : '',
      el('div', { class: 'btns' }, TEST ? '' : !key.get() ? btn('Connect the key', () => { sheet.close(); location.hash = 'connect'; }, 'main') : (() => { const b = btn('Publish now', publish, 'main'); b.disabled = stop; return b; })())); };

  const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(blob); });
  const gitSha = async t => { const b = new TextEncoder().encode(t), h = new TextEncoder().encode(`blob ${b.length}\0`), a = new Uint8Array(h.length + b.length); a.set(h); a.set(b, h.length); return [...new Uint8Array(await crypto.subtle.digest('SHA-1', a))].map(x => x.toString(16).padStart(2, '0')).join(''); };
  async function send(t, next, note, msg) {
    const r = 'repos/' + t.repo + '/git/', head = (await gh(r + 'ref/heads/main')).object.sha, tree = (await gh(r + 'trees/' + head + '?recursive=1')).tree, have = new Map(tree.map(x => [x.path, x.sha])); if (!have.has('sections.css') || !have.has('fx.js')) return 'skip';
    const files = R.make(next, { url: t.url }).all(); files['content.json'] = JSON.stringify(next, null, 1); const put = [];
    for (const f in files) if (have.get(f) !== await gitSha(files[f])) put.push({ path: f, mode: '100644', type: 'blob', content: files[f] });
    // every file in the library must be in the repository, in m/ or, for the first upload, beside the pages
    const need = new Set(); Object.entries(next.media).forEach(([p, m]) => { need.add(p); if (m.small) need.add(m.small); }); const todo = [...need].filter(p => !have.has(p) && !have.has(p.slice(2)));
    let i = 0; for (const p of todo) { note(`Sending file ${++i} of ${todo.length}`); const b = blobs.has(p) ? blobs.get(p).blob : await fetch(ROOT + p).then(q => { if (!q.ok) throw new Error(p.slice(2) + ' is missing. Upload it again.'); return q.blob(); }); const x = await gh(r + 'blobs', { method: 'POST', body: { content: await b64(b), encoding: 'base64' } }); put.push({ path: p, mode: '100644', type: 'blob', sha: x.sha }); }
    const pages = next.projects.filter(p => !p.hidden).map(p => p.file); base.projects.forEach(p => { if (!pages.includes(p.file) && have.has(p.file)) put.push({ path: p.file, mode: '100644', type: 'blob', sha: null }); });
    if (!put.length) return; note('Saving the pages');
    const tr = await gh(r + 'trees', { method: 'POST', body: { base_tree: head, tree: put } }), c = await gh(r + 'commits', { method: 'POST', body: { message: msg, tree: tr.sha, parents: [head] } });
    await gh(r + 'refs/heads/main', { method: 'PATCH', body: { sha: c.sha, force: false } });
  }
  async function publish() {
    const log = el('ul', { class: 'log', role: 'status' }), line = t => { const s = el('span', {}, t), li = el('li', { class: 'on' }, el('i', {}), s); log.append(li); return { set: x => { s.textContent = x; }, end: (x, bad) => { s.replaceChildren(x); li.className = bad ? 'no' : 'ok'; } }; };
    sheet.open('Publishing', log); sheet.busy = true; let l = line('Checking for newer changes');
    try {
      const live = JSON.parse(await gh(`repos/${REPOS[0].repo}/contents/content.json`, { raw: true })); if (live.version !== base.version) { sheet.busy = false; return conflict(live); } l.end('No newer changes');
      const next = clone(C); next.version = (base.version || 0) + 1; next.updated = new Date().toISOString(); const list = dirty() ? changes() : ['Site sent again'], msg = list[0] + (list.length > 1 ? ` and ${list.length - 1} more` : '') + '\n\nPublished from the K3ni admin page.', bad = [], left = []; let ok = 0;
      for (const t of REPOS) { l = line('Sending to the ' + t.name.toLowerCase()); try { if (await send(t, next, l.set, msg) === 'skip') { if (t === REPOS[0]) throw new Error('its page files are missing.'); l.end(t.name + ' still has the older site, so it was left as it is'); left.push(t); } else { l.end(t.name + ' has your changes'); ok++; } } catch (e) { l.end(t.name + ': ' + e.message, true); bad.push(t); if (t === REPOS[0]) break; } }
      if (!ok) throw null;
      C = clone(next); base = next; undoS = [JSON.stringify(C)]; redoS = []; marks(); await kv.set('draft', { C, base }).catch(() => {}); route(true); say('Published'); sheet.busy = false;
      if (bad.length) { log.append(el('li', {}, el('i', {}), el('span', {}, 'The ' + bad[0].name + ' still shows the version before this one. To try it again, open More and tap Send everything again.'))); }
      REPOS.filter(t => !bad.includes(t) && !left.includes(t)).forEach(t => { const w = line(t.name + ' is updating, usually within two minutes'), t0 = Date.now(); const ask = async () => { try { const j = await (await fetch(t.url + 'content.json?v=' + Date.now(), { cache: 'no-store' })).json(); if (j.version >= next.version) { w.end(el('a', { href: t.url, target: '_blank', rel: 'noopener' }, t.name + ' is live')); return; } } catch (e) {} if (Date.now() - t0 > 300000) return w.end(t.name + ' has the changes. It is taking longer than usual to show them.'); setTimeout(ask, 6000); }; setTimeout(ask, 8000); });
    } catch (e) { sheet.busy = false; if (e) l.end(e.message, true); log.append(el('li', {}, el('i', {}), el('span', {}, 'Nothing is lost. Your draft is still here.'))); }
  }

  // ---- moving between screens
  let last = ''; const marksT = () => { const h = location.hash.slice(1); document.querySelectorAll('.tabs a').forEach(a => { const k = a.hash.slice(1), on = k === 'projects' ? /^project/.test(h) || !h : k === 'more' ? /^(more|details|contact-page|history|connect|backup)/.test(h) : h.startsWith(k); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); };
  function route(same) {
    const h = location.hash.slice(1) || 'projects', y = scrollY, [a, sid] = h.split('--'), m = /^project-(.+)$/.exec(a), foc = same && document.activeElement && view.contains(document.activeElement) ? [...view.querySelectorAll('button,input,select,textarea,a')].indexOf(document.activeElement) : -1;
    const f = m ? V.project : V[a] || V.projects; if (!m && !/^(home|details|contact-page)$/.test(a)) preview.hide();
    const out = f(m ? m[1] : null, sid); view.replaceChildren(...[out].flat(6).filter(Boolean)); marksT(); marks(); if (same) { scrollTo(0, y); if (foc >= 0) { const n = view.querySelectorAll('button,input,select,textarea,a')[foc]; if (n) n.focus({ preventScroll: true }); } preview.later(); } else if (h !== last) { scrollTo(0, 0); view.focus({ preventScroll: true }); } last = h;
  }
  addEventListener('hashchange', () => { if (!sheet.busy) sheet.close(); route(); });

  (async () => {
    view.append(el('p', { class: 'note' }, 'Opening'));
    try {
      const live = await (await fetch(ROOT + 'content.json?v=' + Date.now(), { cache: 'no-store' })).json(), d = await kv.get('draft'); check(live);
      const d2 = await db; if (d2) await new Promise(ok => { const q = d2.transaction('files').objectStore('files').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return ok(); blobs.set(c.key, { blob: c.value, url: URL.createObjectURL(c.value) }); c.continue(); }; q.onerror = ok; });
      if (d && d.C && (plain(d.C) !== plain(d.base) || d.base.version >= live.version)) { C = d.C; base = d.base; } else { C = clone(live); base = live; }
      // files that are already on the site are no longer needed here
      for (const p of blobs.keys()) if (live.media[p] || Object.values(live.media).some(m => m.small === p)) { if (await fetch(ROOT + p, { method: 'HEAD' }).then(r => r.ok).catch(() => false)) { blobs.delete(p); store('files', 'readwrite', s => s.delete(p)).catch(() => {}); } }
      undoS = [JSON.stringify(C)]; route(); say(dirty() ? 'Draft saved' : 'Up to date');
      if (base.version < live.version && dirty()) conflict(live); else pull().catch(() => {});
    } catch (e) { view.replaceChildren(el('h1', {}, 'The admin page could not open'), el('p', { class: 'note' }, 'Check your connection and load the page again.')); console.error(e); }
  })();
})();
