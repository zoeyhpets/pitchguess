// Run with a local production preview and an isolated Chrome debugging session:
// node scripts/check-search.mjs http://localhost:4173/pitchguess/ http://localhost:9222
import assert from 'node:assert/strict';
import {setTimeout as pause} from 'node:timers/promises';

const [url, debuggerUrl] = process.argv.slice(2);
const target = await fetch(debuggerUrl + '/json/new?about:blank', {method: 'PUT'}).then(r => r.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(resolve => socket.addEventListener('open', resolve, {once: true}));
let sequence = 0;
const pending = new Map();
socket.onmessage = ({data}) => {
  const {id, result, error} = JSON.parse(data);
  if (!pending.has(id)) return;
  const {resolve, reject} = pending.get(id);
  pending.delete(id);
  if (error) reject(new Error(error.message));
  else resolve(result);
};
function send(method, params = {}) {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    pending.set(id, {resolve, reject});
    socket.send(JSON.stringify({id, method, params}));
  });
}
async function js(expression) {
  const reply = await send('Runtime.evaluate', {expression, returnByValue: true});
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
  for (const width of [1280, 320, 390]) {
    const touch = width < 500;
    await send('Emulation.setDeviceMetricsOverride', {width, height: 844, mobile: touch, deviceScaleFactor: 1});
    await send('Emulation.setTouchEmulationEnabled', {enabled: touch});
    await send('Page.navigate', {url});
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
    console.log(mode, width, 'selection and single guess passed');
  }
} finally {
  socket.close();
  await fetch(debuggerUrl + '/json/close/' + target.id);
}
