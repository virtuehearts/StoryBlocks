const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
const storage = new Map(); let fetchCalls = 0;
const ctx = vm.createContext({
  console, TextEncoder, Uint8Array, Uint32Array, DataView, Math, JSON, Date,
  setTimeout, clearTimeout, setInterval, clearInterval, AbortController,
  crypto: require('node:crypto').webcrypto,
  localStorage: { getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
  fetch: async () => {
    fetchCalls++;
    return { ok: true, json: async () => ({ model: 'stub/free', choices: [{ message: { content: 'The keeper crossed the flooded plaza, lantern high, and the water gave back a different reflection. A bell that had never been cast began to toll below.\n\nCHOICE: Follow the bell under the water\nCHOICE: Climb to the dry bell tower' } }] }) };
  }
});
vm.runInContext(fs.readFileSync('identity.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync('engine.js', 'utf8'), ctx);
const run = s => vm.runInContext(s, ctx);
(async () => {
  run("SB.loadIdentity();SB.loadChain();SB.ensureGenesis()");
  run("SB.saveSettings({mode:'openrouter',key:'sk-or-test',temperature:.7,localSize:'auto'})");
  let st = run("SB.createStory({title:'Fifteen Turns',genre:'science fiction',plot:'A keeper crosses a flooded plaza.',pages:3})");
  for (let i = 0; i < 15; i++) {
    let out = await run(`SB.generate(SB.getStory('${st.id}'))`);
    assert.equal(out.choices.length, 2, 'two choices turn ' + (i + 1));
    let path = run(`SB.currentPath(SB.getStory('${st.id}'))`);
    let last = path[path.length - 1];
    let via = last && last.chosen !== null && last.chosen !== undefined ? last.choices[last.chosen] : '';
    let b = run(`SB.addBlock(SB.getStory('${st.id}'),{parent:${last ? `'${last.id}'` : 'null'},via:${JSON.stringify(via)},title:${JSON.stringify(out.title)},content:${JSON.stringify(out.content)},choices:${JSON.stringify(out.choices)}})`);
    run(`SB.choose(SB.getStory('${st.id}'),'${b.id}',${i % 2})`);
  }
  let path = run(`SB.currentPath(SB.getStory('${st.id}'))`);
  assert.equal(path.length, 15, 'path length 15 after 15 turns');
  let v = run(`SB.verifyStory(SB.getStory('${st.id}'))`);
  assert.ok(v.ok, 'story verifies after 15 turns: ' + JSON.stringify(v));
  assert.equal(fetchCalls, 15, 'one model call per turn');


  // custom 280-char decision: cap, seal, continue, verify
  let out3=await run(`SB.generate(SB.getStory('${st.id}'))`);
  let path3=run(`SB.currentPath(SB.getStory('${st.id}'))`);
  let last3=path3[path3.length-1];
  let b3=run(`SB.addBlock(SB.getStory('${st.id}'),{parent:'${last3.id}',via:${JSON.stringify(last3.choices[last3.chosen])},title:'Gate',content:'Two gates stood open.',choices:['Left','Right']})`);
  let long="Elara refuses both gates and broadcasts the Guardian's own source code to every terminal in the flooded city, signing it with her name so no one can pretend they did not see it, then walks into the plaza unarmed to talk. "+'x'.repeat(200);
  let r1=run(`SB.addCustomChoice(SB.getStory('${st.id}'),'${b3.id}',${JSON.stringify(long)})`);
  assert.ok(r1&&r1.added,'custom choice added');
  assert.equal(r1.block.choices[r1.index].length,280,'custom choice capped at 280');
  run(`SB.choose(SB.getStory('${st.id}'),'${b3.id}',${r1.index})`);
  let msgs=run(`SB.buildMessages(SB.getStory('${st.id}'))`);
  assert.ok(msgs[1].content.includes('broadcasts the Guardian'),'next prompt carries the custom decision');
  let out4=await run(`SB.generate(SB.getStory('${st.id}'))`);
  assert.equal(out4.choices.length,2,'story continues after custom decision');
  let v2=run(`SB.verifyStory(SB.getStory('${st.id}'))`);
  assert.ok(v2.ok,'verify ok after custom decision: '+JSON.stringify(v2));

  async function* goodGen() {
    yield { choices: [{ delta: { content: 'The bell ' } }] };
    yield { choices: [{ delta: { content: 'tolled twice.' } }] };
  }
  ctx.__fake = { chat: { completions: { create: async () => goodGen() } }, interruptGenerate() { this.stopped = true; } };
  let streamed = '';
  ctx.__hooks = { stream: t => { streamed = t; }, text: () => {} };
  let text = await run("SB.streamLocal(__fake,[{role:'user',content:'x'}],.7,100,__hooks)");
  assert.equal(text, 'The bell tolled twice.', 'stream assembles text');
  assert.equal(streamed, 'The bell tolled twice.', 'stream hook saw full text');

  async function* stallGen() {
    yield { choices: [{ delta: { content: 'Once ' } }] };
    await new Promise(r => setTimeout(r, 300));
    yield { choices: [{ delta: { content: 'more' } }] };
  }
  ctx.__stall = { chat: { completions: { create: async () => stallGen() } }, interruptGenerate() { this.stopped = true; } };
  ctx.__hooks2 = { stallMs: 120, text: () => {} };
  let stalled = false;
  try { await run("SB.streamLocal(__stall,[{role:'user',content:'x'}],.7,100,__hooks2)"); }
  catch (e) { stalled = /stalled/.test(e.message); }
  assert.ok(stalled, 'stall watchdog aborts a hung generation');
  assert.ok(ctx.__stall.stopped, 'interruptGenerate called on stall');

  console.log('PASS: 15-turn story loop (generate+choose+seal+verify), streaming assembly, stall watchdog');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
