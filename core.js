// Reads X archive files and works out who doesn't follow you back.
const WANTED = /(^|\/)(follower|following)(-part\d+)?\.js$/;

// Minimal ZIP reader: only pulls out the files we need, so large archives are fine.
async function unzip(file) {
  const view = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer());
  const tail = await view(Math.max(0, file.size - 65557), file.size);
  let p = tail.byteLength - 22;
  while (p >= 0 && tail.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw new Error("That doesn't look like a zip file.");
  const count = tail.getUint16(p + 10, true), size = tail.getUint32(p + 12, true), start = tail.getUint32(p + 16, true);
  if (start === 0xffffffff || count === 0xffff)
    throw new Error('This zip is very large. Extract it and choose follower.js and following.js from the data folder.');
  const dir = await view(start, start + size), out = [];
  for (let o = 0, i = 0; i < count; i++) {
    const method = dir.getUint16(o + 10, true), csize = dir.getUint32(o + 20, true);
    const n = dir.getUint16(o + 28, true), x = dir.getUint16(o + 30, true), c = dir.getUint16(o + 32, true);
    const local = dir.getUint32(o + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, o + 46, n));
    o += 46 + n + x + c;
    if (!WANTED.test(name)) continue;
    const head = await view(local, local + 30);
    const from = local + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    let data = file.slice(from, from + csize);
    if (method === 8) data = await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    out.push({ name, text: await data.text() });
  }
  return out;
}

async function compare(files) {
  const parts = [];
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) parts.push(...await unzip(f));
    else parts.push({ name: f.name, text: await f.text() });
  }
  const followers = new Map(), following = new Map();
  let gotFollowers = false, gotFollowing = false;
  for (const { text } of parts) {
    const m = text.match(/^\s*window\.YTD\.(follower|following)\.part\d+\s*=\s*/);
    if (!m) continue;
    const kind = m[1], map = kind === 'follower' ? followers : following;
    if (kind === 'follower') gotFollowers = true; else gotFollowing = true;
    for (const item of JSON.parse(text.slice(m[0].length).replace(/;\s*$/, ''))) {
      const id = String(item[kind].accountId);
      if (/^\d+$/.test(id)) map.set(id, { id, link: 'https://x.com/intent/user?user_id=' + id });
    }
  }
  if (!gotFollowers || !gotFollowing)
    throw new Error('I need both follower.js and following.js (or the whole archive zip).');
  return {
    followers: followers.size, following: following.size,
    rows: [...following.values()].filter(u => !followers.has(u.id)),
  };
}
if (typeof module !== 'undefined') module.exports = { compare };
