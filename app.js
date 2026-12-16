const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ticks are kept in this browser only.
let saved = [];
try { saved = JSON.parse(localStorage.getItem('unmutual') || '[]'); } catch {}
const done = new Set(saved);
const save = () => { try { localStorage.setItem('unmutual', JSON.stringify([...done])); } catch {} };

let rows = [], shown = 100, skipped = new Set();

function mark(id, on) { on ? done.add(id) : done.delete(id); save(); render(); review(); }

function render() {
  const q = $('q').value.trim(), hide = $('hide').checked;
  const match = rows.filter(u => u.id.includes(q) && !(hide && done.has(u.id)));
  $('list').replaceChildren(...match.slice(0, shown).map((u, i) => {
    const li = document.createElement('li');
    li.className = done.has(u.id) ? 'done' : '';
    li.style.animationDelay = Math.min(i, 12) * 35 + 'ms';
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: done.has(u.id), ariaLabel: 'Done ' + u.id });
    box.onchange = () => mark(u.id, box.checked);
    const span = Object.assign(document.createElement('span'), { textContent: 'ID ' + u.id });
    const a = Object.assign(document.createElement('a'), { href: u.link, target: '_blank', rel: 'noopener', textContent: 'Open', className: 'btn' });
    li.append(box, span, a);
    return li;
  }));
  $('more').hidden = match.length <= shown;
}

const next = () => rows.find(u => !done.has(u.id) && !skipped.has(u.id));

// Review mode: one account at a time.
function review() {
  if (!rows.length) { $('review').hidden = true; return; }
  $('review').hidden = false;
  if (!next() && skipped.size) skipped = new Set();
  const u = next(), count = rows.filter(r => done.has(r.id)).length;
  $('r-count').textContent = `${count} of ${rows.length} done`;
  $('r-bar').style.transform = `scaleX(${count / rows.length})`;
  $('r-name').textContent = u ? 'Account ' + u.id : 'You reached the end of the list.';
  for (const id of ['r-open', 'r-done', 'r-skip']) $(id).hidden = !u;
  if (u) $('r-open').href = u.link;
}
$('r-done').onclick = () => mark(next().id, true);
$('r-skip').onclick = () => { skipped.add(next().id); review(); };

function countUp(el, to) {
  if (calm) return el.textContent = to;
  const start = performance.now();
  (function tick(now) {
    const t = Math.min(1, Math.max(0, now - start) / 900);
    el.textContent = Math.round(to * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(tick);
  })(start);
}

async function load(files) {
  if (!files.length) return;
  $('results').hidden = true;
  $('msg').textContent = 'Reading your files…';
  try {
    const r = await compare(files);
    rows = r.rows; shown = 100; skipped = new Set();
    $('results').hidden = false;
    countUp($('s-following'), r.following);
    countUp($('s-followers'), r.followers);
    countUp($('s-rows'), rows.length);
    $('msg').textContent = rows.length ? '' : 'Everyone you follow follows you back.';
    render(); review();
  } catch (err) { $('msg').textContent = err.message; }
}
$('file').onchange = e => load([...e.target.files]);
const drop = $('drop');
drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); load([...e.dataTransfer.files]); };

$('q').oninput = $('hide').onchange = () => { shown = 100; render(); };
$('more').onclick = () => { shown += 100; render(); };
$('csv').onclick = () => {
  const body = 'account_id,profile_link,done\n' + rows.map(u => `${u.id},${u.link},${done.has(u.id) ? 'yes' : 'no'}`).join('\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([body], { type: 'text/csv' })), download: 'unmutual.csv' });
  a.click();
};

// Motion: reveal on scroll and slow parallax on the hero photo.
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: .08 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}
if (!calm) addEventListener('scroll', () => {
  if (scrollY < innerHeight) $('bg').style.transform = `translateY(${scrollY * .08}px)`;
}, { passive: true });
