// Turns content.json into the site's pages. The admin page uses it for the live preview and when it publishes.
(function (root) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // only addresses that are safe to put in a link
  const url = u => { u = String(u || '').trim(); if (!u) return ''; if (/^(https?:|mailto:|tel:|#)/i.test(u)) return u; if (/^[\w-]+\.html(#[\w-]*)?$/.test(u)) return u; if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(u)) return 'https://' + u; return ''; };
  const ext = u => /^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : '';
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : (d || '');
  const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
  // small text formatting: **bold** and [words](address)
  const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => { const h = url(u.replace(/&amp;/g, '&')); return h ? `<a href="${esc(h)}"${ext(h)}>${t}</a>` : t; });
  const paras = s => lines(s).map(p => `<p>${rich(p)}</p>`).join('');
  const lum = h => { const n = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * n[0] + .7152 * n[1] + .0722 * n[2]; };
  const K = '<svg class="mark" viewBox="0 0 200 200" aria-hidden="true"><path class="k-body" d="M3 14L40 14L83 57L126 14L150 14L150 44L94 100L150 156L150 186L126 186L83 143L40 186L3 186Z"/><path class="k-dia" d="M111.68 100L154.68 57L197.68 100L154.68 143Z"/></svg>';
  const FIT = { site: 'home', cover: '100vw', pic: '(max-width:760px) 100vw, 50vw' };
  FIT.home = '(max-width:760px) 100vw, 42vw';

  function make(C, o) {
    o = o || {};
    const S = C.site, M = C.media || {}, tagOf = id => C.tags.find(t => t.id === id), shown = C.projects.filter(p => !p.hidden);
    const proj = id => shown.find(p => p.id === id);
    const red = hex(S.accent, '#E8432E'), paper = hex(S.paper, '#F4F2EE'), ink = hex(S.ink, '#141414');

    const img = (im, sizes, eager) => {
      if (!im || !im.src) return o.preview ? '<span class="ph" aria-hidden="true"><i></i>Add a picture</span>' : '';
      const m = M[im.src] || {}, ss = m.small ? ` srcset="${esc(m.small)} 720w, ${esc(im.src)} ${m.w}w" sizes="${sizes || FIT.pic}"` : '';
      return `<img src="${esc(im.src)}"${ss}${m.w ? ` width="${m.w}" height="${m.h}"` : ''} alt="${esc(im.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
    };
    const video = (v, label) => {
      if (!v || !v.src) return o.preview ? '<span class="ph" aria-hidden="true"><i></i>Add a video</span>' : '';
      const m = M[v.src] || {};
      return `<video src="${esc(v.src)}"${v.poster ? ` poster="${esc(v.poster)}"` : ''}${m.w ? ` width="${m.w}" height="${m.h}"` : ''} muted loop playsinline preload="none" aria-label="${esc(label)}"></video>`;
    };
    const ar = v => { const m = v && M[v.src]; return m && m.w ? (m.w / m.h).toFixed(4) : '0.5625'; };
    const tag = t => `<span class="tag"><i style="background:${hex(t.color, '#6B6761')}" aria-hidden="true"></i>${esc(t.name)}</span>`;
    const tags = p => (p.tags || []).map(tagOf).filter(Boolean).map(tag).join('');
    const called = p => { const t = (p.tags || []).map(tagOf).find(t => t && t.caption); return p.name + (t ? ', ' + t.name : ''); };
    const v = n => /^[VWY]/.test(n || '') ? ' v' : '';
    const fit = (n, max) => (n || '').length > max ? ` style="--n:${(max / n.length).toFixed(3)}"` : '';
    const giant = (t, stop) => { const l = lines(t); return l.map((x, i) => `<span class="l"><span>${stop(x, i === l.length - 1)}</span></span>`).join(''); };
    const wa = (S.whatsapp || '').replace(/\D/g, '');
    const reach = () => (S.email ? `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>` : '') + (wa ? `<a href="https://wa.me/${wa}" target="_blank" rel="noopener">${esc(S.whatsapp)}</a>` : '');
    const social = () => [['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['behance', 'Behance']].map(([k, n]) => url(S[k]) ? `<a href="${esc(url(S[k]))}" target="_blank" rel="noopener">${n}</a>` : '').join('');

    // ---- parts of a custom section
    const shape = b => (b.shape && b.shape !== 'plain' ? ' is-' + b.shape : '') + (b.ratio && b.ratio !== 'auto' ? ' has-ar' : '');
    const arOf = b => b.ratio && b.ratio !== 'auto' ? ` style="--ar:${esc(b.ratio)}"` : '';
    const player = (b, label) => `<span class="media${shape(b)}"${arOf(b)}>${video(b.video, label)}</span>` + (b.video && b.video.full ? `<button class="play" type="button" data-full="${esc(b.video.full)}"><i aria-hidden="true"></i>Play with sound</button>` : '');
    const embed = u => {
      let m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/.exec(u || ''); if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1];
      m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u || ''); return m ? 'https://player.vimeo.com/video/' + m[1] : '';
    };
    const card = c => {
      const h = url(c.link), t = h ? 'a' : 'div', pic = c.video && c.video.src ? `<span class="media">${video(c.video, c.title)}</span>` : c.image && c.image.src || o.preview ? `<span class="media">${img(c.image, FIT.home)}</span>` : '';
      return `<li class="card"><${t} class="card-in"${h ? ` href="${esc(h)}"${ext(h)}` : ''}>${pic}${c.title ? `<h3>${esc(c.title)}</h3>` : ''}${c.text ? `<p>${rich(c.text)}</p>` : ''}</${t}></li>`;
    };
    const BLOCK = {
      heading: b => b.text ? `<h2 class="cb h h-${b.size || 'l'}">${lines(b.text).map(l => `<span>${rich(l)}</span>`).join('')}</h2>` : '',
      sub: b => b.text ? `<p class="cb sub">${lines(b.text).map(rich).join('<br>')}</p>` : '',
      text: b => b.text ? `<div class="cb txt">${paras(b.text)}</div>` : '',
      image: b => { const i = img(b.image, FIT.pic); return i && `<figure class="cb pic-b"><span class="media${shape(b)}"${arOf(b)}>${i}</span>${b.caption ? `<figcaption class="cap">${esc(b.caption)}</figcaption>` : ''}</figure>`; },
      video: b => (b.video && b.video.src) || o.preview ? `<figure class="cb pic-b clip">${player(b, b.caption)}${b.caption ? `<figcaption class="cap">${esc(b.caption)}</figcaption>` : ''}</figure>` : '',
      embed: b => { const u = embed(b.url); return u ? `<figure class="cb pic-b"><span class="media has-ar" style="--ar:${esc(b.ratio && b.ratio !== 'auto' ? b.ratio : '16/9')}"><iframe src="${u}" title="${esc(b.caption || 'Video')}" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></span>${b.caption ? `<figcaption class="cap">${esc(b.caption)}</figcaption>` : ''}</figure>` : o.preview ? '<figure class="cb pic-b"><span class="media has-ar" style="--ar:16/9"><span class="ph"><i></i>Paste a YouTube or Vimeo link</span></span></figure>' : ''; },
      button: b => { const h = url(b.link); return b.text && (h || o.preview) ? `<p class="cb act"><a class="btn b-${b.look || 'solid'}" href="${esc(h || '#')}"${ext(h)}>${esc(b.text)}</a></p>` : ''; },
      cards: b => (b.items || []).length ? `<div class="cb cards c-${b.cols || '3'}"><ul class="track">${b.items.map(card).join('')}</ul></div>` : '',
      list: b => (b.items || []).length ? `<dl class="cb rows">${b.items.map(i => `<div><dt>${esc(i.title)}</dt><dd>${rich(i.text)}</dd></div>`).join('')}</dl>` : '',
      quote: b => b.text ? `<figure class="cb quote"><blockquote>${rich(b.text)}</blockquote>${b.by ? `<figcaption class="cap">${esc(b.by)}</figcaption>` : ''}</figure>` : '',
      faq: b => (b.items || []).length ? `<div class="cb qa">${b.items.map(i => `<details><summary>${esc(i.title)}<i aria-hidden="true"></i></summary>${paras(i.text)}</details>`).join('')}</div>` : '',
      projects: b => { const l = shown.filter(p => !b.tag || (p.tags || []).includes(b.tag)); return l.length ? `<div class="cb cards c-${b.cols || '3'}"><ul class="track">${l.map(p => `<li class="card"><a class="card-in" href="${p.file}"><span class="media">${img(p.peek, FIT.home)}</span><h3>${esc(p.name)}</h3><p>${tags(p)}</p></a></li>`).join('')}</ul></div>` : ''; },
      line: () => '<hr class="cb rule">',
      space: b => `<div class="gap gap-${b.size || 'm'}" aria-hidden="true"></div>`
    };
    const MEDIA = { image: 1, video: 1, embed: 1 };

    // ---- sections
    const SEC = {
      hero: s => { const l = lines(s.title); return ['hero', `<div class="hero-pic">${img(s.image, FIT.home, true)}</div>
<p class="hero-note">${esc(s.note)}</p>
<h1 class="giant">${l.map((x, i) => { const w = x.split(' '), last = w.pop(); return `<span class="l"><span>${w.length ? esc(w.join(' ')) + ' ' : ''}<span class="br">${esc(last)}${i === l.length - 1 ? `<i class="stop"${rover ? ' data-stop="0"' : ''} aria-hidden="true"></i>` : ''}</span></span></span>`; }).join('')}</h1>`]; },
      say: s => ['say grid', `<i class="slot"${rover ? ' data-stop="1"' : ''} aria-hidden="true"></i>
<p class="lit">${esc(s.text)}</p>`],
      work: s => {
        const used = C.tags.filter(t => shown.some(p => (p.tags || []).includes(t.id)));
        const filter = s.filter !== false && used.length > 1 ? `<div class="filter" role="group" aria-label="Show projects by type"><button type="button" class="on" data-tag="" aria-pressed="true">All</button>${used.map(t => `<button type="button" data-tag="${esc(t.id)}" aria-pressed="false">${tag(t)}</button>`).join('')}</div>` : '';
        const shots = (s.shots || []).filter(x => proj(x.project) && x.image && x.image.src);
        return ['work', `<div class="grid"><h2 class="head">${esc(s.heading)}<i class="slot"${rover ? ' data-stop="2"' : ''} aria-hidden="true"></i></h2></div>
${filter}<ul class="index">
${shown.map((p, i) => `<li data-tags="${esc((p.tags || []).join(' '))}"><a class="row${i ? '' : ' is-on'}" href="${p.file}"><span class="row-red" aria-hidden="true"></span><span class="row-name${v(p.name)}"${fit(p.name, 9)}>${esc(p.name)}</span><span class="row-meta"><span>${esc(p.kind)}</span><span class="tags">${tags(p)}</span></span><span class="peek ${p.peekShape || 'tall'}">${img(p.peek, FIT.home)}</span></a></li>`).join('\n')}
</ul>` + (shots.length ? `
<div class="shots grid">
${shots.map((x, i) => `<a class="shot s${i % 4 + 1}" href="${proj(x.project).file}"><span class="open">${img(x.image, FIT.home)}</span><span class="cap">${esc(called(proj(x.project)))}</span></a>`).join('\n')}
</div>` : '')];
      },
      films: s => {
        const strip = (s.strip || []).filter(x => proj(x.project) && x.video && x.video.src);
        return ['films', `<div class="pin"><div class="stage clip">
<h2 class="split"><span>${esc(s.word1)}</span> <span>${esc(s.word2)}</span></h2>
<div class="win"><canvas class="win-side" width="2" height="1" aria-hidden="true"></canvas><div class="solo-film">${video(s.video, s.label)}</div><div class="win-red" aria-hidden="true"></div></div>
${s.video && s.video.full ? `<button class="play film-play" type="button" data-full="${esc(s.video.full)}"><i aria-hidden="true"></i>${esc(s.button || 'Play with sound')}</button>` : ''}
</div></div>` + (strip.length ? `
<div class="strip">
${strip.map((x, i) => { const p = proj(x.project), r = ar(x.video); return `<a class="film f${i}${r > 1 ? ' is-wide' : ''}" style="--ar:${r}" href="${p.file}">${video(x.video, called(p) + '. ' + x.caption)}<span class="cap">${esc(called(p))}<span>${esc(x.caption)}</span></span></a>`; }).join('\n')}
</div>` : '')];
      },
      does: s => ['does grid', `<h2 class="head">${esc(s.heading)}</h2>
<dl>
${(s.items || []).map(i => `<div><dt>${esc(i.title)}</dt><dd>${rich(i.text)}</dd></div>`).join('\n')}
</dl>`],
      contact: s => ['contact', `<div class="field" aria-hidden="true"></div>
<div class="grid contact-in">
<h2 class="giant">${giant(s.title, (x, last) => esc(x) + (last ? '<i class="stop" aria-hidden="true"></i>' : ''))}</h2>
<p class="contact-note">${esc(s.note)}</p>
<div class="contact-links"><a class="start" href="contact.html">${esc(s.button)}</a>${reach()}<p>${esc(s.reply)}</p>${social() ? `<p class="social">${social()}</p>` : ''}</div>
</div>`],
      idea: s => ['idea grid', `<p>${esc(s.text)}</p>`],
      reel: s => { const n = (s.clips || []).length, wide = n === 1 && ar(s.clips[0].video) > 1; const look = n > 1 ? 'duo' : wide ? (s.look === 'inset' ? 'inset' : 'wide') : 'solo';
        return ['reel grid ' + look, `<h2 class="head">${esc(s.heading)}</h2>${(s.clips || []).map(c => `<figure class="clip"><span class="screen" style="--ar:${ar(c.video)}">${video(c.video, c.title)}</span><figcaption><span>${esc(c.title)}${c.small ? `<small>${esc(c.small)}</small>` : ''}</span>${c.video && c.video.full ? `<button class="play" type="button" data-full="${esc(c.video.full)}"><i aria-hidden="true"></i>${esc(c.button || 'Play with sound')}</button>` : ''}</figcaption></figure>`).join('')}`]; },
      pics: s => ['pics grid', (s.items || []).filter(x => o.preview || x.image && x.image.src).map((x, i) => { const p = x.place && x.place.length === 4 ? x.place : [[1, 5, 0, ''], [9, 4, 22, 'pr'], [3, 3, 0, 'pl'], [7, 6, 10, '']][i % 4]; return `<figure class="pic ${p[3]}" style="--c:${+p[0]};--s:${+p[1]};--t:${+p[2]}"><span class="open">${img(x.image)}</span>${x.caption ? `<figcaption class="cap">${esc(x.caption)}</figcaption>` : ''}</figure>`; }).join(''), 'aria-label="Pictures"'],
      guide: s => { const it = (s.items || []).filter(x => x.image && x.image.src), col = (s.colours || []).filter(c => hex(c.hex)), f = lines(s.fonts);
        return ['guide grid n' + it.length, `<h2 class="head">${esc(s.heading)}</h2>${it.map((x, i) => `<figure class="g g${i + 1}${i > 6 ? ' g-more' : ''}">${img({ src: x.image.src, alt: x.image.alt || 'Brand guide: ' + (x.caption || '') }, '(max-width:760px) 50vw, 24vw')}<figcaption class="cap">${esc(x.caption)}</figcaption></figure>`).join('')}
${col.length ? `<ul class="swatches" aria-label="Brand colours">${col.map(c => `<li${lum(c.hex) > .82 ? ' class="pale"' : ''}><i style="background:${c.hex}"></i><span>${esc(c.name)}<small>${c.hex}</small></span></li>`).join('')}</ul>` : ''}
${f.length ? `<div class="faces"><p>Typefaces</p><p>${f.map(x => `<span>${esc(x)}</span>`).join('')}</p></div>` : ''}`]; },
      custom: s => {
        const bl = (s.blocks || []).filter(b => !b.hidden && BLOCK[b.type]), out = b => { const h = BLOCK[b.type](b); return h; };
        const ly = s.layout || 'stack', media = bl.filter(b => MEDIA[b.type]), rest = bl.filter(b => !MEDIA[b.type]);
        const bg = { paper: '', ink: ink, red: red, custom: hex(s.bgHex) }[s.bg || 'paper'] || '';
        const fg = bg ? (lum(bg) > .3 || (s.bg === 'red') ? '#141414' : '#F4F2EE') : '';
        const kiteCol = bg && Math.abs(lum(bg) - lum(red)) < .06 ? fg : '';
        let body;
        if (ly === 'side') body = `<div class="cs-text">${rest.map(out).join('')}</div><div class="cs-media">${media.map(out).join('')}</div>`;
        else if (ly === 'cover') body = `<div class="cs-back">${media.slice(0, 1).map(out).join('')}</div><div class="cs-text">${rest.map(out).join('')}</div>`;
        else body = bl.map(out).join('');
        if (!body.replace(/<\/?div[^>]*>/g, '').trim() && !o.preview) return null;
        const cls = `cs ly-${ly} at-${s.mediaSide || 'right'} al-${s.align || 'left'} w-${s.width || 'full'} pad-${s.pad || 'm'}${bg ? ' has-bg' : ''}${s.card ? ' as-card' : ''}`;
        const fx = s.fx && s.fx !== 'none' ? ` data-fx="${esc(s.fx)}"${s.auto ? ' data-auto' : ''}` : '';
        return [cls, `<div class="cs-in">${body}</div>`, `${bg ? `style="--paper:${bg};--ink:${fg};--grey:${fg}${kiteCol ? ';--red:' + kiteCol : ''}" ` : ''}${fx}`.trim()];
      }
    };
    let rover = false;
    const section = s => {
      if (s.hidden || !SEC[s.type]) return '';
      const r = SEC[s.type](s); if (!r) return '';
      const nav = { work: 'work', films: 'films', contact: 'contact' }[s.type];
      const enter = s.enter && s.enter !== 'none' ? ` data-enter="${esc(s.enter)}"${s.speed && s.speed !== 'normal' ? ` data-speed="${esc(s.speed)}"` : ''}` : '';
      return `<section class="${r[0]}"${nav ? ` data-sec="${nav}"` : ''}${enter}${r[2] ? ' ' + r[2] : ''}${o.preview ? ` data-sid="${esc(s.id)}"` : ''}>${r[1]}\n</section>`;
    };

    // ---- whole pages
    const base = o.url || S.url;
    const head = (t, d, page, f, extra) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(d)}">
<meta name="theme-color" content="${paper}">
${f === null ? '<meta name="robots" content="noindex">\n' : `<link rel="canonical" href="${esc(S.url + f)}">\n<meta property="og:url" content="${esc(base + f)}">\n`}<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(S.name)}">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${esc(base + (extra || S.share.src))}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="icons/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="preload" href="f/inter-tight.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="sections.css">
<style>html,html.pre::before{background:${paper}}html.from-red::before{background:${red}}.B{--paper:${paper};--ink:${ink};--red:${red}}</style>
<script src="start.js"></script>
</head>
<body data-page="${esc(page)}"${S.opening === false ? ' data-opening="off"' : ''} data-email="${esc(S.email)}" data-whatsapp="${esc(S.whatsapp)}">
<a class="skip" href="#main">Skip to content</a>
<div class="B">
`;
    const nav = inner => `<header class="nav"><div class="cq"><div class="nav-in">
<a class="logo" href="index.html" aria-label="${esc(S.name)}, home">${K}</a>
<nav aria-label="Main">${inner}</nav>
</div></div></header>
`;
    const end = js => `</main>
</div>
${(js || []).concat('site.js', 'fx.js').map(j => `<script src="${j}" defer></script>`).join('\n')}
</body>
</html>
`;
    const home = () => {
      const vis = C.home.filter(s => !s.hidden), at = t => vis.findIndex(s => s.type === t), a = at('hero');
      rover = a >= 0 && at('say') === a + 1 && at('work') === a + 2;
      const has = t => vis.some(s => s.type === t), b = (t, n) => has(t) ? `<button type="button" data-to="${t}">${n}</button>` : '';
      const intro = S.opening === false || o.preview ? '' : `<button class="intro" type="button" aria-label="Tap to open the site"><span class="ig" aria-hidden="true"><span class="ig-red"></span></span>${K.replace('class="mark"', 'class="intro-k"')}<span class="eye" aria-hidden="true"></span><span class="eye" aria-hidden="true"></span><span class="intro-label">Tap to open</span></button>\n`;
      return head(S.title, S.description, 'home', '') + intro + nav(b('work', 'Work') + b('films', 'Films') + (has('contact') ? b('contact', 'Contact') : '<a href="contact.html">Contact</a>')) +
        `<main id="main" tabindex="-1" class="cq">\n${vis.map(section).filter(Boolean).join('\n')}\n` + end();
    };
    const project = p => {
      rover = false;
      const list = shown.length ? shown : [p], n = list[(list.findIndex(x => x.id === p.id) + 1) % list.length], more = n && n.id !== p.id;
      const fact = (k, x) => x ? `<div><dt>${k}</dt><dd>${x}</dd></div>` : '', l = url(p.link);
      return head(p.seoTitle || `${p.name}, ${String(p.kind || 'project').toLowerCase()} | ${S.name}`, p.seoText || p.lead, p.id, p.file) +
        nav('<a href="index.html">Home</a><a href="index.html#work">Work</a><a href="contact.html">Contact</a>') +
        `<main id="main" tabindex="-1" class="cq project p-${esc(p.id)}">
<section class="top grid"${o.preview ? ' data-sid="top"' : ''}>
<h1 class="name${v(p.name)}"${fit(p.name, 9)}><span class="l"><span>${esc(p.name)}</span></span></h1>
<dl class="facts">${fact('Kind', esc(p.kind))}${fact('Type', tags(p) && `<span class="tags">${tags(p)}</span>`)}${fact('Year', esc(p.year))}${fact('Scope', esc(p.scope))}${fact('Website', l && `<a href="${esc(l)}" target="_blank" rel="noopener">${esc(l.replace(/^https?:\/\/(www\.)?|\/$/g, ''))}</a>`)}</dl>
<div class="intro-text"><p class="lead">${esc(p.lead)}</p>${paras(p.about)}</div>
</section>
${p.cover && p.cover.src || o.preview ? `<div class="cover open" style="--r:${esc(p.coverRatio || '16/9')}">${img(p.cover, FIT.cover, true)}</div>\n` : ''}${(p.sections || []).map(section).filter(Boolean).join('\n')}
${more ? `<a class="next row" href="${n.file}"><span class="row-red" aria-hidden="true"></span><span class="next-label">Next project</span><span class="row-name${v(n.name)}"${fit(n.name, 9)}>${esc(n.name)}</span><span class="row-meta"><span>${esc(n.kind)}</span><span class="tags">${tags(n)}</span></span></a>\n` : ''}<footer class="foot grid" data-sec="contact"><p><a class="start" href="contact.html">Start a project</a></p><p>${reach()}${social()}</p></footer>
` + end();
    };
    const contact = () => { const c = C.contact; rover = false;
      return head(`Start a project | ${S.name}`, 'Answer a few quick questions and send Kenny your project on WhatsApp or by email. He replies within one business day.', 'contact', 'contact.html') +
        nav('<a href="index.html">Home</a><a href="index.html#work">Work</a><a href="contact.html" aria-current="page">Contact</a>') +
        `<main id="main" tabindex="-1" class="cq ask-page">
<section class="ask-top grid"><h1 class="giant">${giant(c.title, x => esc(x))}</h1>
<p class="ask-note">${esc(c.note)}</p></section>
<section class="ask grid"><div id="enquiry" class="eq"><noscript><p>Write to ${reach()}</p></noscript></div></section>
${(c.faq || []).length ? `<section class="faq grid"><h2 class="head">${esc(c.faqHeading)}</h2><div class="qa">${c.faq.map(x => `<details><summary>${esc(x.q)}<i aria-hidden="true"></i></summary>${paras(x.a)}</details>`).join('')}</div></section>\n` : ''}<footer class="foot grid"><p>${esc(c.foot)}</p><p>${reach()}${social()}</p></footer>
` + end(['enquiry.js']); };
    const lost = () => head(`Page not found | ${S.name}`, 'This page has moved or never existed.', '404', null) + nav('<a href="index.html">Home</a><a href="index.html#work">Work</a><a href="contact.html">Contact</a>') +
      '<main id="main" tabindex="-1" class="cq lost"><h1 class="giant">Wrong<br>move<i class="stop" aria-hidden="true"></i></h1><p>This page has moved or never existed. <a href="index.html">Go to the home page</a></p>\n' + end();
    return { home, project, contact, lost, shown, all: () => {
      const f = { 'index.html': home(), 'contact.html': contact(), '404.html': lost() };
      shown.forEach(p => { f[p.file] = project(p); });
      f['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ['', ...shown.map(p => p.file), 'contact.html'].map(x => `<url><loc>${esc(S.url + x)}</loc></url>\n`).join('') + '</urlset>\n';
      return f;
    } };
  }
  const api = { make, url, esc, embedOk: u => /youtu\.?be|vimeo\.com/.test(u || '') };
  if (typeof module !== 'undefined') module.exports = api; else root.K3Render = api;
})(typeof window !== 'undefined' ? window : globalThis);
