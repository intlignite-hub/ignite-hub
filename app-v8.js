'use strict';
const START = Date.UTC(2027,0,2), END = Date.UTC(2027,1,10), DAY = 86400000, TZ = 'Africa/Gaborone';
const $ = id => document.getElementById(id);
const storage = {
  get(key, fallback){try{const v=localStorage.getItem(key);return v===null?fallback:JSON.parse(v)}catch{return fallback}},
  set(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
};
const dayFormatter = new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});
function localDate(now=new Date()){
  const p=Object.fromEntries(dayFormatter.formatToParts(now).map(x=>[x.type,x.value]));
  return Date.UTC(+p.year,+p.month-1,+p.day);
}
function journeyDay(now=new Date()){return Math.floor((localDate(now)-START)/DAY)+1}
const clamp=n=>Math.max(1,Math.min(40,n));
const prettyDate=s=>new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(new Date(s+'T00:00:00Z'));
let content=[], current=journeyDay(), selected=clamp(current), active='today';
let bibleReturn={view:'devotional',day:selected,y:0};
let saved=storage.get('ignite-40-days-completed-v1',[]);
let completed=new Set(Array.isArray(saved)?saved.filter(n=>Number.isInteger(n)&&n>=1&&n<=40):[]);
const kidsKey='ignite-40-days-kids-v1';
let kidsSaved=storage.get(kidsKey,[]), kidsCompleted=new Set(Array.isArray(kidsSaved)?kidsSaved.filter(n=>Number.isInteger(n)&&n>=1&&n<=40):[]);
let dark=storage.get('ignite-theme',null) ?? (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
function theme(mode){document.documentElement.dataset.theme=mode; $('themeText').textContent=mode==='dark'?'Light':'Dark';$('theme').setAttribute('aria-label','Switch to '+(mode==='dark'?'light':'dark')+' mode');document.querySelector('meta[name=theme-color]').content=mode==='dark'?'#0d1721':'#14283e'}
theme(dark);$('theme').addEventListener('click',()=>{dark=dark==='dark'?'light':'dark';theme(dark);storage.set('ignite-theme',dark)});
function notice(text){$('notice').textContent=text;$('notice').hidden=false}
function tab(name,focus=true){if(name==='bible'&&active!=='bible'){const view=['today','devotional','kids'].includes(active)?active:'devotional';bibleReturn={view,day:selected,y:window.scrollY};const label=view==='kids'?'kids devotional':view==='today'?'today':'devotional';document.querySelectorAll('[data-bible-return]').forEach(b=>b.textContent='← Back to '+label)}active=name; for(const id of ['today','devotional','bible','worship','kids','steps'])$(id).hidden=id!==name;document.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});if(name==='bible')document.dispatchEvent(new Event('bible-open'));if(focus){window.scrollTo({top:0,behavior:'instant'});$('main').focus({preventScroll:true})}}
function updateProgress(){
 const count=completed.size,pct=Math.round(count/40*100);
 $('progress-label').textContent=count+' of 40 days completed';$('progress-percent').textContent=pct+'%';$('progress-fill').style.width=pct+'%';document.querySelector('[role=progressbar]').setAttribute('aria-valuenow',count);
 $('completed').checked=completed.has(selected);
 $('kids-completed').checked=kidsCompleted.has(selected);
 $('kids-progress').textContent=kidsCompleted.size+' of 40 days celebrated';
 $('kids-stars').replaceChildren(...Array.from({length:40},(_,i)=>{const el=document.createElement('span');el.className=kidsCompleted.has(i+1)?'done':'';el.textContent=kidsCompleted.has(i+1)?'★':'☆';return el}));
}
function renderSong(prefix,song){const link=$(prefix+'-song-link');if(!song||!/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(song.url)){link.hidden=true;return}link.hidden=false;link.href=song.url;$(prefix+'-song-title').textContent=song.title;$(prefix+'-song-artist').textContent=song.artist}
function renderRefs(prefix,refs){const list=$(prefix+'-refs-list');const valid=Array.isArray(refs)?refs.filter(r=>typeof r==='string'&&r.trim()):[];$(prefix+'-refs').hidden=!valid.length;list.replaceChildren(...valid.map(ref=>{const b=document.createElement('button');b.type='button';b.className='scripture-ref';b.dataset.scriptureRef=ref;const t=document.createElement('span');t.textContent=ref;const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent='›';b.append(t,icon);return b}));}
function renderDay(){
 if(!content.length)return;
 const d=content[selected-1];
 $('day').value=selected;$('dev-day').value=selected;$('kids-day').value=selected;
 const week='Week '+d.week+' · '+d.weekTheme;
 for(const id of ['daily-week','dev-week','kids-week'])$(id).textContent=week;
 $('dev-note').textContent=d.fastingNote;
 $('dev-points').replaceChildren(...d.prayerPoints.map(p=>{const li=document.createElement('li');li.textContent=p;return li}));
 const k=d.kids;renderRefs('daily',d.supportingScriptures);renderRefs('dev',d.supportingScriptures);renderRefs('kids',k.supportingScriptures);renderSong('today',d.worship);renderSong('dev',d.worship);renderSong('kids',k.worship);
 $('kids-kicker').textContent='DAY '+selected+' OF 40';$('kids-date').textContent=prettyDate(d.date);$('kids-title').textContent=k.title;$('kids-reading').textContent=k.reading;$('kids-body').textContent=k.devotional;$('kids-prayer').textContent=k.prayer;$('kids-challenge').textContent=k.challenge;
 $('kids-prev').disabled=selected===1;$('kids-next').disabled=selected===40;
 $('daily-date').textContent=prettyDate(d.date);$('daily-title').textContent=d.title;$('daily-reading').textContent=d.reading;$('daily-note').textContent=d.fastingNote;
 $('daily-points').replaceChildren(...d.prayerPoints.map(p=>{const li=document.createElement('li');li.textContent=p;return li}));
 $('today-label').textContent=selected===current?'TODAY · DAY '+selected:'DAY '+selected;
 $('actual-day').hidden=current<1||current>40||selected===current;
 $('dev-kicker').textContent='DAY '+selected+' OF 40';$('dev-date').textContent=prettyDate(d.date);$('dev-title').textContent=d.title;$('dev-reading').textContent=d.reading;
 const [body,prayer]=d.devotional.split('\n\n');$('dev-body').textContent=body;$('dev-prayer').textContent=prayer||'';
 $('prev').disabled=selected===1;$('next').disabled=selected===40;
 updateProgress();
}
function renderDate(){
 $('preparation').hidden=current>=1;$('daily').hidden=current<1;
 $('hero-status').textContent=current<1?'Coming soon':current>40?'Journey complete':'Day '+current+' of 40';
 if(current<1){const ms=Math.max(0,START-2*3600000-Date.now());$('count-days').textContent=Math.floor(ms/DAY);$('count-hours').textContent=String(Math.floor(ms/3600000)%24).padStart(2,'0');$('count-mins').textContent=String(Math.floor(ms/60000)%60).padStart(2,'0')}
}
function syncDate(){const newDay=journeyDay();if(newDay!==current){current=newDay;selected=clamp(current);renderDay()}renderDate()}
function selectDay(n){selected=clamp(n);renderDay()}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{if(!content.length&&!['steps','worship'].includes(b.dataset.tab)){notice('Daily content is still loading.');return}tab(b.dataset.tab)}));
$('day').addEventListener('change',e=>selectDay(Number(e.target.value)));$('dev-day').addEventListener('change',e=>selectDay(Number(e.target.value)));
$('kids-day').addEventListener('change',e=>selectDay(Number(e.target.value)));
$('kids-prev').addEventListener('click',()=>{selectDay(selected-1);window.scrollTo(0,0)});$('kids-next').addEventListener('click',()=>{selectDay(selected+1);window.scrollTo(0,0)});
document.querySelectorAll('[data-bible-return]').forEach(b=>b.addEventListener('click',()=>{const target=bibleReturn;selectDay(target.day);tab(target.view);window.scrollTo({top:target.y,behavior:'instant'})}));
$('connect').addEventListener('click',()=>tab('steps'));
$('kids-completed').addEventListener('change',e=>{if(e.target.checked)kidsCompleted.add(selected);else kidsCompleted.delete(selected);if(!storage.set(kidsKey,[...kidsCompleted]))notice('Progress could not be saved on this device.');updateProgress()});
$('actual-day').addEventListener('click',()=>selectDay(clamp(current)));
$('preview').addEventListener('click',()=>{selectDay(1);tab('devotional')});$('read').addEventListener('click',()=>tab('devotional'));
$('prev').addEventListener('click',()=>{selectDay(selected-1);window.scrollTo(0,0)});$('next').addEventListener('click',()=>{selectDay(selected+1);window.scrollTo(0,0)});
$('completed').addEventListener('change',e=>{if(e.target.checked)completed.add(selected);else completed.delete(selected);if(!storage.set('ignite-40-days-completed-v1',[...completed]))notice('Progress could not be saved. Your browser may have disabled local storage.');updateProgress()});

$('today-worship').addEventListener('click',()=>tab('worship'));
$('kids-worship').addEventListener('click',()=>{tab('worship');$('worship-kids-heading').scrollIntoView({block:'start'});$('worship-kids-heading').focus({preventScroll:true})});
const shareDialog=$('share-dialog');
let shareTitle='',shareText='';
function shareMessage(kind){
 if(!content.length)return;
 const d=content[selected-1],k=d.kids;const [body,closing]=d.devotional.split('\n\n');
 const kids=kind==='kids', title=kids?k.title:d.title, reading=kids?k.reading:d.reading;
 shareTitle='Ignite Hub | Day '+d.day+' — '+title;
 const heading='IGNITE HUB • 40 DAYS OF PRAYER & FASTING\nDay '+d.day+' | '+prettyDate(d.date)+'\n'+title+'\nScripture: '+reading;
 let message;
 if(kind==='prayers')message='Prayer points\n'+d.prayerPoints.map((p,i)=>(i+1)+'. '+p).join('\n\n');
 else if(kids)message='Kids devotional\n'+k.devotional+'\n\nPrayer: '+k.prayer+'\n\nFaith challenge: '+k.challenge;
 else message='Devotional\n'+body+(closing?'\n\nClosing prayer: '+closing:'');
 const deepLink=new URL('./',location.href);deepLink.hash='day='+d.day+'&view='+(kids?'kids':'devotional');
 const extra=(kids?k.supportingScriptures:d.supportingScriptures)||[];if(extra.length)message+='\n\nFurther reading: '+extra.join('; ');shareText=heading+'\n\n'+message+'\n\nRead on Ignite Hub: '+deepLink.href;
 $('share-title').textContent=kind==='prayers'?'Share prayer points':kids?'Share kids devotional':'Share devotional';
 $('share-preview').value=shareText;$('share-status').textContent='';
 $('share-whatsapp').href='https://wa.me/?text='+encodeURIComponent(shareText);
 $('share-native').hidden=typeof navigator.share!=='function';
 if(typeof shareDialog.showModal==='function')shareDialog.showModal();else shareDialog.setAttribute('open','');
}
document.querySelectorAll('[data-share]').forEach(button=>button.addEventListener('click',()=>shareMessage(button.dataset.share)));
$('share-close').addEventListener('click',()=>{if(typeof shareDialog.close==='function')shareDialog.close();else shareDialog.removeAttribute('open')});
$('share-copy').addEventListener('click',async()=>{try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(shareText);$('share-status').textContent='Copied. Paste it into any message or app.';}catch{const p=$('share-preview');p.focus();p.select();$('share-status').textContent='Select and copy the message, then paste it wherever you like.'}});
$('share-native').addEventListener('click',async()=>{try{await navigator.share({title:shareTitle,text:shareText});$('share-status').textContent='Sharing menu closed.';}catch(e){if(e.name!=='AbortError')$('share-status').textContent='Sharing could not open. Try WhatsApp or copy the text.'}});

async function init(){
 try{
 const resp=await fetch('./content.json?v=8');if(!resp.ok)throw Error('Content unavailable');const data=await resp.json();if(!Array.isArray(data)||data.length!==40||!data.every(d=>d.kids&&d.weekTheme&&d.worship&&d.kids.worship))throw Error('Day content unavailable');
 content=data;
 const link=new URLSearchParams(location.hash.slice(1));const linkedDay=Number(link.get('day'));const linkedView=link.get('view');if(Number.isInteger(linkedDay)&&linkedDay>=1&&linkedDay<=40&&['devotional','kids'].includes(linkedView)){selected=linkedDay;active=linkedView;}
 for(const id of ['day','dev-day','kids-day'])$(id).replaceChildren(...content.map(d=>{const o=document.createElement('option');o.value=d.day;o.textContent='Day '+d.day+' · '+prettyDate(d.date);return o}));
 $('week-list').replaceChildren(...content.filter((d,i)=>i%7===0).map(d=>{const b=document.createElement('button');b.type='button';b.className='week-link';const n=document.createElement('span');n.className='week-number';n.textContent=d.week;const label=document.createElement('span');const title=document.createElement('strong');title.textContent=d.weekTheme;const date=document.createElement('small');date.textContent='Days '+d.day+'–'+Math.min(d.day+6,40)+' · '+prettyDate(d.date)+' – '+prettyDate(content[Math.min(d.day+6,40)-1].date);label.append(title,date);const arrow=document.createElement('span');arrow.textContent='›';arrow.setAttribute('aria-hidden','true');b.append(n,label,arrow);b.addEventListener('click',()=>{selectDay(d.day);tab('devotional')});return b}));
 $('loading').hidden=true;syncDate();renderDay();tab(active,false);
 }catch(e){$('loading').textContent='The daily readings could not load. Connect to the internet and reload to download them for offline use.'}
}
init();setInterval(syncDate,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncDate()});
let installPrompt;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false});$('install').addEventListener('click',async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').hidden=true}});
window.addEventListener('appinstalled',()=>{$('install').hidden=true});
if('serviceWorker' in navigator){const wasControlled=!!navigator.serviceWorker.controller;let refreshed=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(wasControlled&&!refreshed){refreshed=true;location.reload()}});navigator.serviceWorker.register('./sw.js?v=8').catch(()=>notice('Offline setup is unavailable in this browser. You can still read while connected.'))}
