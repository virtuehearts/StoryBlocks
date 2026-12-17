/* StoryBlocks UI — CETI edition, Jero Terminal world game */
'use strict';
const $=id=>document.getElementById(id);
let openId=null,busy=false,myaCustom=false;
const SCENES=[
{id:'lab-desk',name:'THE NARRATIVE LAB',file:'assets/lab-desk.webp?v=223',unlock:0},
{id:'mya-terminal',name:'MYA AT THE TERMINAL',file:'assets/mya-terminal.webp?v=223',unlock:1},
{id:'gates',name:'THE GATES',file:'assets/gates.webp?v=223',unlock:2},
{id:'workshop',name:'THE WORKSHOP',file:'assets/workshop.webp?v=223',unlock:3},
{id:'lab-branch',name:'THE BRANCH MAP',file:'assets/lab-branch.webp?v=223',unlock:4},
{id:'archive-hall',name:'THE ARCHIVE HALL',file:'assets/archive-hall.webp?v=223',unlock:5},
{id:'lab-node',name:'THE LAB NODE',file:'assets/lab-node.webp?v=223',unlock:6},
{id:'core',name:'THE CORE',file:'assets/core.webp?v=223',unlock:8}];
function logLine(s){let l=$('log');if(!l)return;l.textContent+=(l.textContent?'\n':'')+s;l.scrollTop=l.scrollHeight}
window.addEventListener('error',e=>{try{let b=$('bootError');if(b&&!window.__sbBooted){b.hidden=false;b.innerHTML='StoryBlocks hit a boot error: '+String(e.message||e.error||'unknown').replace(/</g,'&lt;')+'<br><button onclick="location.href=location.pathname+\'?fresh=\'+Date.now()">RELOAD FRESH</button>'}logLine('[BOOT ERROR] '+(e.message||''))}catch(_){}});
const SOUND_KEY='storyblocks-sound';
function soundPrefs(){try{return JSON.parse(localStorage.getItem(SOUND_KEY))||{mood:-1,volume:.55}}catch(e){return{mood:-1,volume:.55}}}
function saveSoundPrefs(p){try{localStorage.setItem(SOUND_KEY,JSON.stringify(p))}catch(e){}}
function situationMood(){let st=openId?SB.getStory(openId):null;let path=st?SB.currentPath(st):[];if($('titleScreen')&&!$('titleScreen').hidden)return 3;if(busy)return 5;if(st&&choicePending(st,path))return 2;if(st&&path.length)return 0;return 4}
function applySituationMood(){try{if(window.SourceMusic&&SourceMusic.on&&soundPrefs().mood<0)SourceMusic.setMood(situationMood())}catch(e){}}
async function toggleMusic(){try{if(!window.SourceMusic)return false;let on=await SourceMusic.toggle();if(on){SourceMusic.volume(soundPrefs().volume);let m=soundPrefs().mood;SourceMusic.setMood(m<0?situationMood():m)}renderMusic();return on}catch(e){logLine('[SOUND] '+e.message);return false}}
function renderMusic(){let on=!!(window.SourceMusic&&SourceMusic.on);let label=on?'MUSIC: ON':'MUSIC: OFF';for(let id of['menuMusic','hudMusic','musicToggle']){let el=$(id);if(el)el.textContent=label}let st=$('musicStatus');if(st)st.textContent=on?('Playing: '+SourceMusic.name+(soundPrefs().mood<0?' (auto — follows the story)':'')):'Narrative Lab synth — six nocturnal noir moods (Noir Desk, Candle Circuit, Snow Signal…), following the story. Music starts on your first tap.'}
function chime(){try{if(window.SourceMusic&&SourceMusic.on){SourceMusic.sample('Bell',76);setTimeout(()=>{try{SourceMusic.sample('Bell',83)}catch(e){}},140)}}catch(e){}}

let curScreen='story';
function showScreen(name){
  curScreen=name;
  for(let sc of document.querySelectorAll('.screen'))sc.classList.toggle('on',sc.id==='screen-'+name);
  for(let b of document.querySelectorAll('#navTabs button'))b.classList.toggle('on',b.dataset.scr===name);
  window.scrollTo(0,0);
}
function buildScreens(){
  let bank=$('panelBank');if(!bank)return;
  let move=(headText,target)=>{for(let p of bank.querySelectorAll('.panel')){let h=p.querySelector('.panelhead');if(h&&h.textContent.includes(headText)){$(target).append(p);return}}};
  move('MYA — YOUR GUIDE','screen-story');
  move('ENGINE','screen-engine');
  move('SOUND ENGINE','screen-engine');
  move('ARCHIVE','screen-archive');
  move('NODE IDENTITY','screen-node');
  move('CETI FAMILY','screen-node');
  bank.remove();
  for(let b of document.querySelectorAll('#navTabs button'))b.onclick=()=>showScreen(b.dataset.scr);
}

function showGame(target){$('titleScreen').hidden=true;$('gameWrap').hidden=false;applySituationMood();let map={'colList':'missions','gallery':'archive','genMode':'engine'};showScreen(map[target]||'story');if(target&&!map[target]){let el=$(target);if(el)setTimeout(()=>el.scrollIntoView({behavior:'smooth',block:'start'}),60)}}
function showMenu(){renderMenu();$('gameWrap').hidden=true;$('titleScreen').hidden=false;applySituationMood();window.scrollTo(0,0)}
function renderMenu(){let all=SB.stories();let c=$('menuContinue');c.disabled=!all.length;c.textContent=all.length?('CONTINUE — '+all[0].title.toUpperCase().slice(0,28)):'CONTINUE';let v=SB.verifyChain();$('menuFooter').textContent='node '+(SB.ID?SB.ID.node_id.slice(0,12)+'…':'—')+' · regula_core: '+(v.ok?'OK':'FAIL')+' · block ledger: '+(v.ok?'OK':'FAIL')+' · height '+v.height;renderMusic()}
function renderBootModel(){let b=$('bootModel');if(!b)return;let s=SB.settings();let ls=SB.localStatus();b.textContent=s.mode==='openrouter'?'ENGINE · OPENROUTER FREE ROUTER':ls.state==='ready'?('QWEN '+ls.size.toUpperCase()+' · WEBGPU ONLINE'):ls.state==='unsupported'?'QWEN OFFLINE · NEEDS WEBGPU':ls.state==='error'?'QWEN OFFLINE · TAP TO RETRY':'QWEN · LOADING '+Math.round((ls.progress||0)*100)+'%'}
function myaSays(s){$('myaSays').textContent=s}
function myaCustomSays(s){myaCustom=true;myaSays(s)}
function dl(name,text){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function sealedCount(){let st=openId?SB.getStory(openId):null;return st?st.blocks.length:0}
function choicePending(st,path){let last=path[path.length-1];return !!(last&&last.choices&&last.choices.length&&(last.chosen===null||last.chosen===undefined))}
function currentScene(st,path){
  if(!st)return SCENES[0];
  if(choicePending(st,path))return SCENES[2];
  if(!path.length)return SCENES[1];
  let rot=[SCENES[1],SCENES[3],SCENES[4],SCENES[6],SCENES[5],SCENES[7]];
  let pick=rot[path.length%rot.length];
  return sealedCount()>=pick.unlock?pick:SCENES[1];
}
function missionFor(st,path){
  if(!st)return 'MISSION: start a story, or load a save slot.';
  if(choicePending(st,path))return 'MISSION: two gates stand open. Choose — the choice seals.';
  if(!path.length)return 'MISSION: Chapter 1 — draft the opening, or write it yourself.';
  return 'MISSION: Chapter '+(path.length+1)+' — generate or write the next block, then seal it.';
}
function myaLineFor(st,path){
  if(!st)return "Rain's coming down over the tower. Pick a save slot, or start a new mission — I'll be at the terminal either way.";
  if(choicePending(st,path))return 'Both gates are real, and both cost something. Want me to weigh them before you seal the choice?';
  if(!path.length)return 'A blank chapter is just a door that has not been drawn yet. Say the word and the local engine drafts the opening.';
  return 'Chapter '+path.length+' is sealed and the chain holds. Ready when you are — next chapter, or verify what we have.';
}
function renderIdentity(){let id=SB.ID;if(!id){$('chainStatus').textContent='regula_core: unavailable';return}$('nodeId').textContent=id.node_id.slice(0,16)+'…';$('nodeFp').textContent=id.fingerprint;$('nodeBtc').textContent=RC.btcAddress(id);let v=SB.verifyChain();$('chainHeight').textContent=v.height+' (cp '+v.checkpoint+')';$('chainStatus').textContent='regula_core: '+(v.ok?'OK':'FAIL')+' · block ledger: '+(v.ok?'OK':'FAIL');$('nodeStatus').textContent='node '+id.node_id.slice(0,12)+'… · height '+v.height;$('hudHeight').textContent=v.height;$('hudBlocks').textContent=sealedCount()}
function renderList(){let all=SB.stories();let el=$('storyList');el.replaceChildren();if(!all.length){el.innerHTML='<p class="sub">No save slots yet. The first chapter is the hardest — Mya can seed it.</p>';return}for(let st of all){let d=document.createElement('div');d.className='storyItem'+(st.id===openId?' active':'');d.innerHTML='<b></b><div class="sub"></div>';d.querySelector('b').textContent=st.title;d.querySelector('.sub').textContent=st.genre+' · '+st.blocks.length+' chapters sealed · '+new Date(st.updated).toLocaleDateString();d.onclick=()=>{openId=st.id;myaCustom=false;render();showScreen('story')};el.append(d)}}
function renderScene(st,path){
  let sc=currentScene(st,path);
  let img=$('sceneArt');if(img.dataset.scene!==sc.id){img.src=sc.file;img.dataset.scene=sc.id;img.alt=sc.name}
  $('sceneName').textContent=sc.name;
  $('missionLine').textContent=missionFor(st,path);
  $('hudChapter').textContent=st?String(path.length+ (choicePending(st,path)?0:1)).padStart(2,'0'):'—';
  let pct=st?Math.min(100,sealedCount()*9+(sealedCount()?9:0)):0;
  $('integrityVal').textContent=pct+'%';$('integrityBar').style.width=pct+'%';
}
function renderGallery(){
  let n=sealedCount();let el=$('gallery');el.replaceChildren();let unlocked=0;
  for(let sc of SCENES){
    let open=n>=sc.unlock;if(open)unlocked++;
    let d=document.createElement('div');d.className='tile'+(open?'':' locked');
    if(open){let im=document.createElement('img');im.src=sc.file;im.alt=sc.name;im.loading='lazy';d.append(im);d.style.cursor='pointer';d.onclick=()=>{let a=$('sceneArt');a.src=sc.file;a.dataset.scene=sc.id;$('sceneName').textContent=sc.name;logLine('[ARCHIVE] viewing '+sc.name)}}
    else{let ph=document.createElement('div');ph.style.cssText='height:74px;display:grid;place-items:center;color:#5f8a6d;font-size:20px;background:#08110d';ph.textContent='▧';d.append(ph)}
    let c=document.createElement('div');c.className='cap';c.textContent=open?sc.name:'▧ SEAL '+sc.unlock+' CHAPTER'+(sc.unlock===1?'':'S');d.append(c);el.append(d);
  }
  $('archiveCount').textContent=unlocked+' / '+SCENES.length;
}
function renderStory(){
  let st=openId?SB.getStory(openId):null;$('actions').hidden=!st;
  let path=st?SB.currentPath(st):[];
  renderScene(st,path);renderGallery();
  if(!st){$('storyHead').textContent='NO MISSION OPEN';renderAssist(null,[]);return}
  $('storyHead').textContent=st.title.toUpperCase()+' · '+st.genre.toUpperCase();
  let r=$('reader');r.replaceChildren();
  if(st.plot){let p=document.createElement('p');p.className='sub';p.textContent=st.plot;r.append(p)}
  if(!path.length){let p=document.createElement('p');p.className='sub';p.textContent='No chapters yet. Generate the opening, or write it yourself.';r.append(p)}
  path.forEach((b,i)=>{
    let d=document.createElement('div');d.className='block';d.id='blk-'+b.id;
    let h=document.createElement('h3');h.textContent=(b.title||('Chapter '+(i+1))).toUpperCase();d.append(h);
    if(b.via){let v=document.createElement('div');v.className='chosenTag';v.textContent='> '+b.via;d.append(v)}
    let p=document.createElement('p');p.textContent=b.content;d.append(p);
    let s=document.createElement('div');s.className='sealTag';s.textContent='sealed '+(b.seal?b.seal.slice(0,12)+'…':'—')+' · content '+b.hash.slice(0,12)+'…';d.append(s);
    if(b.choices&&b.choices.length){
      let row=document.createElement('div');row.className='choiceRow';
      b.choices.forEach((c,ci)=>{
        let btn=document.createElement('button');btn.textContent=(b.chosen===ci?'✓ ':'▸ ')+c;
        btn.disabled=busy||(b.chosen!==null&&b.chosen!==undefined&&b.chosen!==ci);
        btn.onclick=async()=>{try{if(window.SourceMusic&&SourceMusic.on)SourceMusic.click()}catch(e){}myaCustom=false;SB.choose(st,b.id,ci);logLine('[CHOICE] '+c);render();await generateNext()};
        row.append(btn);
      });
      d.append(row);
      if(b.chosen===null||b.chosen===undefined){
        let cd=document.createElement('div');cd.className='customDecision';
        cd.innerHTML='<div class="cdHead">AWAITING DECISION <span class="cursor"></span></div><label>OR WRITE YOUR OWN — UP TO 280 CHARACTERS</label>';
        let ta=document.createElement('textarea');ta.maxLength=280;ta.rows=3;ta.placeholder='Elara does something neither gate offered…';ta.disabled=busy;
        let meta=document.createElement('div');meta.className='cdMeta';meta.textContent='0 / 280';
        ta.oninput=()=>{meta.textContent=ta.value.length+' / 280'};
        let go=document.createElement('button');go.className='primary';go.textContent='SEAL MY DECISION';go.disabled=busy;
        go.onclick=async()=>{let t=ta.value.trim();if(!t){ta.focus();return}try{if(window.SourceMusic&&SourceMusic.on)SourceMusic.click()}catch(e){}myaCustom=false;let r=SB.addCustomChoice(st,b.id,t);if(!r)return;SB.choose(st,b.id,r.index);logLine('[CHOICE] yours · '+t);render();await generateNext()};
        cd.append(ta);cd.append(meta);cd.append(go);
        d.append(cd);
      }
    }
    r.append(d);
  });
  renderAssist(st,path);
}
function assistOptions(st,path){
  let opts=[];
  if(!st){opts.push({id:'seed',label:'Seed a story idea for me'});return opts}
  if(!path.length){opts.push({id:'gen',label:'Draft the opening chapter'});opts.push({id:'write',label:'Write the opening myself'});return opts}
  if(choicePending(st,path)){opts.push({id:'hint',label:'Weigh these two gates for me'});return opts}
  opts.push({id:'gen',label:'Generate the next chapter'});
  opts.push({id:'verify',label:'Verify this story’s seals'});
  opts.push({id:'export',label:'Export with proof bundle'});
  return opts;
}
function renderAssist(st,path){
  let el=$('assistList');el.replaceChildren();
  for(let o of assistOptions(st,path)){let b=document.createElement('button');b.textContent='MYA: '+o.label;b.disabled=busy;b.onclick=()=>doAssist(o.id);el.append(b)}
  if(!busy&&!myaCustom)myaSays(myaLineFor(st,path));
}
async function doAssist(id){
  if(id==='gen')return generateNext();
  if(id==='write'){$('writeBox').hidden=false;$('wbContent').focus();return}
  if(id==='verify')return verifyCurrent();
  if(id==='export')return exportBundle();
  if(id==='seed')return seedIdea();
  if(id==='hint'){
    let st=SB.getStory(openId);if(!st)return;
    busy=true;renderAssist(st,SB.currentPath(st));myaSays('Give me a moment with the terminal…');
    try{let r=await SB.assistHint(st,s=>{$('genStatus').textContent=s});myaCustomSays(r.text);logLine('[MYA] weighed the gates · served by '+r.servedModel)}
    catch(e){myaCustomSays('That door did not open: '+e.message);logLine('[MYA] '+e.message)}
    finally{busy=false;render()}
  }
}
async function seedIdea(){
  busy=true;$('seedBtn').disabled=true;myaSays('One seed, coming up. Let me think at the terminal…');
  try{
    let seed=await SB.storySeed($('nsGenre').value,s=>{$('genStatus').textContent=s});
    if(seed.title)$('nsTitle').value=seed.title;
    if(seed.style)$('nsStyle').value=seed.style;
    if(seed.plot)$('nsPlot').value=seed.plot;
    myaCustomSays('Seeded: "'+(seed.title||'Untitled')+'". Change anything you like, then START MISSION.');
    logLine('[MYA] story seeded · served by '+seed.servedModel);
  }catch(e){myaCustomSays('No seed that time: '+e.message);logLine('[MYA] '+e.message)}
  finally{busy=false;$('seedBtn').disabled=false;renderAssist(openId?SB.getStory(openId):null,openId?SB.currentPath(SB.getStory(openId)):[])}
}
async function generateNext(){
  let st=SB.getStory(openId);if(!st||busy)return;
  busy=true;myaCustom=false;$('genBtn').disabled=true;renderStory();
  let live=document.createElement('div');live.className='block liveBlock';
  live.innerHTML='<h3>WRITING…</h3><p class="liveText"></p>';
  $('reader').append(live);live.scrollIntoView({behavior:'smooth',block:'end'});
  let onStatus=s=>{$('genStatus').textContent=s;renderEngineStatus()};
  onStatus.stream=t=>{let p=live.querySelector('.liveText');if(p)p.textContent=t.replace(/\n*CHOICE:[^\n]*/gi,'').trim()};
  /* UI-level safety net: whatever the engine does, the page recovers */
  let safety=setTimeout(()=>{if(busy){live.remove();busy=false;$('genBtn').disabled=false;$('genStatus').textContent='Generation timed out on this device — press Generate to try again.';logLine('[GEN] UI safety timeout');render()}},330000);
  try{
    let out=await SB.generate(st,onStatus);
    clearTimeout(safety);
    live.remove();
    let path=SB.currentPath(st);let last=path[path.length-1];
    SB.addBlock(st,{parent:last?last.id:null,via:last&&last.chosen!==null&&last.chosen!==undefined?last.choices[last.chosen]:'',title:out.title,content:out.content,choices:out.choices});
    chime();logLine('[CHAPTER] sealed · '+out.title+' · '+out.content.split(/\s+/).length+' words · served by '+out.servedModel);
    $('genStatus').textContent='Chapter sealed at height '+SB.verifyChain().height+'.';
    $('servedBy').textContent='Last chapter served by '+out.servedModel+(out.via==='local'?' (local, on this machine)':' (OpenRouter free router)');
    busy=false;render();
    myaCustomSays('Sealed. '+out.title+' is on the chain — now the gates. Choose well; the choice seals too.');
  }catch(e){
    clearTimeout(safety);
    live.remove();
    logLine('[GEN] '+e.message);$('genStatus').textContent=e.message;
    busy=false;render();myaCustomSays('That door did not open: '+e.message);
  }finally{$('genBtn').disabled=false}
}
function verifyCurrent(){let st=SB.getStory(openId);if(!st)return;let v=SB.verifyStory(st);logLine(v.ok?'[VERIFY] regula_core: OK · block ledger: OK · '+v.checked+' seals checked, '+v.anchored+' checkpoint-anchored · height '+v.chain.height:'[VERIFY] FAIL · '+v.reason);myaCustomSays(v.ok?'Verified. Every seal replays clean — regula_core: OK, block ledger: OK.':'Verification failed: '+v.reason);renderIdentity()}
function exportBundle(){let st=SB.getStory(openId);if(!st)return;dl(st.title.replace(/[^\w-]+/g,'-')+'-bundle.json',JSON.stringify(SB.exportBundle(st),null,2));logLine('[EXPORT] bundle written — story + signed chain + node identity')}
function renderEngineStatus(){
  let s=SB.settings();let ls=SB.localStatus();
  $('localBar').style.width=Math.round((ls.progress||0)*100)+'%';
  $('localStatus').textContent=ls.state==='ready'?('Local Qwen '+ls.size+' ready ('+ls.model+') — running on this machine.'):ls.state==='loading'?(ls.message||'Loading local Qwen…'): ls.state==='unsupported'?'WebGPU is not available in this browser. Local Qwen needs WebGPU — or paste an OpenRouter key for the free router.':ls.state==='error'?ls.message:(ls.message||'Loading local Qwen…');
  $('hudEngine').textContent=s.mode==='openrouter'?'ENGINE: OPENROUTER FREE ROUTER':ls.state==='ready'?('ENGINE: LOCAL QWEN '+ls.size.toUpperCase()+' READY'):ls.state==='unsupported'?'ENGINE: LOCAL QWEN NEEDS WEBGPU':ls.state==='error'?'ENGINE: LOCAL QWEN ERROR':'ENGINE: LOCAL QWEN LOADING '+Math.round((ls.progress||0)*100)+'%';
  let bad=ls.state==='error'||ls.state==='unsupported';
  $('localRetry').hidden=!bad;$('useFreeBtn').hidden=!bad;
  renderBootModel();renderBoot();
}
function renderEngine(){
  let s=SB.settings();
  $('genMode').value=s.mode;$('localSize').value=s.localSize;
  $('localBox').hidden=s.mode!=='local';
  $('orBox').hidden=s.mode!=='openrouter';
  $('orKey').value=s.key||'';
  if(s.mode==='openrouter'&&s.key)$('orStatus').textContent='Key saved in this browser only. Model locked to openrouter/free — free models only.';
  renderEngineStatus();
}
function onLocalStatus(){renderEngineStatus();renderBoot()}

function renderBranchMap(st){
  let el=$('branchMap');if(!el)return;
  if(!st||!st.blocks.length){el.innerHTML='<p class="sub">Open a mission and its branches will chart here — main path, side paths, and the sealed nodes still waiting.</p>';return}
  let path=SB.currentPath(st);let onPath=new Set(path.map(b=>b.id));
  let byParent={};st.blocks.forEach(b=>{(byParent[b.parent||'root']=byParent[b.parent||'root']||[]).push(b)});
  el.replaceChildren();
  function walk(parentId,depth){
    for(let b of (byParent[parentId]||[])){
      let row=document.createElement('div');row.className='bnode '+(onPath.has(b.id)?'main':'off');row.style.marginLeft=(depth*22)+'px';
      let dot=document.createElement('span');dot.className='dot';row.append(dot);
      let t=document.createElement('span');t.className='bt';t.textContent=(b.title||'Chapter');row.append(t);
      if(b.via){let v=document.createElement('span');v.className='bv';v.textContent='> '+b.via;row.append(v)}
      let sealed=(b.choices||[]).filter((c,ci)=>b.chosen!==ci).length;
      if(sealed&&b.chosen!==null&&b.chosen!==undefined){let l=document.createElement('span');l.className='lock';l.textContent='🔒 '+sealed+' sealed';row.append(l)}
      row.title='Jump to this chapter';
      row.onclick=()=>{showScreen('story');setTimeout(()=>{let a=$('blk-'+b.id);if(a)a.scrollIntoView({behavior:'smooth',block:'center'});else logLine('[MAP] that chapter is on a side branch — take its choice to walk it')},80)};
      el.append(row);
      walk(b.id,depth+1);
    }
  }
  walk('root',0);
}
const AMBIENT=['Mya: the candles are lit. The lab is warm.','Mya: snow on the glass, signal in the wire.','Mya: every block you seal, I keep.','Mya: take your time. Stories keep.','Mya: the cat has claimed the warm server again.'];
let ambientIdx=0;
setInterval(()=>{try{if(!openId&&window.SourceMusic){let m=$('missionLine');if(m&&!busy)m.textContent=AMBIENT[ambientIdx++%AMBIENT.length]}}catch(e){}},24000);
function renderBoot(){
  let ov=$('bootOverlay');if(!ov||ov.hidden)return;
  let ls=SB.localStatus();let s=SB.settings();
  let fill=$('bootBarFill');let log=$('bootLog');let btn=$('bootEnter');
  if(s.mode==='openrouter'){fill.style.width='100%';log.textContent='engine: OpenRouter free router (your key, your browser).\nlab ready.';btn.textContent='ENTER THE LAB';return}
  if(ls.state==='ready'){fill.style.width='100%';log.textContent='WebGPU: online\nlocal Qwen '+ls.size+': loaded on your hardware\nlab ready.';btn.textContent='ENTER THE LAB'}
  else if(ls.state==='unsupported'){fill.style.width='100%';log.textContent='WebGPU: not available in this browser\nlocal Qwen cannot load here — the free router fallback is ready in Settings / Engine.\nyou can still enter and write.';btn.textContent='ENTER THE LAB'}
  else if(ls.state==='error'){fill.style.width='100%';log.textContent='local Qwen hit an error loading.\nfallback: free router in Settings / Engine, or retry from the menu.\nyou can still enter and write.';btn.textContent='ENTER THE LAB'}
  else{let p=Math.round((ls.progress||0)*100);fill.style.width=p+'%';log.textContent='WebGPU: '+(ls.webgpu?'online':'probing')+'\nlocal Qwen: loading '+p+'% — weights stay on your machine';btn.textContent='ENTER WHILE IT WARMS'}
}

function render(){renderIdentity();renderList();renderStory();renderBranchMap(openId?SB.getStory(openId):null);renderEngineStatus();renderMenu();applySituationMood()}
function init(){
  try{initInner();window.__sbBooted=true}catch(e){let b=$('bootError');b.hidden=false;b.innerHTML='StoryBlocks hit a boot error: '+String(e&&e.message?e.message:e).replace(/</g,'&lt;')+'<br><button onclick="location.href=location.pathname+\'?fresh=\'+Date.now()">RELOAD FRESH</button>';throw e}
}
function initInner(){
  SB.loadIdentity();SB.loadChain();SB.ensureGenesis();
  let g=$('nsGenre');for(let x of SB.GENRES){let o=document.createElement('option');o.value=x;o.textContent=x;g.append(o)}
  renderEngine();
  $('genMode').onchange=()=>{let s=SB.settings();s.mode=$('genMode').value;SB.saveSettings(s);renderEngine();if(s.mode==='local'){logLine('[LOCAL] loading Qwen2.5-3B in this browser…');SB.preloadLocal(onLocalStatus)}else{$('genStatus').textContent='OpenRouter free router selected — paste your key to write.'}};
  $('orKey').onchange=()=>{let s=SB.settings();s.key=$('orKey').value.trim();SB.saveSettings(s);$('orStatus').textContent=s.key?'Key saved in this browser only. Model locked to openrouter/free — free models only.':'No key saved yet.';logLine('[ENGINE] OpenRouter key '+(s.key?'saved (browser-local)':'cleared'))};
  $('orClear').onclick=()=>{$('orKey').value='';let s=SB.settings();s.key='';SB.saveSettings(s);$('orStatus').textContent='Key cleared from this browser.';logLine('[ENGINE] OpenRouter key cleared')};
  $('orCheck').onclick=async()=>{$('orCheck').disabled=true;$('orStatus').textContent='Checking key…';try{let r=await SB.checkOpenRouterKey();let parts=['Key works'+(r.label?' ('+r.label+')':'')];if(r.usage!==null)parts.push('usage $'+r.usage.toFixed(4));if(r.freeDaily&&typeof r.freeDaily==='object'){if(r.freeDaily.count!==undefined)parts.push('free requests today: '+r.freeDaily.count+(r.freeDaily.limit!==undefined?' / '+r.freeDaily.limit:''))}$('orStatus').textContent=parts.join(' · ')+'. Model stays locked to openrouter/free.';logLine('[ENGINE] OpenRouter key verified')}catch(e){$('orStatus').textContent=e.message;logLine('[ENGINE] '+e.message)}finally{$('orCheck').disabled=false}};
  $('seedBtn').onclick=seedIdea;
  $('nsCreate').onclick=()=>{let st=SB.createStory({title:$('nsTitle').value,genre:$('nsGenre').value,style:$('nsStyle').value,plot:$('nsPlot').value,perspective:$('nsPersp').value,pages:parseInt($('nsPages').value)||1});openId=st.id;myaCustom=false;logLine('[MISSION] started · '+st.title+' · sealed');render();showScreen('story');myaSays('Mission open: "'+st.title+'". Chapter 1 is yours — I can draft it, or you can write it yourself.')};
  $('genBtn').onclick=generateNext;
  $('writeBtn').onclick=()=>{$('writeBox').hidden=!$('writeBox').hidden;$('wbContent').focus()};
  $('wbSave').onclick=()=>{let st=SB.getStory(openId);if(!st)return;let path=SB.currentPath(st);let last=path[path.length-1];let choices=[$('wbA').value.trim(),$('wbB').value.trim()].filter(Boolean);SB.addBlock(st,{parent:last?last.id:null,via:last&&last.chosen!==null&&last.chosen!==undefined?last.choices[last.chosen]:'',title:$('wbTitle').value||('Chapter '+(path.length+1)),content:$('wbContent').value,choices});$('writeBox').hidden=true;$('wbTitle').value=$('wbContent').value=$('wbA').value=$('wbB').value='';logLine('[CHAPTER] written by hand · sealed');render()};
  $('verifyBtn').onclick=verifyCurrent;
  $('exportText').onclick=()=>{let st=SB.getStory(openId);if(st){dl(st.title.replace(/[^\w-]+/g,'-')+'.txt',SB.exportText(st));logLine('[EXPORT] text written (chosen path)')}};
  $('exportBundle').onclick=exportBundle;
  $('deleteBtn').onclick=()=>{if(openId&&confirm('Delete this story? Its seals remain on the chain as a deletion record.')){SB.deleteStory(openId);openId=null;logLine('[MISSION] deleted · deletion sealed');render()}};
  $('importBtn').onclick=()=>$('importFile').click();
  $('importFile').onchange=e=>{let f=e.target.files[0];if(!f)return;f.text().then(t=>{try{let r=SB.importBundle(JSON.parse(t));openId=r.story.id;logLine('[IMPORT] verified · author '+(r.author?r.author.node_id:'unknown')+' · '+r.foreign+' foreign blocks');render()}catch(err){logLine('[IMPORT] rejected · '+err.message)}})};
  $('saveIdentity').onclick=()=>{if(SB.ID){dl('identity.dat',JSON.stringify(RC.identityDict(SB.ID),null,2));logLine('[NODE] identity.dat saved — whoever holds it IS this node')}};
  $('loadIdentity').onclick=()=>$('identityFile').click();
  $('identityFile').onchange=e=>{let f=e.target.files[0];if(!f)return;f.arrayBuffer().then(t=>{try{SB.setID(RC.identityFromCassette(t));logLine('[NODE] loaded '+SB.ID.node_id+' · '+SB.ID.fingerprint);render()}catch(err){logLine('[NODE] identity.dat rejected · '+err.message)}})};
  $('exportChain').onclick=()=>{dl('storyblocks-chain.json',JSON.stringify({checkpoint:SB.CHAIN.base,blocks:SB.CHAIN.blocks},null,2));logLine('[CHAIN] exported · height '+SB.verifyChain().height)};
  $('importChain').onclick=()=>$('chainFile').click();
  $('chainFile').onchange=e=>{let f=e.target.files[0];if(!f)return;f.text().then(t=>{try{let p=JSON.parse(t);let cp=p.checkpoint||p.base||{height:0,hash:RC.GENESIS_PREV};let blocks=p.blocks||p;let v=RC.verifyChain(blocks,SB.ID,cp.hash);if(!v.ok)throw new Error('invalid at block '+v.failed_at+': '+v.reason);localStorage.setItem('storyblocks-chain',JSON.stringify({base:cp,blocks}));SB.loadChain();logLine('[CHAIN] imported · regula_core: OK');render()}catch(err){logLine('[CHAIN] import failed · '+err.message)}})};
  logLine('[BOOT] StoryBlocks CETI edition · node '+(SB.ID?SB.ID.node_id:'unavailable'));
  logLine('[CHAIN] regula_core height '+SB.verifyChain().height+' · '+(SB.verifyChain().ok?'OK':'FAIL'));
  // main menu + sound wiring
  let sp=soundPrefs();let moodSel=$('musicMood');if(window.SourceMusic){SourceMusic.moods.forEach((m,i)=>{let o=document.createElement('option');o.value=i;o.textContent=m;moodSel.append(o)})}moodSel.value=sp.mood;$('musicVol').value=Math.round(sp.volume*100);
  moodSel.onchange=()=>{let p=soundPrefs();p.mood=parseInt(moodSel.value);saveSoundPrefs(p);if(window.SourceMusic&&SourceMusic.on)SourceMusic.setMood(p.mood<0?situationMood():p.mood);renderMusic()};
  $('musicVol').oninput=()=>{let p=soundPrefs();p.volume=$('musicVol').value/100;saveSoundPrefs(p);if(window.SourceMusic)SourceMusic.volume(p.volume)};
  for(let id of['menuMusic','hudMusic','musicToggle']){let el=$(id);if(el)el.onclick=toggleMusic}
  $('menuNew').onclick=async()=>{if(window.SourceMusic&&!SourceMusic.on)await toggleMusic();showGame('colList');$('nsTitle').focus()};
  $('menuContinue').onclick=async()=>{let all=SB.stories();if(!all.length)return;if(window.SourceMusic&&!SourceMusic.on)await toggleMusic();openId=all[0].id;myaCustom=false;showGame();render()};
  $('menuSlots').onclick=async()=>{if(window.SourceMusic&&!SourceMusic.on)await toggleMusic();showGame('colList')};
  $('menuArchive').onclick=async()=>{if(window.SourceMusic&&!SourceMusic.on)await toggleMusic();showGame('gallery')};
  $('menuEngine').onclick=async()=>{if(window.SourceMusic&&!SourceMusic.on)await toggleMusic();showGame('genMode')};
  $('menuHow').onclick=()=>{$('howModal').hidden=false};
  $('howClose').onclick=()=>{$('howModal').hidden=true};
  $('hudMenu').onclick=showMenu;
  buildScreens();$('bootEnter').onclick=()=>{$('bootOverlay').hidden=true;logLine('[LAB] entered the Narrative Lab')};renderBoot();
  $('bootModel').onclick=()=>{let ls=SB.localStatus();if(SB.settings().mode==='local'&&(ls.state==='error'||ls.state==='unsupported'||ls.state==='idle')){SB.resetLocal();logLine('[LOCAL] retrying Qwen load…');SB.preloadLocal(onLocalStatus)}else showGame('genMode')};
  $('localSize').onchange=()=>{let s2=SB.settings();s2.localSize=$('localSize').value;SB.saveSettings(s2);SB.resetLocal();logLine('[LOCAL] model size set to '+s2.localSize+' — reloading…');SB.preloadLocal(onLocalStatus);renderEngineStatus()};
  $('localRetry').onclick=()=>{SB.resetLocal();logLine('[LOCAL] retrying Qwen load…');SB.preloadLocal(onLocalStatus);renderEngineStatus()};
  $('useFreeBtn').onclick=()=>{let s2=SB.settings();s2.mode='openrouter';SB.saveSettings(s2);renderEngine();$('orKey').focus();logLine('[ENGINE] switched to OpenRouter free router')};
  render();
  let s=SB.settings();
  if(s.mode==='local'){logLine('[LOCAL] auto-loading Qwen '+SB.pickLocalSize()+' in this browser…');$('genStatus').textContent='Local Qwen auto-loading…';SB.preloadLocal(onLocalStatus).then(()=>{renderEngineStatus();let ls=SB.localStatus();if(ls.state==='ready'){logLine('[LOCAL] Qwen '+ls.size+' ready — chapters generate on this machine');$('genStatus').textContent='Local Qwen '+ls.size+' ready.'}else if(ls.state==='unsupported'){$('genStatus').textContent='Local Qwen needs WebGPU — or paste an OpenRouter key for the free router.'}else if(ls.state==='error'){$('genStatus').textContent='Local Qwen could not load here — retry, pick a smaller size, or use the free router.'}})}
  else{$('genStatus').textContent='OpenRouter free router selected — paste your key to write.'}
}
document.addEventListener('DOMContentLoaded',init);
