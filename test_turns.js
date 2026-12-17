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
  let text = (await run("SB.streamLocal(__fake,[{role:'user',content:'x'}],.7,100,__hooks)")).text;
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

  // wedged create(): engine never returns a stream — watchdog must abandon the wait
  ctx.__wedge = { chat: { completions: { create: () => new Promise(() => {}) } }, interruptGenerate() { this.stopped = true; } };
  ctx.__hooks3 = { stallMs: 150, text: () => {} };
  let wedged = false;
  try { await run("SB.streamLocal(__wedge,[{role:'user',content:'x'}],.7,100,__hooks3)"); }
  catch (e) { wedged = /stalled/.test(e.message); }
  assert.ok(wedged, 'wedged create() is abandoned by the watchdog');

  // finish_reason is captured
  async function* finGen() {
    yield { choices: [{ delta: { content: 'Cut off mid' }, finish_reason: 'length' }] };
  }
  ctx.__fin = { chat: { completions: { create: async () => finGen() } }, interruptGenerate() {} };
  let fin = await run("SB.streamLocal(__fin,[{role:'user',content:'x'}],.7,100,__hooks)");
  assert.equal(fin.finish, 'length', 'finish_reason captured');

  // truncated CHOICE line is dropped, not sealed as a choice
  ctx.__pgText = 'Prose ends here.\nCHOICE: Run to the lab\nCHOICE: Warn the peo';
  let pg = run("SB.parseGen(__pgText,'length')");
  assert.equal(pg.choices.length, 1, 'truncated choice dropped: ' + JSON.stringify(pg.choices));
  ctx.__pgText2 = 'Prose ends here.\nCHOICE: Run to the lab\nCHOICE: Warn the people.';
  let pg2 = run("SB.parseGen(__pgText2,'length')");
  assert.equal(pg2.choices.length, 2, 'complete choices kept');
  ctx.__pgText3 = 'First sentence complete. Second sentence runs on and on without any end at all here';
  let pg3 = run("SB.parseGen(__pgText3,'length')");
  assert.equal(pg3.content, 'First sentence complete.', 'truncated prose trimmed to last complete sentence');

  // near-duplicate choices trigger the repair path (stubbed router sequence)
  let calls = 0;
  ctx.fetch = async (url, opts) => {
    calls++;
    const body = JSON.parse(opts.body);
    const isRepair = body.messages[0].content.includes('exactly two lines');
    const text = isRepair
      ? 'CHOICE: Hide in the archive\nCHOICE: Signal the fleet'
      : 'Elara reached the gate.\nCHOICE: Elara had to warn the people\nCHOICE: Elara had to warn the people of the city';
    return { ok: true, status: 200, json: async () => ({ model: 'stub', choices: [{ message: { content: text }, finish_reason: 'stop' }] }) };
  };
  run("SB.saveSettings({mode:'openrouter',key:'test-key'})");
  let st3 = run(`SB.createStory({title:'Dup Test',genre:'SF',style:'',plot:'Elara.',perspective:'third',pages:1})`);
  let gen = await run(`SB.generate(SB.getStory('${st3.id}'),()=>{})`);
  assert.equal(gen.choices.length, 2, 'two choices after repair');
  assert.ok(!gen.choices[1].includes('warn the people of the city'), 'near-duplicate replaced: ' + JSON.stringify(gen.choices));
  assert.ok(calls >= 2, 'repair call happened');

  console.log('PASS: 15-turn story loop (generate+choose+seal+verify), streaming assembly, stall watchdog, wedged-create recovery, truncation + duplicate-choice repair');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
