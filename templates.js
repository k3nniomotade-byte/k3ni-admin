// The section templates, the settings each part offers and the scroll animations. Used by the admin page only.
(function () {
  const T = 'Your heading', X = 'Write a few plain sentences here.';
  const h = (text, size) => ({ type: 'heading', text: text || T, size: size || 'l' }), sub = t => ({ type: 'sub', text: t || 'Your subheading' }), tx = t => ({ type: 'text', text: t || X });
  const im = o => Object.assign({ type: 'image', image: null, ratio: 'auto', shape: 'plain', caption: '' }, o), vi = o => Object.assign({ type: 'video', video: null, ratio: 'auto', shape: 'plain', caption: '' }, o);
  const btn = o => Object.assign({ type: 'button', text: 'Start a project', link: 'contact.html', look: 'solid' }, o);
  const cd = (n, o) => Object.assign({ type: 'cards', cols: '3', items: Array.from({ length: n }, (_, i) => ({ image: null, title: 'Card ' + (i + 1), text: '', link: '' })) }, o);
  const s = o => Object.assign({ type: 'custom', layout: 'stack', align: 'left', width: 'full', pad: 'm', bg: 'paper', enter: 'rise', speed: 'normal', fx: 'none', blocks: [] }, o);
  const list = [
    ['Picture and text', [
      ['Text left, picture right', s({ layout: 'side', mediaSide: 'right', blocks: [h(), sub(), tx(), im({ ratio: '4/5' })] })],
      ['Picture left, text right', s({ layout: 'side', mediaSide: 'left', enter: 'kite', blocks: [h(), tx(), btn({ look: 'text' }), im({ ratio: '4/5' })] })],
      ['Card with text and picture', s({ layout: 'side', mediaSide: 'right', card: true, blocks: [h('', 'm'), tx(), im({ ratio: '1/1' })] })],
      ['Text on a picture', s({ layout: 'cover', pad: 'n', fx: 'parallax', blocks: [h('', 'xl'), sub(), im()] })],
      ['Text stays, pictures pass', s({ layout: 'side', fx: 'sticky', blocks: [h(), tx(), im({ ratio: '4/5' }), im({ ratio: '4/5' }), im({ ratio: '4/5' })] })]
    ]],
    ['Text', [
      ['Heading and text', s({ width: 'medium', blocks: [h(), sub(), tx()] })],
      ['Big statement', s({ pad: 'l', enter: 'none', fx: 'fill', blocks: [h('One sentence that says what this is about.', 'm')] })],
      ['Moving headline', s({ pad: 's', enter: 'none', fx: 'marquee', blocks: [h('Your headline', 'xl')] })],
      ['List', s({ enter: 'rise', blocks: [h('', 'm'), { type: 'list', items: [{ title: 'First', text: X }, { title: 'Second', text: X }, { title: 'Third', text: X }] }] })],
      ['Quote', s({ pad: 'l', enter: 'lines', bg: 'ink', blocks: [{ type: 'quote', text: 'What someone said, in their own words.', by: 'Their name and role' }] })],
      ['Questions and answers', s({ blocks: [h('Questions', 'm'), { type: 'faq', items: [{ title: 'A question people ask', text: X }, { title: 'Another question', text: X }] }] })]
    ]],
    ['Pictures', [
      ['One large picture', s({ width: 'bleed', pad: 's', enter: 'none', fx: 'zoom', blocks: [im({ ratio: '16/9' })] })],
      ['Picture opens from the kite', s({ pad: 's', enter: 'none', fx: 'kite', blocks: [h('', 'm'), im()] })],
      ['Picture carousel', s({ fx: 'carousel', enter: 'fade', blocks: [h('', 'm'), cd(5)] })],
      ['3D carousel', s({ fx: 'coverflow', enter: 'fade', align: 'center', blocks: [h('', 'm'), cd(5)] })],
      ['Sideways gallery', s({ fx: 'sideways', enter: 'fade', pad: 's', blocks: [h('', 'm'), cd(5)] })],
      ['Moving row of pictures', s({ fx: 'marquee', enter: 'fade', blocks: [cd(5, { cols: '4' })] })]
    ]],
    ['Video', [
      ['Large video', s({ width: 'bleed', pad: 's', enter: 'none', fx: 'tilt', blocks: [vi()] })],
      ['Text and tall video', s({ layout: 'side', mediaSide: 'right', blocks: [h(), tx(), vi({ ratio: '9/16', shape: 'round' })] })],
      ['YouTube or Vimeo', s({ blocks: [h('', 'm'), { type: 'embed', url: '', ratio: '16/9', caption: '' }] })]
    ]],
    ['Cards and projects', [
      ['Three cards', s({ blocks: [h('', 'm'), cd(3)] })],
      ['Cards that stack up', s({ fx: 'stack', enter: 'none', blocks: [h('', 'm'), cd(4)] })],
      ['Project cards', s({ blocks: [h('More work', 'm'), { type: 'projects', tag: '', cols: '3' }] })]
    ]],
    ['Finish', [
      ['Call to action', s({ pad: 'l', bg: 'red', align: 'center', enter: 'bounce', blocks: [h('Have an idea?', 'l'), sub('Tell me what you are making.'), btn()] })],
      ['Empty section', s({ blocks: [] })]
    ]]
  ];
  const sel = (k, label, options) => ({ k, label, t: 'select', options }), t = (k, label, x) => Object.assign({ k, label, t: 'text' }, x), a = (k, label, x) => Object.assign({ k, label, t: 'area' }, x);
  const ratio = sel('ratio', 'Shape of the frame', [['auto', 'As it is'], ['4/5', 'Tall 4:5'], ['9/16', 'Phone 9:16'], ['1/1', 'Square'], ['3/2', 'Photo 3:2'], ['16/9', 'Wide 16:9'], ['21/9', 'Cinema 21:9']]);
  const shape = sel('shape', 'Corners', [['plain', 'Square'], ['round', 'Rounded'], ['kite', 'Kite']]);
  const cols = sel('cols', 'Cards in a row', [['2', '2'], ['3', '3'], ['4', '4']]);
  const fmt = 'Use **stars** for bold and [words](address) for a link.';
  const blocks = {
    heading: ['Heading', [a('text', 'Text', { rows: 2 }), sel('size', 'Size', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Giant']])], () => h()],
    sub: ['Subheading', [a('text', 'Text', { rows: 2 })], () => sub()],
    text: ['Text', [a('text', 'Text', { rows: 5, hint: fmt })], () => tx()],
    image: ['Picture', [{ k: 'image', label: 'Picture', t: 'image' }, ratio, shape, t('caption', 'Caption')], () => im()],
    video: ['Video', [{ k: 'video', label: 'Video', t: 'video' }, ratio, shape, t('caption', 'Caption')], () => vi()],
    embed: ['YouTube or Vimeo', [t('url', 'Link to the video', { ph: 'https://youtu.be/...' }), ratio, t('caption', 'Caption')], () => ({ type: 'embed', url: '', ratio: '16/9', caption: '' })],
    button: ['Button', [t('text', 'Words on the button'), { k: 'link', label: 'Where it goes', t: 'link' }, sel('look', 'Style', [['solid', 'Filled'], ['line', 'Outline'], ['text', 'Underlined']])], () => btn()],
    cards: ['Cards', [cols, { k: 'items', label: 'Cards', t: 'items', one: 'card', title: 'title', make: () => ({ image: null, title: 'New card', text: '', link: '' }), fields: [{ k: 'image', label: 'Picture', t: 'image' }, { k: 'video', label: 'Video in place of the picture', t: 'video' }, t('title', 'Title'), a('text', 'Text', { rows: 3 }), { k: 'link', label: 'Link', t: 'link' }] }], () => cd(3)],
    projects: ['Project cards', [{ k: 'tag', label: 'Show projects tagged', t: 'tag' }, cols], () => ({ type: 'projects', tag: '', cols: '3' })],
    list: ['List', [{ k: 'items', label: 'Lines', t: 'items', one: 'line', title: 'title', make: () => ({ title: 'New line', text: '' }), fields: [t('title', 'Title'), a('text', 'Text', { rows: 3 })] }], () => ({ type: 'list', items: [{ title: 'First', text: X }] })],
    quote: ['Quote', [a('text', 'Quote', { rows: 4 }), t('by', 'Who said it')], () => ({ type: 'quote', text: 'What someone said, in their own words.', by: '' })],
    faq: ['Questions', [{ k: 'items', label: 'Questions', t: 'items', one: 'question', title: 'title', make: () => ({ title: 'New question', text: '' }), fields: [t('title', 'Question'), a('text', 'Answer', { rows: 4 })] }], () => ({ type: 'faq', items: [{ title: 'A question people ask', text: X }] })],
    line: ['Line', [], () => ({ type: 'line' })],
    space: ['Space', [sel('size', 'Height', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']])], () => ({ type: 'space', size: 'm' })]
  };
  const style = [
    sel('layout', 'Layout', [['stack', 'One column'], ['side', 'Picture beside text'], ['cover', 'Text on a picture']]),
    Object.assign(sel('mediaSide', 'Picture side', [['left', 'Left'], ['right', 'Right']]), { when: x => x.layout === 'side' }),
    { k: 'card', label: 'Put it in a tinted card', t: 'toggle', when: x => x.layout === 'side' },
    Object.assign(sel('align', 'Align', [['left', 'Left'], ['center', 'Middle'], ['right', 'Right']]), { when: x => x.layout !== 'side' }),
    Object.assign(sel('width', 'Width', [['narrow', 'Narrow'], ['medium', 'Medium'], ['full', 'Full'], ['bleed', 'Edge to edge']]), { when: x => x.layout === 'stack' || !x.layout }),
    Object.assign(sel('pad', 'Space above and below', [['n', 'None'], ['s', 'Small'], ['m', 'Medium'], ['l', 'Large']]), { when: x => x.layout !== 'cover' }),
    Object.assign(sel('bg', 'Background', [['paper', 'Paper'], ['ink', 'Black'], ['red', 'Red'], ['custom', 'My colour']]), { when: x => x.layout !== 'cover' }),
    { k: 'bgHex', label: 'Background colour', t: 'color', when: x => x.bg === 'custom' && x.layout !== 'cover' }
  ];
  const vid = { k: 'video', label: 'Video', t: 'video' }, pic = { k: 'image', label: 'Picture', t: 'image' };
  // the sections the site was designed with
  const built = {
    hero: ['Opening picture and title', [a('title', 'Title, one line each', { rows: 2 }), a('note', 'Small note', { rows: 2 }), pic]],
    say: ['Statement', [a('text', 'Text', { rows: 5 })]],
    work: ['Selected work', [t('heading', 'Heading'), { k: 'filter', label: 'Let people filter by tag', t: 'toggle', on: true }, { k: 'shots', label: 'Large pictures under the list (computers only)', t: 'items', one: 'picture', make: () => ({ project: '', image: null }), title: 'project', fields: [{ k: 'project', label: 'Project', t: 'project' }, pic] }]],
    films: ['Film in the kite', [t('word1', 'First word'), t('word2', 'Second word'), Object.assign({}, vid, { label: 'Film inside the kite' }), t('button', 'Button words'), { k: 'strip', label: 'Films under it', t: 'items', one: 'film', title: 'caption', make: () => ({ project: '', video: null, caption: 'New film' }), fields: [{ k: 'project', label: 'Project', t: 'project' }, vid, t('caption', 'Caption')] }]],
    does: ['What I do', [t('heading', 'Heading'), { k: 'items', label: 'Services', t: 'items', one: 'service', title: 'title', make: () => ({ title: 'New service', text: '' }), fields: [t('title', 'Name'), a('text', 'Text', { rows: 3 })] }]],
    contact: ['Contact', [a('title', 'Title, one line each', { rows: 2 }), a('note', 'Text', { rows: 3 }), t('button', 'Main link words'), t('reply', 'Line under the addresses')]],
    idea: ['Big statement', [a('text', 'Text', { rows: 4 })], () => ({ type: 'idea', text: 'The idea in one sentence.' })],
    reel: ['Films', [t('heading', 'Heading'), { k: 'clips', label: 'Films', t: 'items', one: 'film', title: 'title', make: () => ({ video: null, title: 'New film', small: '' }), fields: [vid, t('title', 'Title'), t('small', 'Length or note')] }], () => ({ type: 'reel', heading: 'The film', clips: [{ video: null, title: 'Launch film', small: '' }] })],
    pics: ['Pictures', [{ k: 'items', label: 'Pictures', t: 'items', one: 'picture', title: 'caption', make: () => ({ image: null, caption: '' }), fields: [pic, t('caption', 'Caption')] }], () => ({ type: 'pics', items: [1, 2, 3, 4].map(() => ({ image: null, caption: '' })) })],
    guide: ['Brand guide', [t('heading', 'Heading'), { k: 'items', label: 'Guide pages', t: 'items', one: 'page', title: 'caption', make: () => ({ image: null, caption: '' }), fields: [pic, t('caption', 'Caption')] }, { k: 'colours', label: 'Colours', t: 'items', one: 'colour', title: 'name', make: () => ({ name: 'New colour', hex: '#E8432E' }), fields: [t('name', 'Name'), { k: 'hex', label: 'Colour', t: 'color' }] }, a('fonts', 'Typefaces, one on each line', { rows: 2 })], () => ({ type: 'guide', heading: 'Brand guide', items: [], colours: [], fonts: '' })]
  };
  const enter = [['none', 'Off'], ['fade', 'Fade in'], ['rise', 'Rise'], ['left', 'From left'], ['right', 'From right'], ['grow', 'Grow'], ['blur', 'Focus'], ['lines', 'Line by line'], ['wipe', 'Wipe'], ['kite', 'Kite opens'], ['flip', 'Flip up'], ['bounce', 'Bounce']];
  // needs: what the section must hold for the movement to work
  const has = (x, ...k) => (x.blocks || []).some(b => !b.hidden && k.includes(b.type)), stack = x => (x.layout || 'stack') === 'stack';
  const cards = [x => has(x, 'cards', 'projects'), 'Add a Cards part first'], media = [x => has(x, 'image', 'video', 'embed'), 'Add a picture or video first'];
  const fx = [['none', 'Off'], ['parallax', 'Parallax', x => has(x, 'image', 'video', 'cards', 'projects'), media[1]], ['zoom', 'Zoom in', x => media[0](x) && x.layout !== 'cover', 'Add a picture beside or under the text'], ['kite', 'Open from kite', x => stack(x) && media[0](x), 'Needs a picture in the One column layout'], ['tilt', '3D tilt', x => media[0](x) && x.layout !== 'cover', 'Add a picture beside or under the text'],
    ['fill', 'Words fill in', x => has(x, 'heading', 'sub', 'text', 'quote'), 'Add some text first'], ['sticky', 'Text stays', x => x.layout === 'side' && x.blocks.filter(b => ['image', 'video', 'embed'].includes(b.type)).length > 1, 'Needs Picture beside text, with two or more pictures'],
    ['carousel', 'Carousel', ...cards], ['coverflow', '3D carousel', ...cards], ['sideways', 'Sideways scroll', ...cards], ['stack', 'Cards stack up', ...cards], ['marquee', 'Endless row', x => has(x, 'cards', 'projects', 'heading'), 'Add Cards or a heading first']];
  const SAMPLE = [T, 'Your subheading', X, 'Your headline', 'One sentence that says what this is about.', 'What someone said, in their own words.', 'Their name and role', 'A question people ask', 'Another question', 'The idea in one sentence.', 'New card', 'New line', 'New question', 'New service'];
  window.K3Kit = { list, blocks, style, built, enter, fx, SAMPLE };
})();
