const assert = require('node:assert');
const { compare, lost, parsePaste } = require('./core.js');
const file = (name, text) => Object.assign(new Blob([text]), { name });
const js = (kind, ids) => file(kind + '.js', `window.YTD.${kind}.part0 = ` + JSON.stringify(ids.map(accountId => ({ [kind]: { accountId } }))));
(async () => {
  const now = await compare([js('follower', ['1', '3']), js('following', ['1', '2', '3', '4'])]);
  assert.deepStrictEqual(now.rows.map(u => u.id), ['2', '4']);
  const old = await compare([js('follower', ['1', '3', '9']), js('following', ['1'])]);
  assert.deepStrictEqual(lost(old, now).map(u => u.id), ['9']);
  await assert.rejects(compare([js('follower', ['1'])]), /following\.js/);
  await assert.rejects(compare([file('x.zip', 'nope')]), /zip/);
  await assert.rejects(compare([file('follower.js', 'window.YTD.follower.part0 = [{')]), /cut off/);
  const text = ['My Name', '@me', '10 Following', 'Ann', '@ann', 'Follows you', 'Following', 'bio with @bob', 'Ben', '@ben', 'Following', 'Cat', '@cat Follows you', 'Following', 'Who to follow', 'Dee', '@dee', 'Follow'].join('\n');
  assert.deepStrictEqual([...parsePaste(text).values()].map(u => [u.handle, u.followsYou]), [['ann', true], ['ben', false], ['cat', true]]);
  console.log('all tests pass');
})();
