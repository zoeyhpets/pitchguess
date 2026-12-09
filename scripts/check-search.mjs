// Run with a local production preview and an isolated Chrome debugging session:
// node scripts/check-search.mjs http://localhost:4173/pitchguess/ http://localhost:9222 [capture-directory]
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import roster from '../src/data/players.json' with {type: 'json'};
import metadata from '../src/data/datasetMetadata.json' with {type: 'json'};
import {dailyAnswer, utcDay} from '../src/utils/game.js';
import {setTimeout as pause} from 'node:timers/promises';

const [url, debuggerUrl, captureDirectory] = process.argv.slice(2);
const target = await fetch(debuggerUrl + '/json/new?about:blank', {method: 'PUT', signal: AbortSignal.timeout(8000)}).then(r => r.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await Promise.race([
  new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, {once: true});
    socket.addEventListener('error', reject, {once: true});
  }),
  pause(8000, undefined, {ref: false}).then(() => {throw new Error('Chrome debugger connection timed out');}),
]);
let sequence = 0;
const pending = new Map();
socket.onmessage = ({data}) => {
  const {id, result, error} = JSON.parse(data);
  if (!pending.has(id)) return;
  const {resolve, reject, timer} = pending.get(id);
  clearTimeout(timer);
  pending.delete(id);
  if (error) reject(new Error(error.message));
  else resolve(result);
};
function send(method, params = {}) {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Chrome command timed out: ' + method));
    }, 8000);
    pending.set(id, {resolve, reject, timer});
    socket.send(JSON.stringify({id, method, params}));
  });
}
async function js(expression) {
  const reply = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
  assert.ok(!reply.exceptionDetails, JSON.stringify(reply.exceptionDetails));
  return reply.result.value;
}
async function until(expression) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await js(`Boolean(${expression})`)) return;
    await pause(50);
  }
  assert.fail(expression);
}
try {
  for (const width of [1280, 663, 320, 390]) {
    const touch = width < 500;
    await send('Emulation.setDeviceMetricsOverride', {width, height: 844, mobile: touch, deviceScaleFactor: 1});
    await send('Emulation.setTouchEmulationEnabled', {enabled: touch});
    await send('Page.navigate', {url});
    await until("document.querySelector('.mode-entry button')");
    await js('localStorage.clear()');
    await send('Page.reload');
    await until("document.querySelector('.mode-entry button')");
    const mode = width === 320 ? 'Daily' : 'Unlimited';
    await js(`[...document.querySelectorAll('.mode-entry button')].find(b=>b.textContent.includes('${mode}')).click()`);
    await until("document.querySelector('#guess')");
    await js("document.querySelector('#guess').focus()");
    await send('Input.insertText', {text: 'ma'});
    await until("document.querySelectorAll('[role=option]').length > 5");
    await js("document.querySelector('#suggestions').scrollTop = 100");
    await until("document.querySelector('#suggestions').scrollTop > 0");
    await js("document.querySelector('#guess').select()");
    await send('Input.insertText', {text: 'KaNe'});
    await until("document.querySelector('[role=option] strong')?.textContent === 'Harry Kane'");
    await js("document.querySelector('[role=option]').scrollIntoView({block:'center'})");
    const point = await js(`(()=> {
      const button = document.querySelector('[role=option]');
      const rect = button.getBoundingClientRect();
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      return {x, y, height: rect.height, visible: button.contains(document.elementFromPoint(x,y))};
    })()`);
    assert.ok(point.visible && point.height >= 44);
    const {x, y} = point;
    if (touch) {
      // Reproduce a mobile input losing focus between pointerdown and click.
      await js("document.querySelector('[role=option]').addEventListener('pointerdown', () => document.querySelector('#guess').blur(), {once:true})");
      await send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y}]});
      await send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    } else {
      for (const type of ['mousePressed','mouseReleased'])
        await send('Input.dispatchMouseEvent', {type, x, y, button:'left', clickCount:1});
    }
    await until("document.querySelector('#guess').value === 'Harry Kane' && document.querySelector('#suggestions').hidden");
    assert.equal(await js("document.querySelectorAll('.guess-grid tbody tr').length"), 0);
    await js("document.querySelector('#guess-form [type=submit]').click()");
    await until("document.querySelectorAll('.guess-grid tbody tr').length === 1");
    assert.equal(await js("getComputedStyle(document.querySelector('.latest-guess')).display === 'none'"), width === 1280);
    console.log(mode, width, 'selection and single guess passed');
  }
  const click = selector => js(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const state = () => js("JSON.parse(localStorage.getItem('pitchguess:v1'))");
  const text = selector => js(`document.querySelector(${JSON.stringify(selector)})?.innerText`);
  const button = name => js(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim() === ${JSON.stringify(name)}).click()`);
  const key = async name => {
    const code = {Enter: 13, Escape: 27, ArrowDown: 40}[name];
    await send('Input.dispatchKeyEvent', {type: 'keyDown', key: name, windowsVirtualKeyCode: code});
    await send('Input.dispatchKeyEvent', {type: 'keyUp', key: name, windowsVirtualKeyCode: code});
  };
  async function search(query) {
    await js("document.querySelector('#guess').focus(); document.querySelector('#guess').select()");
    await send('Input.insertText', {text: query});
  }
  async function guess(name) {
    await search(name);
    await js(`[...document.querySelectorAll('[role=option]:not(:disabled)')].find(b=>b.querySelector('strong').textContent === ${JSON.stringify(name)}).click()`);
    await button('Submit guess');
  }
  async function capture(name) {
    if (!captureDirectory) return;
    await mkdir(captureDirectory, {recursive: true});
    const {data} = await send('Page.captureScreenshot', {format: 'png'});
    await writeFile(join(captureDirectory, name + '.png'), Buffer.from(data, 'base64'));
  }
  async function verifyLatest(name, count) {
    assert.equal(await js("document.querySelector('.guess-grid tbody').rows.length"), count);
    assert.equal(await js(`(() => {
      const panel = document.querySelector('.latest-guess');
      const tiles = [...panel.querySelectorAll('dl > div')];
      const last = [...document.querySelector('.guess-grid tbody').rows[${count - 1}].cells].slice(1);
      const box = panel.getBoundingClientRect();
      return getComputedStyle(panel).display !== 'none' && box.right <= innerWidth && box.left >= 0 &&
        panel.querySelector('h3').innerText.includes(${JSON.stringify(name)}) && tiles.length === 6 &&
        new Set(tiles.map(tile=>tile.offsetTop)).size === 2 &&
        tiles.every((tile, index) => tile.scrollWidth <= tile.clientWidth &&
          tile.querySelector('dd').innerText === last[index].innerText &&
          last[index].classList.contains(tile.className));
    })()`), true);
    assert.match(await text('.latest-guess ul'), /Target age:.*\nTarget shirt number:/s);
  }
  for (const width of [320, 390]) {
    await send('Emulation.setDeviceMetricsOverride', {width, height: 844, mobile: true, deviceScaleFactor: 1});
    await js('localStorage.clear()');
    await send('Page.reload');
    await until("document.querySelector('#league')");
    await js("document.querySelector('#league').value = 'Premier League'; document.querySelector('#league').dispatchEvent(new Event('change', {bubbles:true}))");
    await button('Start Unlimited Practice');
    const initial = await state();
    const answer = roster.find(player => player.id === initial.practiceRound.answerId);
    assert.equal(initial.practiceRound.league, 'Premier League');
    assert.equal(answer.league, 'Premier League');
    assert.equal(await text('.practice-scope'), 'The mystery player is in the Premier League. You can guess players from any Big Five league.');
    await capture('pitchguess-league-explanation-' + width);
    for (const alias of ['Gabriel Magal', 'Gabriel Magalhaes']) {
      await search(alias);
      assert.match(await text('#suggestions'), /Gabriel · Arsenal F.C. · Premier League/);
    }
    await capture('pitchguess-gabriel-alias-' + width);
    await button('Submit guess');
    assert.equal(await text('#search-message'), 'Choose a player from the suggestions before submitting.');
    await search('xyzqv123');
    await button('Submit guess');
    assert.equal(await text('#search-message'), 'No players found. Try a shorter name or a different spelling.');
    await search('Mbappe');
    assert.match(await text('#suggestions'), /Kylian Mbappé.*Ethan Mbappé/s);
    // Use an exact full name to make keyboard ordering independent of other surname matches.
    await search('Kylian Mbappé');
    await key('ArrowDown');
    await key('Enter');
    assert.equal(await js("document.querySelector('#guess').value"), 'Kylian Mbappé');
    await button('Submit guess');
    await verifyLatest('Kylian Mbappé', 1);
    assert.equal(await js("document.activeElement.id"), 'guess');
    await search('Kylian Mbappé');
    assert.equal(await js("document.querySelector('[role=option]').disabled"), true);
    assert.match(await text('#suggestions'), /Already guessed/);
    await capture('pitchguess-already-guessed-' + width);
    await key('ArrowDown');
    assert.equal(await js("document.querySelector('#guess').hasAttribute('aria-activedescendant')"), false);
    await button('Submit guess');
    assert.match(await text('#search-message'), /already guessed this player/);
    await verifyLatest('Kylian Mbappé', 1);
    await guess('Vinícius Júnior');
    await guess('Lamine Yamal');
    await verifyLatest('Lamine Yamal', 3);
    await button('Reveal hint');
    assert.equal(await text('.hint'), 'League: Premier League');
    const before = await state();
    await click('.mode-switch button:first-child');
    await click('.mode-switch button:last-child');
    assert.deepEqual((await state()).practiceRound, before.practiceRound);
    await send('Page.reload');
    await until("document.querySelector('.resume-practice')");
    await button('Resume Premier League Practice');
    await verifyLatest('Lamine Yamal', 3);
    assert.equal((await text('#attempts-left')).toLowerCase(), '5 attempts left');
    assert.equal(await text('.hint'), 'League: Premier League');
    assert.deepEqual(await state(), before);
    assert.match(await text('#deduction-count'), /possible answers? remaining/);
    await js("document.querySelector('.latest-guess').scrollIntoView({block:'center'})");
    await capture('pitchguess-resumed-round-' + width);
    for (const name of ['Harry Kane', 'Jude Bellingham', 'Antonio Rüdiger', 'David Herold']) await guess(name);
    await verifyLatest('David Herold', 7);
    assert.equal(await js(`(() => {
      const wrap = document.querySelector('.table-wrap');
      const player = wrap.querySelector('tbody th');
      const left = player.getBoundingClientRect().left;
      wrap.scrollLeft = wrap.scrollWidth;
      return wrap.scrollLeft > 0 && Math.abs(left - player.getBoundingClientRect().left) < 1 &&
        getComputedStyle(player).position === 'sticky';
    })()`), true);
    await guess('Raphinha');
    assert.equal((await text('#result-title')).toLowerCase(), 'full time');
    assert.equal((await text('.revealed-name')).toLowerCase(), answer.name.toLowerCase());
    assert.equal((await state()).practice.played, 1);
    assert.equal(await js("document.querySelector('#guess') === null"), true);
    await send('Browser.grantPermissions', {origin: new URL(url).origin, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite']});
    await button('Copy results');
    await until("document.querySelector('#result [role=status]').innerText === 'Results copied.'");
    assert.match(await js('navigator.clipboard.readText()'), /X\/8.*1 Nation · 2 League · 3 Club/s);
    await js("Object.defineProperty(navigator, 'clipboard', {value:{writeText:()=>Promise.reject(new Error('Denied'))}, configurable:true})");
    await button('Copy results');
    await until("document.querySelector('#result textarea')?.value.includes('X/8')");
    await button('Play again');
    assert.match(await text('#guess-counter'), /00\/08/);
    const next = await state();
    assert.notEqual(next.practiceRound.answerId, answer.id);
    assert.equal(next.practiceRound.league, 'Premier League');
    await guess(roster.find(player => player.id === next.practiceRound.answerId).name);
    assert.equal((await text('#result-title')).toLowerCase(), 'player identified');
    assert.equal((await state()).practice.played, 2);
    assert.equal((await state()).practice.won, 1);
    console.log(width, 'six rendered clues at guesses 1, 3 and 7; alias, errors, filter, same answer after refresh, hint, sticky history, win, loss, replay, and sharing passed');
  }

  for (const width of [1280, 390]) {
    const mobile = width < 500;
    await send('Emulation.setDeviceMetricsOverride', {width, height: 844, mobile, deviceScaleFactor: 1});
    await send('Emulation.setTouchEmulationEnabled', {enabled: mobile});
    const today = utcDay();
    const yesterday = utcDay(new Date(Date.now() - 86400000));
    const answerId = dailyAnswer(today, metadata.version, metadata.answerIds);
    const answer = roster.find(player => player.id === answerId);
    const prior = {played: 1, won: 1, streak: 1, best: 1, distribution: [1, 0, 0, 0, 0, 0, 0, 0]};
    const seeded = {daily: {[yesterday]: {
      answerId, version: metadata.version, guesses: [answerId], hint: null,
    }}, practice: prior};
    await js(`localStorage.setItem('pitchguess:v1', ${JSON.stringify(JSON.stringify(seeded))})`);
    await send('Page.reload');
    await until("document.querySelector('#league')");
    await button('Start Daily Challenge');
    await guess(answer.name === 'Harry Kane' ? 'Kylian Mbappé' : 'Harry Kane');
    const before = await state();
    const openSurrender = () => js("document.querySelector('.give-up-trigger').focus(); document.querySelector('.give-up-trigger').click()");
    assert.equal(await js(`(() => {
      const surrender = document.querySelector('.give-up-trigger');
      const submit = document.querySelector('#guess-form button[type=submit]');
      const box = surrender.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth && box.height >= 44 &&
        getComputedStyle(surrender).backgroundColor !== getComputedStyle(submit).backgroundColor;
    })()`), true);
    await openSurrender();
    assert.equal(await js("document.querySelector('.give-up-dialog').open && document.activeElement.textContent === 'Keep playing'"), true);
    assert.match(await text('#give-up-description'), /counts as a loss.*undo/);
    assert.equal(await js(`(() => {
      const dialog = document.querySelector('.give-up-dialog');
      const box = dialog.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth && dialog.scrollWidth <= dialog.clientWidth;
    })()`), true);
    await capture('pitchguess-surrender-dialog-' + width);
    await button('Keep playing');
    assert.equal(await js("!document.querySelector('.give-up-dialog').open && document.activeElement.matches('.give-up-trigger')"), true);
    assert.deepEqual(await state(), before);
    await openSurrender();
    await key('Escape');
    await until("!document.querySelector('.give-up-dialog').open");
    assert.deepEqual(await state(), before);
    assert.match(await text('#deduction-count'), /possible answers? remaining/);
    assert.equal(await js("document.querySelector('#result') === null"), true);

    await openSurrender();
    await click('.give-up-confirm');
    assert.equal((await text('#result-title')).toLowerCase(), 'round surrendered');
    assert.equal((await text('.revealed-name')).toLowerCase(), answer.name.toLowerCase());
    assert.match(await text('#guess-counter'), /01\/08/);
    assert.equal(await js("document.activeElement.id === 'result-title' && document.querySelector('#guess') === null"), true);
    assert.equal((await state()).daily[today].surrendered, true);
    await button('Copy results');
    await until("document.querySelector('#result [role=status]').innerText === 'Results copied.'");
    const share = await js('navigator.clipboard.readText()');
    assert.match(share, /1\/8 · Gave up/);
    assert.ok(!share.includes(answer.name));
    assert.equal(share.split('\n').filter(line => /^[🟩🟨⬛]+$/u.test(line)).length, 1);
    await capture('pitchguess-surrender-result-' + width);
    await send('Page.reload');
    await until("document.querySelector('#league')");
    assert.deepEqual(await js("[...document.querySelectorAll('.statistics-scoreline dd')].map(node=>node.innerText)"), ['2', '50%', '0']);
    await button('Start Daily Challenge');
    assert.equal((await text('#result-title')).toLowerCase(), 'round surrendered');
    assert.equal(await js("document.querySelector('.give-up-trigger') === null && document.querySelector('#guess') === null"), true);
    assert.equal((await text('#again')).toLowerCase(), 'play unlimited');
    await button('Play Unlimited');
    const activePractice = await state();
    const practiceId = activePractice.practiceRound.answerId;
    await openSurrender();
    await button('Keep playing');
    assert.deepEqual(await state(), activePractice);
    await openSurrender();
    await click('.give-up-confirm');
    assert.match(await text('#guess-counter'), /00\/08/);
    assert.match(await text('.history-empty'), /No guesses submitted/);
    assert.deepEqual((await state()).practice, {...prior, played: 2, streak: 0});
    assert.equal((await state()).practiceRound.surrendered, true);
    const finished = await state();
    await send('Page.reload');
    await until("document.querySelector('#league')");
    await button('View last practice result');
    assert.equal((await text('#result-title')).toLowerCase(), 'round surrendered');
    assert.equal((await text('.revealed-name')).toLowerCase(), roster.find(player => player.id === practiceId).name.toLowerCase());
    assert.deepEqual(await state(), finished);
    await button('Play again');
    const replay = await state();
    assert.notEqual(replay.practiceRound.answerId, practiceId);
    assert.deepEqual(replay.practiceRound.guesses, []);
    assert.equal(replay.practiceRound.surrendered, undefined);
    assert.deepEqual(replay.practice, finished.practice);
    console.log(width, 'surrender in both modes, button and Escape cancellation, focus, refresh, stats, sharing, and replay passed');
  }

} finally {
  socket.close();
  await fetch(debuggerUrl + '/json/close/' + target.id, {signal: AbortSignal.timeout(8000)});
}
