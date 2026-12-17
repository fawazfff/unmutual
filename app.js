const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ticks are kept in this browser only.
let saved = [];
try { saved = JSON.parse(localStorage.getItem('unmutual') || '[]'); } catch {}
const done = new Set(saved);
const save = () => { try { localStorage.setItem('unmutual', JSON.stringify([...done].filter(id => !id.startsWith('sample')))); } catch {} };

let notBack = [], gone = [], tab = 'notBack', current = null, pasted = new Map(), shown = 100, skipped = new Set();
const rows = () => tab === 'gone' ? gone : notBack;

function mark(id, on) { on ? done.add(id) : done.delete(id); save(); render(); review(); }

function openLink(u, text, cls) {
  if (!u.link) return Object.assign(document.createElement('span'), { className: cls + ' off', textContent: 'Sample' });
  return Object.assign(document.createElement('a'), { href: u.link, target: '_blank', rel: 'noopener', textContent: text, className: cls });
}

function render() {
  const q = $('q').value.trim().toLowerCase(), hide = $('hide').checked;
  const match = rows().filter(u => u.label.toLowerCase().includes(q) && !(hide && done.has(u.id)));
  $('list').replaceChildren(...match.slice(0, shown).map((u, i) => {
    const li = document.createElement('li');
    li.className = done.has(u.id) ? 'done' : '';
    li.style.animationDelay = Math.min(i, 12) * 35 + 'ms';
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: done.has(u.id), ariaLabel: 'Done ' + u.label });
    box.onchange = () => mark(u.id, box.checked);
    const span = Object.assign(document.createElement('span'), { className: 'who', textContent: u.label });
    li.append(box, span, openLink(u, 'Open', 'btn'));
    return li;
  }));
  $('more').hidden = match.length <= shown;
}

const next = () => rows().find(u => !done.has(u.id) && !skipped.has(u.id));

// Review mode: one account at a time.
function review() {
  $('review').hidden = !rows().length;
  if (!rows().length) return;
  if (!next() && skipped.size) skipped = new Set();
  current = next() || null;
  const count = rows().filter(r => done.has(r.id)).length;
  $('r-count').textContent = `${count} of ${rows().length} done`;
  $('r-bar').style.transform = `scaleX(${count / rows().length})`;
  $('r-name').textContent = current ? current.label : 'You reached the end of the list.';
  $('r-open').replaceChildren(...(current ? [openLink(current, 'Open profile', 'btn dark big')] : []));
  $('r-done').hidden = $('r-skip').hidden = !current;
}
$('r-done').onclick = () => current && mark(current.id, true);
$('r-skip').onclick = () => { if (current) { skipped.add(current.id); review(); } };

function countUp(el, to) {
  if (to === null) return el.textContent = '–';
  if (calm) return el.textContent = to;
  const start = performance.now();
  (function tick(now) {
    const t = Math.min(1, Math.max(0, now - start) / 900);
    el.textContent = Math.round(to * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(tick);
  })(start);
}

function switchTab(name) {
  tab = name; shown = 100; skipped = new Set(); $('q').value = '';
  $('tab-back').setAttribute('aria-pressed', name === 'notBack');
  $('tab-gone').setAttribute('aria-pressed', name === 'gone');
  render(); review();
}

function show({ following, followers, rows: list }, left, note) {
  notBack = list; gone = left || [];
  $('results').hidden = false;
  $('tabs').hidden = !left;
  $('tab-gone').textContent = `Unfollowed you (${gone.length})`;
  countUp($('s-following'), following);
  countUp($('s-followers'), followers);
  countUp($('s-rows'), list.length);
  $('msg').textContent = note || (list.length ? '' : 'Everyone you follow follows you back.');
  switchTab('notBack');
}

function fail(message) {
  $('msg').textContent = message;
  $('msg').className = 'error';
}
const busy = on => { $('busy').hidden = !on; $('file').disabled = $('old').disabled = on; };
const step = text => { $('msg').className = ''; $('msg').textContent = text; };

let latest = null, older = null;
async function load(files, isOld) {
  if (!files.length) return;
  busy(true); step('Reading your files…');
  try {
    const r = await compare(files, step);
    if (isOld) older = r; else latest = r;
    if (!latest) return step('Older archive added. Now choose your new one.');
    show(latest, older && lost(older, latest));
    $('old-box').hidden = false;
  } catch (err) {
    $('results').hidden = true;
    fail(err.message);
  } finally { busy(false); }
}
$('file').onchange = e => { load([...e.target.files]); e.target.value = ''; };
$('old').onchange = e => { load([...e.target.files], true); e.target.value = ''; };

const drop = $('drop');
drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); load([...e.dataTransfer.files]); };

$('paste-add').onclick = () => {
  const before = pasted.size;
  parsePaste($('paste').value, pasted);
  if (pasted.size === before && !parsePaste($('paste').value).size)
    return fail("No accounts found in that text. Copy from your Following page with X set to English.");
  $('paste').value = '';
  const all = [...pasted.values()];
  latest = older = null; $('old-box').hidden = true; step('');
  show({
    following: all.length, followers: null,
    rows: all.filter(u => !u.followsYou).map(u => ({ id: '@' + u.handle.toLowerCase(), label: '@' + u.handle, link: 'https://x.com/' + u.handle })),
  }, null, `${all.length} accounts read so far. Scroll further on X, copy and add again until this matches your Following count.`);
};

$('sample').onclick = () => {
  const make = n => ({ id: 'sample-' + n, label: '@sample_account_' + n, link: null });
  latest = older = null; $('old-box').hidden = true; step('');
  show({ following: 48, followers: 39, rows: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(make) }, [10, 11].map(make), 'This is made-up sample data.');
  $('results').scrollIntoView();
};

$('tab-back').onclick = () => switchTab('notBack');
$('tab-gone').onclick = () => switchTab('gone');
$('q').oninput = $('hide').onchange = () => { shown = 100; render(); };
$('more').onclick = () => { shown += 100; render(); };
$('csv').onclick = () => {
  const body = 'account,profile_link,done\n' + rows().map(u => `${u.label},${u.link || ''},${done.has(u.id) ? 'yes' : 'no'}`).join('\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([body], { type: 'text/csv' })), download: 'unmutual.csv' });
  a.click();
};

// Motion: reveal on scroll.
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: 0 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}
