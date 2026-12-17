// Reads X archive files, or pasted page text, and works out who doesn't follow you back.
const WANTED = /(^|\/)(follower|following)(-part\d+)?\.js$/;
const BAD_ZIP = "Couldn't open that zip. It may be incomplete. Download it again, or extract it and choose follower.js and following.js.";

// Minimal ZIP reader: only pulls out the files we need, so large archives are fine.
async function unzip(file, step) {
  const view = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer());
  step('Opening the zip…');
  const tail = await view(Math.max(0, file.size - 65557), file.size);
  let p = tail.byteLength - 22;
  while (p >= 0 && tail.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw new Error(BAD_ZIP);
  const count = tail.getUint16(p + 10, true), size = tail.getUint32(p + 12, true), start = tail.getUint32(p + 16, true);
  if (start === 0xffffffff || count === 0xffff)
    throw new Error('This zip is too large to open here. Extract it and choose follower.js and following.js from the data folder.');
  const dir = await view(start, start + size), out = [];
  for (let o = 0, i = 0; i < count; i++) {
    const method = dir.getUint16(o + 10, true), csize = dir.getUint32(o + 20, true);
    const n = dir.getUint16(o + 28, true), x = dir.getUint16(o + 30, true), c = dir.getUint16(o + 32, true);
    const local = dir.getUint32(o + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, o + 46, n));
    o += 46 + n + x + c;
    if (!WANTED.test(name)) continue;
    step(`Reading ${name.split('/').pop()}…`);
    const head = await view(local, local + 30);
    const from = local + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    let data = file.slice(from, from + csize);
    if (method === 8) data = await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    out.push({ name, text: await data.text() });
  }
  return out;
}

async function compare(files, step = () => {}) {
  const parts = [];
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      try { parts.push(...await unzip(f, step)); }
      catch (e) { throw /zip/i.test(e.message) ? e : new Error(BAD_ZIP); }
    } else {
      step(`Reading ${f.name}…`);
      parts.push({ name: f.name, text: await f.text() });
    }
  }
  const followers = new Map(), following = new Map();
  let gotFollowers = false, gotFollowing = false;
  for (const { name, text } of parts) {
    const m = text.match(/^\s*window\.YTD\.(follower|following)\.part\d+\s*=\s*/);
    if (!m) continue;
    const kind = m[1], map = kind === 'follower' ? followers : following;
    let list;
    try { list = JSON.parse(text.slice(m[0].length).replace(/;\s*$/, '')); }
    catch { throw new Error(`${name.split('/').pop()} looks cut off or edited. Use the original file from X.`); }
    if (kind === 'follower') gotFollowers = true; else gotFollowing = true;
    for (const item of list) {
      const id = String(item?.[kind]?.accountId);
      if (/^\d+$/.test(id)) map.set(id, { id, label: 'ID ' + id, link: 'https://x.com/intent/user?user_id=' + id });
    }
  }
  if (!gotFollowers || !gotFollowing) {
    const missing = !gotFollowers && !gotFollowing ? 'follower.js and following.js' : gotFollowers ? 'following.js' : 'follower.js';
    throw new Error(`I couldn't find ${missing}. Choose the whole zip from X, or both files together.`);
  }
  return {
    followers: followers.size, following: following.size, followerList: [...followers.values()],
    rows: [...following.values()].filter(u => !followers.has(u.id)),
  };
}

// Accounts that followed you in the older archive and don't in the newer one.
function lost(older, newer) {
  const now = new Set(newer.followerList.map(u => u.id));
  return older.followerList.filter(u => !now.has(u.id));
}

// Text copied from x.com/<you>/following. Each entry reads: name, @handle, [Follows you], Following.
function parsePaste(text, found = new Map()) {
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  lines.forEach((line, i) => {
    const m = line.match(/^@(\w{1,15})(?=$|\s|Follow)/);
    if (!m) return;
    const near = [line.slice(m[0].length)];
    for (let j = i + 1; j < lines.length && j <= i + 3 && !lines[j].startsWith('@'); j++) near.push(lines[j]);
    const block = near.join('\n');
    if (!/(^|\n|you)\s*Following(\n|$)/.test(block)) return; // skips your own header and "Who to follow"
    found.set(m[1].toLowerCase(), { handle: m[1], followsYou: /Follows you/.test(block) });
  });
  return found;
}
if (typeof module !== 'undefined') module.exports = { compare, lost, parsePaste };
