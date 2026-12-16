const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const storage=new Map();
const ctx=vm.createContext({console,TextEncoder,Uint8Array,Uint32Array,DataView,Math,JSON,Date,setTimeout,clearTimeout,crypto:require('node:crypto').webcrypto,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
vm.runInContext(fs.readFileSync('identity.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('engine.js','utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);
run("SB.loadIdentity();SB.loadChain();SB.ensureGenesis()");
assert.ok(run("SB.verifyChain().ok"),'genesis verifies');
assert.equal(run("SB.CHAIN.blocks[0].payload.genesis"),'CHAMBER_ZERO_SIGNED_DISK_LOCK','genesis tag');
let st=run("SB.createStory({title:'The Last Ferry',genre:'mystery',plot:'Mara keeps the lighthouse log.',pages:1})");
let b1=run(`SB.addBlock(SB.getStory('${st.id}'),SB.generate ? {title:'Block 1',content:'The ferry came twice a day.',choices:['Take the evening ferry','Burn the log']} : null)`);
assert.ok(run(`SB.verifyStory(SB.getStory('${st.id}')).ok`),'story verifies after block');
run(`SB.choose(SB.getStory('${st.id}'),'${b1.id}',0)`);
let b2=run(`SB.addBlock(SB.getStory('${st.id}'),{parent:'${b1.id}',via:'Take the evening ferry',title:'Block 2',content:'The water kept its own counsel.',choices:['Knock first','Wait']})`);
assert.equal(run(`SB.currentPath(SB.getStory('${st.id}')).length`),2,'path follows choice');
assert.ok(run(`SB.verifyStory(SB.getStory('${st.id}')).ok`),'story verifies after choice');
// tamper content -> verify fails
run(`let s=SB.getStory('${st.id}');s.blocks[0].content='forged';SB.putStory(s)`);
assert.equal(run(`SB.verifyStory(SB.getStory('${st.id}')).ok`),false,'tampered content fails verify');
run(`let s2=SB.getStory('${st.id}');s2.blocks[0].content='The ferry came twice a day.';SB.putStory(s2)`);
// v2.1 generators: no template muse; settings migrate; OpenRouter locked to free router
assert.equal(run(`typeof SB.templateChoices`),'undefined','template muse removed');
run(`localStorage.setItem('storyblocks-settings',JSON.stringify({mode:'template',model:'some/paid-model',key:'sk-or-test'}))`);
assert.equal(run(`SB.settings().mode`),'local','legacy template mode migrates to local');
assert.equal(run(`SB.settings().model`),'openrouter/free','stored arbitrary model is never used');
run(`SB.saveSettings({mode:'openrouter',model:'openai/gpt-5',key:'sk-or-test'})`);
assert.equal(run(`SB.settings().model`),'openrouter/free','saveSettings locks the free router');
// parseGen extracts exactly two choices
let parsed=run(`SB.parseGen('The rain kept falling.\\n\\nCHOICE: Open the gate\\nCHOICE: Stay inside')`);
assert.equal(parsed.content,'The rain kept falling.','parseGen strips choice lines');
assert.equal(JSON.stringify(parsed.choices),JSON.stringify(['Open the gate','Stay inside']),'parseGen reads two choices');
// adaptive local size: phones get 1.5B, desktop-class gets 3B, explicit choice wins
run(`SB.saveSettings({mode:'local',localSize:'auto'})`);
assert.equal(run(`SB.pickLocalSize()`),'1.5b','unknown device defaults to phone-safe 1.5B');
run(`SB.saveSettings({mode:'local',localSize:'0.5b'})`);
assert.equal(run(`SB.pickLocalSize()`),'0.5b','explicit local size wins');
run(`SB.saveSettings({mode:'local',localSize:'huge'})`);
assert.equal(run(`SB.settings().localSize`),'auto','invalid local size normalizes to auto');
// local load without WebGPU fails honestly (Node has no navigator.gpu)
let localErr=run(`SB.loadLocal().then(()=>null).catch(e=>e.message)`);
localErr.then(m=>assert.ok(/WebGPU/.test(m),'local load reports missing WebGPU'));
// with a fake GPU adapter but no reachable engine library, the fallback
// chain exhausts sizes and the error routes to the free router
ctx.navigator={gpu:{requestAdapter:async()=>({})},userAgent:'Mozilla/5.0 (Linux; Android 14) Mobile'};
run(`SB.resetLocal();SB.saveSettings({mode:'local',localSize:'auto'})`);
let chainErr=run(`SB.loadLocal().then(()=>null).catch(e=>e.message)`);
chainErr.then(m=>{assert.ok(/free router/.test(m),'exhausted local load routes to free router');assert.equal(run(`SB.localStatus().state`),'error','local state is error after exhaustion')});
// OpenRouter generation always sends openrouter/free (mocked fetch)
run(`SB.saveSettings({mode:'openrouter',key:'sk-or-test'})`);
let sent=null;
ctx.fetch=async(url,opts)=>{sent={url,body:JSON.parse(opts.body)};return{ok:true,json:async()=>({model:'qwen/qwen3:free',choices:[{message:{content:'Mara opened the log and the tide answered.\nCHOICE: Read the last page\nCHOICE: Burn the log'}}]})}};
let gen=run(`SB.generate(SB.getStory('${st.id}'))`);
gen.then(g=>{assert.equal(sent.body.model,'openrouter/free','OpenRouter request locked to free router');assert.equal(g.servedModel,'qwen/qwen3:free','served model reported');assert.ok(g.content.length>20&&g.choices.length===2,'free-router generation returns block + 2 choices')});
// export/import bundle round-trip + foreign author
let bundle=run(`JSON.stringify(SB.exportBundle(SB.getStory('${st.id}')))`);
let imp=run(`SB.importBundle(JSON.parse(${JSON.stringify(bundle)}))`);
assert.ok(imp.story.id!==st.id,'import creates new story id');
assert.equal(imp.author.node_id,run("SB.ID.node_id"),'author node recorded');
// tampered bundle rejected
let bad=JSON.parse(bundle);bad.story.blocks[0].content='forged';
assert.throws(()=>run(`SB.importBundle(JSON.parse(${JSON.stringify(JSON.stringify(bad))}))`),/hash mismatch/,'tampered bundle rejected');
// memory bound: seal >64 blocks, chain prunes, verify holds
run("for(let i=0;i<80;i++)SB.addBlock(SB.getStory('"+st.id+"'),{title:'x'+i,content:'filler '+i,choices:[]})");
assert.ok(run("SB.CHAIN.blocks.length<=64&&SB.CHAIN.base.height>0"),'chain window bounded');
assert.ok(run("SB.verifyChain().ok"),'chain verifies from checkpoint');
let v=run(`SB.verifyStory(SB.getStory('${st.id}'))`);
assert.ok(v.ok&&v.anchored>0,'pruned seals checkpoint-anchored, story verifies');
// identity.dat compatibility with jero-terminal format
assert.equal(run("RC.btcAddress(RC.identityFromDict({secret:'0000000000000000000000000000000000000000000000000000000000000001'}))"),'1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH','same identity derivation as siblings');

// Narrative Lab: custom action is signed, follows the path and cannot be overwritten.
let labStory=run("SB.createStory({title:'Lab test',genre:'mystery'})");
let labBlock=run("SB.addBlock(SB.getStory('"+labStory.id+"'),{title:'Opening',content:'A light flickers.',choices:['Wait','Leave']})");
assert.ok(run("SB.chooseCustom(SB.getStory('"+labStory.id+"'),'"+labBlock.id+"','Inspect the relay')"));
assert.equal(run("SB.getStory('"+labStory.id+"').blocks[0].choices[2]"),'Inspect the relay');
assert.equal(run("SB.choose(SB.getStory('"+labStory.id+"'),'"+labBlock.id+"',0)"),null,'cannot overwrite a sealed decision');
assert.equal(run("SB.chooseCustom(SB.getStory('"+labStory.id+"'),'"+labBlock.id+"','Another action')"),null,'cannot reseal custom decision');
run("SB.addBlock(SB.getStory('"+labStory.id+"'),{parent:'"+labBlock.id+"',via:'Inspect the relay',title:'Next',content:'A signal returns.',choices:[]})");
assert.equal(run("SB.currentPath(SB.getStory('"+labStory.id+"')).length"),2);
assert.ok(run("SB.verifyStory(SB.getStory('"+labStory.id+"')).ok"));
assert.ok(run("SB.CHAIN.blocks.some(b=>b.payload.kind==='choice'&&b.payload.choice==='Inspect the relay')"));

setTimeout(()=>console.log('PASS: identity, genesis, sealing, choice path, tamper rejection, generator settings + free-router lock, bundle round-trip, checkpoint pruning'),150);
