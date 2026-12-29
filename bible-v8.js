'use strict';
(() => {
 const el=id=>document.getElementById(id);
 const names=["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians","Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians","1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter","1 John","2 John","3 John","Jude","Revelation"];
 const ids="GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(" ");
 const counts=[50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22];
 const online={NIV:[111,'New International Version'],AMP:[1588,'Amplified Bible'],MSG:[97,'The Message'],TPT:[1849,'The Passion Translation']};
 const CACHE='ignite-kjv-books-v1';
 // YouVersion's current TPT edition contains selected Old Testament books and the New Testament.
 const tptBooks=new Set('GEN JOS JDG RUT PSA PRO SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' '));
 const url=i=>new URL('./bible-data/'+String(i+1).padStart(2,'0')+'.json',location.href).href;
 const remembered=storage.get('ignite-bible-position-v1',{})||{};
 let book=Number.isInteger(remembered.book)&&remembered.book>=0&&remembered.book<66?remembered.book:42;
 let chapter=Math.max(1,Math.min(counts[book],Number(remembered.chapter)||1));
 const savedVersion=storage.get('ignite-bible-version-v2',null);
 let version=savedVersion==='KJV'||Object.hasOwn(online,savedVersion)?savedVersion:(navigator.onLine?'NIV':'KJV');
 let size=Math.max(.95,Math.min(1.45,Number(storage.get('ignite-bible-size-v1',1.07))||1.07));
 let first=0,last=0,sequence=0,downloading=false,opened=false;
 const loaded=new Map(),pending=new Map();
 const opt=(v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;return o};
 el('bible-book').replaceChildren(...names.map((n,i)=>opt(i,n)));
 function chapterOptions(){el('bible-book').value=book;el('bible-chapter').replaceChildren(...Array.from({length:counts[book]},(_,i)=>opt(i+1,i+1)));el('bible-chapter').value=chapter;el('bible-version').value=version}
 async function getCache(){try{return await caches.open(CACHE)}catch{return null}}
 async function getBook(i){
   if(loaded.has(i))return loaded.get(i);
   if(pending.has(i))return pending.get(i);
   const work=(async()=>{const c=await getCache(),address=url(i);let response=c&&await c.match(address),fromCache=!!response;
     if(!response){response=await fetch(address);if(!response.ok)throw Error('Book unavailable')}
     const clone=response.clone(),data=await response.json();
     if(!Array.isArray(data)||data.length!==counts[i]||data.some(a=>!Array.isArray(a)||a.some(v=>typeof v!=='string')))throw Error('Invalid Bible book');
     if(c&&!fromCache){try{await c.put(address,clone)}catch{}}
     loaded.set(i,data);return data
   })();pending.set(i,work);try{return await work}finally{pending.delete(i)}
 }
 async function offlineStatus(){const c=await getCache();if(!c){el('bible-offline-status').textContent='Offline saving is not available in this browser.';el('bible-download').disabled=true;return}const saved=(await Promise.all(names.map((_,i)=>c.match(url(i))))).filter(Boolean).length;if(!downloading){el('bible-offline-status').textContent=saved===66?'All 66 books saved on this device.':saved+' of 66 KJV books saved on this device.';el('bible-download').textContent=saved===66?'KJV saved offline':'Download entire KJV';el('bible-download').disabled=saved===66}}
 function setSize(){el('bible-verses').style.setProperty('--verse-size',size+'rem');storage.set('ignite-bible-size-v1',size);el('bible-smaller').disabled=size<=.95;el('bible-larger').disabled=size>=1.45}
 function onlineUrl(v,i,ch,start,end){return 'https://www.bible.com/bible/'+online[v][0]+'/'+ids[i]+'.'+ch+(start?'.'+start+(end>start?'-'+end:''):'')+'.'+v}
 function reference(){return names[book]+' '+chapter+(first?':'+first+(last>first?'–'+last:''):'')}
 async function render(){
   const token=++sequence,i=book,ch=chapter,start=first,end=last;
   chapterOptions();storage.set('ignite-bible-position-v1',{book,chapter,version});el('kjv-reader').hidden=version!=='KJV';el('online-reader').hidden=version==='KJV';
   el('bible-prev').disabled=book===0&&chapter===1;el('bible-next').disabled=book===65&&chapter===counts[book];
   if(version!=='KJV'){
     const unavailable=version==='TPT'&&!tptBooks.has(ids[i]);const effective=unavailable?'NIV':version;
     el('bible-online-title').textContent=reference()+' · '+effective;
     el('bible-online-note').textContent=unavailable?'This book is not currently listed in TPT on YouVersion. Read the same passage in NIV instead.':version==='TPT'?'TPT is available for this book on YouVersion. Internet is required.':'Read this exact Scripture on YouVersion. Internet is required.';
     el('bible-online-link').href=onlineUrl(effective,i,ch,start,end);
     el('bible-online-link').textContent='Read '+effective+' on YouVersion ↗';return;
   }
   el('bible-chapter-title').textContent=names[i]+' '+ch;
   el('bible-verses').replaceChildren();el('bible-status').textContent='Loading Scripture…';
   try{
     const data=await getBook(i);if(token!==sequence)return;
     const verses=data[ch-1];const items=verses.map((v,j)=>{const p=document.createElement('p');p.className='bible-verse'+(start&&j+1>=start&&j+1<=Math.max(end,start)?' selected-verse':'');const num=document.createElement('strong');num.textContent=j+1;p.append(num,document.createTextNode(v));return p});
     el('bible-verses').replaceChildren(...items);el('bible-status').textContent=start?'Highlighted: '+reference():'';
     if(start>verses.length)el('bible-status').textContent='Verse is outside this chapter. Showing the chapter instead.';
     offlineStatus();
   }catch(e){if(token===sequence)el('bible-status').textContent='This book is not available right now. Connect to the internet to download it, then try again.'}
 }
 function parse(ref){
   const m=ref.trim().match(/^(.+?)\s+(\d+)(?::(\d+)(?:\s*[-–—]\s*(\d+))?)?$/);
   if(!m)return null;const query=m[1].toLowerCase().replace(/\./g,'').replace(/\s+/g,' ');const alias=query==='psalm'?'psalms':query==='song of songs'?'song of solomon':query;
   let b=names.findIndex(n=>n.toLowerCase()===alias);if(b<0)b=ids.findIndex(x=>x.toLowerCase()===alias);
   if(b<0){const matches=names.map((n,i)=>n.toLowerCase().startsWith(alias)?i:-1).filter(x=>x>=0);if(matches.length===1)b=matches[0]}
   const c=+m[2],s=+m[3]||0,e=+m[4]||s;if(b<0||c<1||c>counts[b]||s<0||e<s)return null;return {book:b,chapter:c,first:s,last:e}
 }
 function go(ref,navigate=true){const p=parse(ref);if(!p){el('bible-search-message').textContent='Enter a valid Scripture, for example John 3:16.';return false}({book,chapter,first,last}=p);el('bible-reference').value=ref;el('bible-search-message').textContent='';if(navigate&&active!=='bible'){opened=true;tab('bible')}render();return true}
 function changeChapter(direction){first=last=0;const n=chapter+direction;if(n<1&&book>0){book--;chapter=counts[book]}else if(n>counts[book]&&book<65){book++;chapter=1}else chapter=Math.max(1,Math.min(counts[book],n));render();el('bible-chapter-title').scrollIntoView({block:'nearest'})}
 el('bible-version').addEventListener('change',e=>{version=e.target.value;storage.set('ignite-bible-version-v2',version);render();if(version!=='KJV')el('online-reader').scrollIntoView({block:'nearest'})});
 el('bible-book').addEventListener('change',e=>{book=+e.target.value;chapter=1;first=last=0;render()});
 el('bible-chapter').addEventListener('change',e=>{chapter=+e.target.value;first=last=0;render()});
 el('bible-prev').addEventListener('click',()=>changeChapter(-1));el('bible-next').addEventListener('click',()=>changeChapter(1));
 el('bible-smaller').addEventListener('click',()=>{size=Math.max(.95,size-.1);setSize()});el('bible-larger').addEventListener('click',()=>{size=Math.min(1.45,size+.1);setSize()});
 el('bible-search').addEventListener('submit',e=>{e.preventDefault();if(go(el('bible-reference').value,false))el(version==='KJV'?'kjv-reader':'online-reader').scrollIntoView({block:'nearest'})});
 el('bible-today').addEventListener('click',()=>{if(content.length&&go(content[clamp(current)-1].reading,false))el(version==='KJV'?'kjv-reader':'online-reader').scrollIntoView({block:'nearest'})});
 for(const [button,reading] of [['daily-bible','daily-reading'],['dev-bible','dev-reading'],['kids-bible','kids-reading']])el(button).addEventListener('click',()=>go(el(reading).textContent));
 document.addEventListener('click',e=>{const button=e.target.closest('[data-scripture-ref]');if(button)go(button.dataset.scriptureRef)});
 document.addEventListener('bible-open',()=>{if(!opened){opened=true;render();offlineStatus()}});
 el('bible-download').addEventListener('click',async()=>{
   if(downloading)return;const cache=await getCache();if(!cache)return;downloading=true;el('bible-download').disabled=true;let done=0,fail=0,next=0;
   const worker=async()=>{while(next<66){const i=next++;try{if(!await cache.match(url(i)))await getBook(i);if(await cache.match(url(i)))done++;else fail++}catch{fail++}el('bible-offline-status').textContent='Downloading KJV: '+(done+fail)+' of 66 checked · '+done+' saved'}};
   await Promise.all(Array.from({length:4},worker));downloading=false;await offlineStatus();if(fail)el('bible-offline-status').textContent+=' Some books could not be saved. Reconnect and retry.';
 });
 chapterOptions();setSize();
})();
