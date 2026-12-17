/* StoryBlocks engine — self-hosted, browser-local.
   Stories live in localStorage. Every story event seals a regula_core
   block signed by the node identity (same format as CETI plantlab and
   Jero Terminal), so a story's authorship and integrity verify anywhere.

   Generators (v2.1): local Qwen2.5-3B via WebLLM auto-loads in the
   browser by default; OpenRouter is locked to the free models router
   (openrouter/free) with the player's own key. There is no template
   generator — every generated word comes from a real model. */
'use strict';
const SB=(()=>{
const K={id:'storyblocks-identity',stories:'storyblocks-stories',settings:'storyblocks-settings',chain:'storyblocks-chain'};
const GENRES=['science fiction','fantasy','mystery','horror','romance','adventure','literary'];
const LOCAL_MODELS={'0.5b':'Qwen2.5-0.5B-Instruct-q4f16_1-MLC','1.5b':'Qwen2.5-1.5B-Instruct-q4f16_1-MLC','3b':'Qwen2.5-3B-Instruct-q4f16_1-MLC'};
const LOCAL_MODEL_ID=LOCAL_MODELS['1.5b'];
const FREE_ROUTER='openrouter/free';
let ID=null,CHAIN={base:{height:0,hash:RC.GENESIS_PREV},blocks:[]};
const load=(k,d)=>{try{let v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function loadIdentity(){try{let raw=localStorage.getItem(K.id);if(raw)ID=RC.identityFromDict(JSON.parse(raw));else{ID=RC.newIdentity();save(K.id,RC.identityDict(ID))}}catch(e){ID=null}return ID}
function loadChain(){CHAIN=load(K.chain,{base:{height:0,hash:RC.GENESIS_PREV},blocks:[]});if(!CHAIN.base||!Array.isArray(CHAIN.blocks))CHAIN={base:{height:0,hash:RC.GENESIS_PREV},blocks:[]};return CHAIN}
function tip(){return CHAIN.blocks.length?CHAIN.blocks[CHAIN.blocks.length-1].block_hash:CHAIN.base.hash}
function seal(payload){if(!ID)return null;let b=RC.makeBlock(ID,payload,tip());CHAIN.blocks.push(b);RC.prune(CHAIN.blocks,CHAIN.base);save(K.chain,CHAIN);return b}
function ensureGenesis(){if(ID&&!CHAIN.blocks.length&&CHAIN.base.height===0){CHAIN.blocks.push(RC.genesisBlock(ID,'storyblocks'));save(K.chain,CHAIN)}}
function contentHash(text){return RC.hex(RC.sha256d(RC.te.encode(text||'')))}
function verifyChain(){let v=RC.verifyChain(CHAIN.blocks,ID,CHAIN.base.hash);v.height=CHAIN.base.height+CHAIN.blocks.length;v.checkpoint=CHAIN.base.height;return v}
const uid=()=> 'sb'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
function stories(){return load(K.stories,[])}
function saveStories(s){save(K.stories,s)}
function createStory(meta){let st={id:uid(),title:(meta.title||'Untitled').slice(0,80),genre:meta.genre||'science fiction',style:(meta.style||'').slice(0,120),plot:(meta.plot||'').slice(0,600),perspective:meta.perspective||'third',pages:Math.min(10,Math.max(1,meta.pages||1)),blocks:[],created:Date.now(),updated:Date.now()};let all=stories();all.unshift(st);saveStories(all);seal({kind:'story_created',story:st.id,title:st.title});return st}
function getStory(id){return stories().find(s=>s.id===id)||null}
function putStory(st){let all=stories();let i=all.findIndex(s=>s.id===st.id);st.updated=Date.now();if(i>=0)all[i]=st;else all.unshift(st);saveStories(all)}
function deleteStory(id){saveStories(stories().filter(s=>s.id!==id));seal({kind:'story_deleted',story:id})}
function currentPath(st){let path=[];let cur=st.blocks.find(b=>!b.parent)||null;while(cur){path.push(cur);if(cur.chosen===null||cur.chosen===undefined)break;cur=st.blocks.find(b=>b.parent===cur.id&&b.via===cur.choices[cur.chosen])||null}return path}
function addBlock(st,{parent=null,via='',title='',content='',choices=[]}){let b={id:uid(),parent,via,title:title.slice(0,90),content,choices:choices.slice(0,2),chosen:null,hash:contentHash(content),seal:null};let blk=seal({kind:'block',story:st.id,block:b.id,content_hash:b.hash,via:via.slice(0,120)});if(blk)b.seal=blk.block_hash;st.blocks.push(b);putStory(st);return b}
function choose(st,blockId,idx){let b=st.blocks.find(x=>x.id===blockId);if(!b||!b.choices[idx])return null;b.chosen=idx;seal({kind:'choice',story:st.id,block:b.id,choice:b.choices[idx].slice(0,280)});putStory(st);return b}
function addCustomChoice(st,blockId,text){
  let b=st.blocks.find(x=>x.id===blockId);if(!b)return null;
  let t=String(text||'').replace(/\s+/g,' ').trim().slice(0,280);
  if(!t)return null;
  let existing=b.choices.indexOf(t);
  if(existing>=0)return{block:b,index:existing,added:false};
  b.choices.push(t);
  seal({kind:'choice_added',story:st.id,block:b.id,choice:t});
  putStory(st);
  return{block:b,index:b.choices.length-1,added:true};
}
function editBlock(st,blockId,content){let b=st.blocks.find(x=>x.id===blockId);if(!b)return null;b.content=content;b.hash=contentHash(content);let blk=seal({kind:'block_edited',story:st.id,block:b.id,content_hash:b.hash});if(blk)b.seal=blk.block_hash;putStory(st);return b}
function verifyStory(st){let v=verifyChain();let seals=new Map();for(let blk of CHAIN.blocks){if(blk.payload&&blk.payload.block&&(blk.payload.kind==='block'||blk.payload.kind==='block_edited'))seals.set(blk.payload.block,blk)}let checked=0,anchored=0;for(let b of st.blocks){if(contentHash(b.content)!==b.hash)return{ok:false,reason:'content changed after sealing: block '+b.id};let s=seals.get(b.id);if(s){if(s.payload.content_hash!==b.hash)return{ok:false,reason:'seal hash mismatch: block '+b.id};checked++}else anchored++}return{ok:v.ok,chain:v,checked,anchored,reason:v.ok?'':'chain: '+v.reason}}
function exportBundle(st){return{format:'storyblocks/2',exported:new Date().toISOString(),node:ID?{node_id:ID.node_id,fingerprint:ID.fingerprint,btc:RC.btcAddress(ID)}:null,story:st,chain:{checkpoint:CHAIN.base,blocks:CHAIN.blocks}}}
function importBundle(bundle){if(!bundle||bundle.format!=='storyblocks/2'||!bundle.story)throw new Error('not a storyblocks/2 bundle');let cp=bundle.chain&&bundle.chain.checkpoint?bundle.chain.checkpoint:{height:0,hash:RC.GENESIS_PREV};let blocks=bundle.chain&&Array.isArray(bundle.chain.blocks)?bundle.chain.blocks:[];let v=RC.verifyChain(blocks,null,cp.hash);if(!v.ok)throw new Error('chain invalid at block '+v.failed_at+': '+v.reason);for(let b of bundle.story.blocks){if(contentHash(b.content)!==b.hash)throw new Error('content hash mismatch in block '+b.id)}let st=bundle.story;st.id=uid();putStory(st);seal({kind:'story_imported',story:st.id,from_node:bundle.node?bundle.node.node_id:'unknown'});return{story:st,author:bundle.node,foreign:v.foreign}}
function exportText(st){let path=currentPath(st);let out=st.title+'\n'+'='.repeat(Math.min(60,st.title.length))+'\n';if(st.plot)out+='\n'+st.plot+'\n';for(let b of path){out+='\n\n'+(b.title||'—')+'\n\n'+b.content;if(b.chosen!==null&&b.chosen!==undefined)out+='\n\n> '+b.choices[b.chosen]}out+='\n\n— sealed by '+(ID?ID.node_id:'unknown node')+' · regula_core height '+verifyChain().height+'\n';return out}
/* ---------- settings: two engines only ----------
   mode 'local' (default, auto-loads) or 'openrouter' (free router).
   Any older stored mode — including the retired template muse and the
   old 'webllm' label — migrates to 'local'. The OpenRouter model is
   always the free router; a stored arbitrary model is never used. */
function normalizeSettings(s){s=s&&typeof s==='object'?s:{};let t=parseFloat(s.temperature);return{mode:s.mode==='openrouter'?'openrouter':'local',model:FREE_ROUTER,key:typeof s.key==='string'?s.key.trim():'',temperature:isFinite(t)?Math.min(1.5,Math.max(0,t)):0.7,localSize:['0.5b','1.5b','3b'].includes(s.localSize)?s.localSize:'auto'}}
function pickLocalSize(){
  let s=settings();if(s.localSize!=='auto')return s.localSize;
  let ua=(typeof navigator!=='undefined'&&navigator.userAgent)||'';
  let mem=(typeof navigator!=='undefined'&&navigator.deviceMemory)||0;
  if(/Android|iPhone|iPad|Mobile/i.test(ua))return '1.5b';
  if(mem>=8)return '3b';
  return '1.5b';
}
function localSizeChain(size){let order=['3b','1.5b','0.5b'];return order.slice(order.indexOf(size))}
function settings(){return normalizeSettings(load(K.settings,{}))}
function saveSettings(s){save(K.settings,normalizeSettings(s))}
/* ---------- local Qwen (WebLLM, auto-load, phone-sized) ----------
   Model size adapts to the device: 1.5B on phones (the 1–2B sweet
   spot on Pixel-class hardware), 3B on desktop-class machines. If a
   size does not fit, loading falls back to the next smaller size
   automatically instead of dying. */
const LOCAL={state:'idle',progress:0,message:'Local Qwen standing by',engine:null,promise:null,modelId:null,size:null,attempts:[],lib:null,gens:0};
function localStatus(){return{state:LOCAL.state,progress:LOCAL.progress,message:LOCAL.message,model:LOCAL.modelId||LOCAL_MODELS[pickLocalSize()],size:LOCAL.size||pickLocalSize(),attempts:LOCAL.attempts.slice()}}
function setLocal(state,progress,message,onStatus){LOCAL.state=state;if(typeof progress==='number')LOCAL.progress=Math.min(1,Math.max(0,progress));if(message)LOCAL.message=message;if(onStatus)onStatus(localStatus())}
async function loadLocal(onStatus){
  if(LOCAL.engine){setLocal('ready',1,'Local Qwen ready — running on this machine',onStatus);return LOCAL.engine}
  if(LOCAL.promise)return LOCAL.promise;
  if(typeof navigator==='undefined'||!navigator.gpu){setLocal('unsupported',0,'WebGPU is not available in this browser',onStatus);throw new Error('Local Qwen needs WebGPU. Use a WebGPU browser (Chrome/Edge), or paste an OpenRouter key to run on the free router.')}
  LOCAL.promise=(async()=>{
    let adapter=null;
    try{adapter=await navigator.gpu.requestAdapter()}catch(e){}
    if(!adapter){LOCAL.promise=null;setLocal('unsupported',0,'No WebGPU adapter on this device',onStatus);throw new Error('This device has no WebGPU adapter for local Qwen. Paste an OpenRouter key to run on the free router.')}
    if(!LOCAL.lib){
      setLocal('loading',0,'Loading the local engine…',onStatus);
      try{LOCAL.lib=await import('https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79/+esm')}
      catch(e){LOCAL.promise=null;setLocal('error',0,'Could not load the local engine library: '+(e&&e.message?e.message:e),onStatus);throw new Error('Could not load the local engine library (network?). Check the connection and retry, or paste an OpenRouter key for the free router.')}
    }
    let chain=localSizeChain(pickLocalSize());let lastErr=null;
    for(let size of chain){
      let modelId=LOCAL_MODELS[size];LOCAL.attempts.push(size);
      setLocal('loading',0,'Loading local Qwen '+size+'… first load downloads the model, then it is cached',onStatus);
      try{
        let lastTick=Date.now();let settled=false;
        let enginePromise=LOCAL.lib.CreateMLCEngine(modelId,{initProgressCallback:r=>{
          lastTick=Date.now();
          let p=(r&&typeof r.progress==='number')?r.progress:null;
          setLocal('loading',p!==null?p:LOCAL.progress,(r&&r.text)?r.text:'Loading local Qwen '+size+'…',onStatus);
        }},{context_window_size:4096});
        let stallPromise=new Promise((_,rej)=>{let iv=setInterval(()=>{if(settled){clearInterval(iv);return}if(Date.now()-lastTick>240000){clearInterval(iv);rej(new Error('stalled'))}},5000)});
        let engine;
        try{engine=await Promise.race([enginePromise,stallPromise])}
        catch(e){settled=true;enginePromise.then(en=>{try{en.unload&&en.unload()}catch(_){}}).catch(()=>{});throw new Error(e&&e.message==='stalled'?('Local Qwen '+size+' stalled while preparing GPU shaders on this device'):e&&e.message?e.message:e)}
        settled=true;
        LOCAL.engine=engine;LOCAL.modelId=modelId;LOCAL.size=size;
        setLocal('ready',1,'Local Qwen '+size+' ready — running on this machine',onStatus);return engine;
      }catch(e){
        lastErr=e;
        let next=chain[chain.indexOf(size)+1];
        if(next)setLocal('loading',0,'Qwen '+size+' did not fit this device — trying '+next+'…',onStatus);
      }
    }
    LOCAL.promise=null;
    setLocal('error',0,'Local Qwen could not load on this device: '+(lastErr&&lastErr.message?lastErr.message:lastErr),onStatus);
    throw new Error('Local Qwen could not load on this device. Paste an OpenRouter key to run on the free router — it is locked to free models only.');
  })();
  return LOCAL.promise;
}
function resetLocal(){let lib=LOCAL.lib;try{LOCAL.engine&&LOCAL.engine.unload&&LOCAL.engine.unload()}catch(e){}LOCAL.engine=null;LOCAL.promise=null;LOCAL.modelId=null;LOCAL.size=null;LOCAL.attempts=[];LOCAL.gens=0;LOCAL.state='idle';LOCAL.progress=0;LOCAL.message='Local Qwen standing by';LOCAL.lib=lib}
function preloadLocal(onStatus){return loadLocal(onStatus).catch(()=>null)}

/* Streaming local generation: words appear as they are written, and a
   stall watchdog (no token for 60s) aborts cleanly instead of hanging
   the phone forever. Overall cap 300s. */
async function streamLocal(engine,messages,temperature,maxTokens,hooks){
  let say=hooks&&hooks.text?hooks.text:null;
  let onStream=hooks&&hooks.stream?hooks.stream:null;
  let stallMs=(hooks&&hooks.stallMs)||60000;
  let started=Date.now();let lastToken=Date.now();let text='';let tokens=0;
  let timer=null;let watchdog=null;let rejectStall=null;
  let stallPromise=new Promise((_,rej)=>{rejectStall=rej});
  if(say){timer=setInterval(()=>{let el=Math.round((Date.now()-started)/1000);say('Local Qwen is writing\u2026 '+Math.floor(el/60)+':'+String(el%60).padStart(2,'0')+' \u00b7 '+tokens+' tokens')},1000)}
  watchdog=setInterval(()=>{
    if(Date.now()-lastToken>stallMs){try{engine.interruptGenerate&&engine.interruptGenerate()}catch(e){}rejectStall(new Error('Local Qwen stalled mid-chapter (no words for '+Math.round(stallMs/1000)+'s on this device). Press Generate to try again, or switch to the free router in Engine.'))}
    else if(Date.now()-started>300000){try{engine.interruptGenerate&&engine.interruptGenerate()}catch(e){}rejectStall(new Error('Local Qwen took over 5 minutes on this chapter. Press Generate to try again, or lower Pages per chapter.'))}
  },Math.max(50,Math.min(5000,stallMs/2)));
  let finish=null;
  try{
    /* Race create() itself: a wedged engine hangs before the first token,
       and the watchdog must be able to abandon that wait too. */
    let stream=await Promise.race([engine.chat.completions.create({messages,temperature,max_tokens:maxTokens,stream:true,frequency_penalty:0.3,presence_penalty:0.2}),stallPromise]);
    let it=stream[Symbol.asyncIterator]();
    while(true){
      let r=await Promise.race([it.next(),stallPromise]);
      if(r.done)break;
      let chunk=r.value;
      let ch=chunk&&chunk.choices&&chunk.choices[0]?chunk.choices[0]:null;
      if(ch&&ch.finish_reason)finish=ch.finish_reason;
      let d=ch&&ch.delta?ch.delta.content:'';
      if(d){text+=d;tokens++;lastToken=Date.now();if(onStream)onStream(text)}
    }
  }finally{if(timer)clearInterval(timer);if(watchdog)clearInterval(watchdog)}
  return{text,finish};
}
/* ---------- one chat door for both engines ---------- */
async function chat(messages,hooks,maxTokens){
  let s=settings();
  let say=hooks&&hooks.text?hooks.text:null;
  if(s.mode==='openrouter'){
    if(!s.key)throw new Error('Paste your OpenRouter API key first — StoryBlocks runs it on the free router only ('+FREE_ROUTER+').');
    if(say)say('Asking the OpenRouter free router…');
    let res;
    try{let ctl=new AbortController();let to=setTimeout(()=>ctl.abort(),120000);try{res=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',signal:ctl.signal,headers:{'Authorization':'Bearer '+s.key,'Content-Type':'application/json','HTTP-Referer':'https://ceti.darknet.ca/storyblocks/','X-Title':'StoryBlocks CETI'},body:JSON.stringify({model:FREE_ROUTER,temperature:s.temperature,max_tokens:maxTokens||900,frequency_penalty:0.3,presence_penalty:0.2,messages})})}finally{clearTimeout(to)}}
    catch(e){throw new Error(e&&e.name==='AbortError'?'OpenRouter took over 2 minutes — press Generate to try again.':'Could not reach OpenRouter: '+(e&&e.message?e.message:e))}
    let data=null;try{data=await res.json()}catch(e){}
    if(!res.ok)throw new Error((data&&data.error&&data.error.message)||('OpenRouter error '+res.status+(res.status===401?' — check the key':res.status===429?' — free-router rate limit, wait a minute':'')));
    let text=data&&data.choices&&data.choices[0]&&data.choices[0].message?data.choices[0].message.content:'';
    if(!text)throw new Error('The free router returned an empty reply — press Generate again.');
    return{text,finish:(data.choices[0]&&data.choices[0].finish_reason)||null,servedModel:(data&&data.model)||FREE_ROUTER,via:'openrouter'};
  }
  if(LOCAL.gens>=4)resetLocal(); /* fresh GPU state every few chapters: wedged engines hang on create() */
  let engine=await loadLocal(hooks&&hooks.local?hooks.local:null);
  if(say)say('Local Qwen is writing…');
  let out;
  try{out=await streamLocal(engine,messages,s.temperature,maxTokens||900,hooks)}
  catch(e){resetLocal();throw e} /* a stalled/interrupted engine is recycled, never reused */
  LOCAL.gens++;
  if(!out.text)throw new Error('Local Qwen returned an empty reply — press Generate again.');
  return{text:out.text,finish:out.finish,servedModel:LOCAL.modelId||LOCAL_MODEL_ID,via:'local'};
}
async function checkOpenRouterKey(){
  let s=settings();if(!s.key)throw new Error('No OpenRouter key saved in this browser yet.');
  let res=await fetch('https://openrouter.ai/api/v1/key',{headers:{'Authorization':'Bearer '+s.key}});
  let data=null;try{data=await res.json()}catch(e){}
  if(!res.ok)throw new Error((data&&data.error&&data.error.message)||('Key check failed ('+res.status+')'));
  let d=(data&&data.data)||{};
  return{ok:true,label:d.label||'',usage:typeof d.usage==='number'?d.usage:null,limit:typeof d.limit==='number'?d.limit:null,freeDaily:d.free_model_daily_requests||null};
}
/* ---------- story generation ---------- */
function buildMessages(st){
  let path=currentPath(st);
  let prev=path.map(b=>b.content).join('\n\n');
  if(prev.length>4000){prev=prev.slice(-4000);let cut=prev.indexOf('\n\n');if(cut>0&&cut<800)prev=prev.slice(cut+2)}
  let decisions=path.filter(b=>b.chosen!==null&&b.chosen!==undefined).map(b=>b.choices[b.chosen]);
  let last=path[path.length-1];
  let user='Story title: "'+st.title+'"\nGenre: '+st.genre;
  if(st.style)user+='\nWriting style: '+st.style;
  if(st.plot)user+='\nPlot summary: '+st.plot;
  user+='\nPerspective: '+st.perspective+' person';
  if(decisions.length)user+='\n\nDecisions the reader has made so far (the story must honour all of them):\n'+decisions.map((d,i)=>(i+1)+'. '+d).join('\n');
  if(prev)user+='\n\nStory so far:\n'+prev;
  if(last&&last.chosen!==null&&last.chosen!==undefined)user+='\n\nThe reader chose: "'+last.choices[last.chosen]+'". Continue from that choice and show its consequences.';
  else if(!path.length)user+='\n\nWrite the opening block.';
  user+='\n\nWrite approximately '+st.pages+' page(s) of story prose. Keep names, places and facts consistent with the story so far; do not repeat sentences from earlier chapters. End at a moment of real decision, with the prose finished before the choices begin. Then, as the final two lines of your reply, write exactly two choices for what happens next: each a short action (max 12 words), clearly different from the other, each on its own line prefixed with "CHOICE: ". No preamble, no headings, no commentary outside the story.';
  return[{role:'system',content:'You are the story engine inside StoryBlocks, a self-hosted branching-story game. You write vivid, concrete prose, keep continuity with every earlier decision, and always end with two short, distinct CHOICE lines.'},{role:'user',content:user}];
}
function parseGen(text,finish){
  let lines=String(text||'').split(/\n+/);let choices=[];let body=[];
  lines.forEach((l,i)=>{
    let m=l.match(/^\s*(?:[-*\d.)\s]*)?CHOICE:\s*(.+)/i);
    if(m&&choices.length<2){
      let c=m[1].trim().slice(0,120);
      /* a CHOICE line cut by the token cap is not a choice */
      if(finish==='length'&&i===lines.length-1&&!/[.!?…]["'”’)]?$/.test(c))return;
      choices.push(c);
    }else body.push(l);
  });
  let content=body.join('\n').trim();
  if(finish==='length'&&content&&!/[.!?…]["'”’)]?$/.test(content)){
    let cut=Math.max(content.lastIndexOf('. '),content.lastIndexOf('! '),content.lastIndexOf('? '));
    if(cut>0&&(content.length-cut)<240)content=content.slice(0,cut+1).trim();
  }
  return{content,choices};
}
function choicesDistinct(a,b){
  let norm=x=>x.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim();
  let x=norm(a),y=norm(b);
  if(!x||!y||x===y)return false;
  let shared=0;while(shared<Math.min(x.length,y.length)&&x[shared]===y[shared])shared++;
  return shared<Math.min(x.length,y.length)*0.6;
}
async function generate(st,onStatus){
  let hooks={text:s=>{if(onStatus)onStatus(s)},local:st2=>{if(onStatus)onStatus(st2.message)},stream:t=>{if(onStatus&&onStatus.stream)onStatus.stream(t)}};
  let budget=Math.min(2000,700+(st.pages||1)*300);
  let r=await chat(buildMessages(st),hooks,budget);
  let out=parseGen(r.text,r.finish);
  if(!out.content)throw new Error('The model returned no story text — press Generate again.');
  if(out.choices.length===2&&!choicesDistinct(out.choices[0],out.choices[1]))out.choices=out.choices.slice(0,1);
  if(out.choices.length<2){
    if(onStatus)onStatus('Asking the model for two choices…');
    let tail=out.content.slice(-1200);
    let keep=out.choices[0]?('\nOne choice is already set: "'+out.choices[0]+'". Your choices must be clearly different from it.'):'';
    let r2=await chat([{role:'system',content:'You reply with exactly two lines and nothing else.'},{role:'user',content:'A story block ends like this:\n\n'+tail+keep+'\n\nGive two distinct short choices for what happens next, each a short action of at most 12 words. Reply with exactly two lines, each prefixed with "CHOICE: ".'}],hooks,220);
    let extra=parseGen(r2.text,r2.finish).choices;
    for(let c of extra){if(out.choices.length<2&&out.choices.every(o=>choicesDistinct(o,c)))out.choices.push(c)}
    r={text:r.text,servedModel:r2.servedModel,via:r2.via};
  }
  if(out.choices.length<2)throw new Error('The model did not return two choices — press Generate again.');
  return{title:'Chapter '+(currentPath(st).length+1),content:out.content,choices:out.choices,servedModel:r.servedModel,via:r.via};
}
/* ---------- Mya assist: the local guide on the mission ---------- */
async function assistHint(st,onStatus){
  let path=currentPath(st);let last=path[path.length-1];
  if(!last||!last.choices||last.choices.length<2)throw new Error('No open choice to weigh yet.');
  let hooks={text:s=>{if(onStatus)onStatus(s)},local:st2=>{if(onStatus)onStatus(st2.message)}};
  let r=await chat([
    {role:'system',content:'You are Mya, the custodian guide inside the StoryBlocks game. You help the player weigh a story choice. You never choose for them.'},
    {role:'user',content:'Story: "'+st.title+'" ('+st.genre+'). The latest chapter ends:\n\n'+last.content.slice(-1500)+'\n\nThe two choices are:\n1. '+last.choices[0]+'\n2. '+last.choices[1]+'\n\nIn at most 90 words: name what each choice promises and what it costs, in Mya\'s plain voice. End with one short question back to the player. No lists, no headings.'}
  ],hooks,260);
  return{text:r.text.trim(),servedModel:r.servedModel,via:r.via};
}
async function storySeed(genre,onStatus){
  let hooks={text:s=>{if(onStatus)onStatus(s)},local:st2=>{if(onStatus)onStatus(st2.message)}};
  let r=await chat([
    {role:'system',content:'You are Mya, seeding a new story mission inside StoryBlocks. Reply in the exact line format asked for.'},
    {role:'user',content:'Invent one fresh '+(genre||'science fiction')+' story seed. Reply with exactly three lines:\nTITLE: <a title, max 60 characters>\nSTYLE: <writing style, max 100 characters>\nPLOT: <two or three sentences of plot, max 400 characters>'}
  ],hooks,300);
  let seed={title:'',style:'',plot:''};
  for(let l of String(r.text).split(/\n+/)){
    let m=l.match(/^\s*TITLE:\s*(.+)/i);if(m)seed.title=m[1].trim().slice(0,80);
    m=l.match(/^\s*STYLE:\s*(.+)/i);if(m)seed.style=m[1].trim().slice(0,120);
    m=l.match(/^\s*PLOT:\s*(.+)/i);if(m)seed.plot=m[1].trim().slice(0,600);
  }
  if(!seed.title&&!seed.plot)throw new Error('Mya could not seed a story that time — try again.');
  seed.servedModel=r.servedModel;seed.via=r.via;return seed;
}
return{GENRES,LOCAL_MODEL_ID,LOCAL_MODELS,FREE_ROUTER,streamLocal,addCustomChoice,buildMessages,loadIdentity,loadChain,ensureGenesis,verifyChain,verifyStory,stories,createStory,getStory,putStory,deleteStory,currentPath,addBlock,choose,editBlock,exportBundle,importBundle,exportText,generate,assistHint,storySeed,checkOpenRouterKey,loadLocal,preloadLocal,resetLocal,localStatus,pickLocalSize,parseGen,settings,saveSettings,contentHash,get ID(){return ID},setID(id){ID=id;save(K.id,RC.identityDict(id))},get CHAIN(){return CHAIN}};
})();
if(typeof module!=='undefined')module.exports=SB;
