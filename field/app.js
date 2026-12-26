'use strict';
/* Largus AI. Bots are in bots.js. All data stays in this phone's IndexedDB; nothing is sent anywhere by this app. */
const $=i=>document.getElementById(i);
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k.flat().filter(x=>x!=null&&x!==false));return e};
const btn=(t,f,c='')=>el('button',{type:'button',textContent:t,onclick:f,className:c});
let mt;const say=t=>{$('msg').textContent=t;$('msg').hidden=!t;clearTimeout(mt);if(t)mt=setTimeout(()=>$('msg').hidden=true,6000)};

/* storage */
const open=new Promise((ok,no)=>{const r=indexedDB.open('largus-field',1);r.onupgradeneeded=()=>{r.result.createObjectStore('notes',{keyPath:'id'});r.result.createObjectStore('kv')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(s,m,f)=>{const d=await open;return new Promise((ok,no)=>{const t=d.transaction(s,m),r=f(t.objectStore(s));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})};
const all=async()=>(await tx('notes','readonly',s=>s.getAll())).sort((a,b)=>b.at-a.at),put=n=>tx('notes','readwrite',s=>s.put(n)),del=i=>tx('notes','readwrite',s=>s.delete(i)),kv=k=>tx('kv','readonly',s=>s.get(k)),setkv=(k,v)=>tx('kv','readwrite',s=>s.put(v,k));

/* formats */
const vc=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');
const vcard=m=>['BEGIN:VCARD','VERSION:3.0','N:;'+vc(m.name)+';;;','FN:'+vc(m.name),m.org&&'ORG:'+vc(m.org),m.phone&&'TEL;TYPE=CELL:'+vc(m.phone),m.email&&'EMAIL:'+vc(m.email),'END:VCARD'].filter(Boolean).join('\r\n');
const pad=n=>String(n).padStart(2,'0'),stamp=d=>d.getUTCFullYear()+pad(d.getUTCMonth()+1)+pad(d.getUTCDate())+'T'+pad(d.getUTCHours())+pad(d.getUTCMinutes())+'00Z';
const ics=(n,when)=>['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Largus Field//EN','BEGIN:VEVENT','UID:'+n.id+'@largus-field','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(when),'DURATION:PT15M','SUMMARY:'+vc('Follow up: '+(n.who||n.text.slice(0,40)||'note')),'DESCRIPTION:'+vc(text(n)),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Follow up','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
const text=n=>[new Date(n.at).toLocaleString(),n.mission,n.who&&'Who: '+n.who,n.where&&'Where: '+n.where,n.contact&&'Contact: '+n.contact,n.text,n.next&&'Next: '+n.next].filter(Boolean).join('\n');
const share=async(name,type,body)=>{const f=new File([body],name,{type});if(type==='text/plain'&&navigator.share){try{await navigator.share({title:'Largus AI',text:body});return}catch(e){if(e.name==='AbortError')return}}
  const a=el('a',{href:URL.createObjectURL(f),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);say('Saved in your downloads: '+name)};

/* speech: Chrome turns it into text online; the phone keyboard's microphone also works */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
const mic=(box,lang)=>{if(!SR)return null;const b=btn('Speak',()=>{if(rec){rec.stop();return}const base=box.value.trim();let fin='';rec=new SR();rec.lang=lang();rec.continuous=true;rec.interimResults=true;
  rec.onresult=e=>{fin='';let part='';for(const r of e.results){if(r.isFinal)fin+=r[0].transcript+' ';else part+=r[0].transcript}box.value=[base,(fin+part).trim()].filter(Boolean).join(' ');box.dispatchEvent(new Event('input'))};
  rec.onerror=e=>say(e.error==='not-allowed'?'The microphone is blocked. Allow it in the site settings, or type.':e.error==='network'?'Speech needs a connection. Type, or use Record.':'I did not hear anything. Try again.');
  rec.onend=()=>{rec=null;b.textContent='Speak';b.className=''};rec.start();b.textContent='Stop';b.className='bad'});return b};

/* missions and tenets: starters are generic, your own changes stay on the phone */
const TENETS=['Being challenged is the prize. Ask where you are wrong.','Listen before you speak.','Write down what was said, and who said it.','Say openly that Largus is an AI. Never record in secret.','A no is an answer. Ask who else to call.','He serves; a human answers.'];
const START=[
 {id:'m1',name:'Mission 1: The hardware lab',aim:'Find out who can build a research device with an outsider.',line:'Ik denk dat je de activiteit van mitochondri\u00ebn kunt meten met een kleiner en goedkoper apparaat dan nu. Waar zit ik fout?',ask:'Werkt u ook voor mensen van buiten?\nWat hebt u nodig om een idee te beoordelen?\nAls u het niet doet, wie zou u dan bellen?',done:false},
 {id:'m2',name:'Mission 2: Hanze, and documentation',aim:'Get one name at Hanze who can put a student team on a first prototype. Document every talk within ten minutes.',line:'Ik zoek een studententeam dat een eerste prototype wil maken van een meetapparaat. Waar zou dit idee volgens u op stuklopen?',ask:'Bij welke opleiding past deze opdracht?\nWanneer moet een opdracht binnen zijn voor het semester van februari?\nWat moet ik op papier zetten?\nMag ik uw naam noteren?',done:false},
 {id:'m3',name:'Mission 3: The company',aim:'Know what founding the company costs, risks and changes, before signing anything.',line:'Ik wil een bv oprichten voor software. Wat zou u mij afraden?',ask:'Wat kost het in totaal?\nWaar ben ik zelf voor aansprakelijk?\nWat moet ik eerst regelen?',done:false}];
const missions=async()=>(await kv('missions')||START).map(m=>({...m,ask:m.ask.replaceAll('\\n','\n')}));   // earlier copies saved a visible \n in Mission 2
let mis=null,order='',speech='en-GB';
const obey=q=>{q=q.trim();if(!q)return say('Tell me what you need first.');const t=route(q);order='';
 if(t.go){if(t.go==='new'){draft={...blank(),text:t.text};setkv('draft',draft).then(()=>go('new'))}else go(t.go);return}
 const open=()=>{const a=el('a',{href:PAGE+t.bot.a,target:'_blank',rel:'noopener'});document.body.append(a);a.click();a.remove()};
 const p=navigator.clipboard?navigator.clipboard.writeText(q):Promise.reject();p.then(()=>say(t.bot.n+' is open. Your order is copied: paste it there.'),()=>say(t.bot.n+' is open. Give your order there.'));open();draw()};
/* views */
let draft=null,cur=null,ask=null,urls=[];
const blank=()=>({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:Date.now(),who:'',where:'',contact:'',text:'',next:'',mission:'',photo:null,audio:null});
const go=v=>{if(location.hash==='#'+v)draw();else location.hash=v};
const field=(o,k,l,rows,ph)=>{const i=rows?el('textarea',{rows}):el('input',{type:'text'});i.id=k;i.value=o[k]||'';i.placeholder=ph||'';i.oninput=()=>{o[k]=i.value;if(o===draft)setkv('draft',draft).catch(()=>{})};return el('label',{},el('span',{},l),i)};
const url=b=>{const u=URL.createObjectURL(b);urls.push(u);return u};
const small=async f=>{const b=await createImageBitmap(f),k=Math.min(1,1600/Math.max(b.width,b.height)),c=el('canvas',{width:Math.round(b.width*k),height:Math.round(b.height*k)});c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.82))};
const V={
async home(){const L=await all(),due=L.filter(n=>n.next),Q=await missions(),o=el('textarea',{id:'order',rows:2,value:order,placeholder:'Make a website for a bakery'}),hint=el('p',{className:'s',id:'who'}),look=()=>{order=o.value;const t=order.trim()&&route(order);hint.textContent=!t?'I choose the right bot for you.':t.bot?'This goes to '+t.bot.n+'.':'I do this here.'};o.oninput=look;look();
  return [el('h1',{},'Your orders, sir?'),el('label',{style:'margin-top:0'},el('span',{},'Tell Largus what you need'),o),hint,el('div',{className:'row'},mic(o,()=>speech),btn('Go',()=>obey(o.value),'go')),
  el('div',{className:'row'},btn('New note',()=>go('new')),btn('My card',()=>go('card')),btn('Take their details',()=>go('receive')),btn('All bots',()=>go('bots'))),
  ask&&el('div',{className:'row'},btn('Install on this phone',install,'go')),
  el('h2',{},'Missions'),Q.map(m=>{const b=btn('',()=>{mis=m.id;go('mission')},'it'),c=L.filter(n=>n.mission===m.name).length;b.append(el('b',{},(m.done?'\u2713 ':'')+m.name),m.aim,el('small',{},'\n'+c+(c===1?' note':' notes')));return b}),
  el('details',{},el('summary',{style:'cursor:pointer;font-weight:600;min-height:44px;padding:10px 0'},'Our tenets'),TENETS.map(t=>el('p',{},t))),
  el('h2',{},due.length?'Follow up':'Nothing to follow up'),due.slice(0,5).map(item)]},
async bots(){return [el('h1',{},'All bots'),el('p',{className:'s'},'They think inside Claude, on your own account. Stay signed in to Claude on this phone.'),
  BOTS.map(b=>{const a=el('a',{href:PAGE+b.a,target:'_blank',rel:'noopener',className:'it bot'});a.append(el('b',{},b.n),b.d);return a})]},
async mission(){const Q=await missions(),m=Q.find(x=>x.id===mis);if(!m)return V.home();const keep=()=>setkv('missions',Q),f=(k,l,n)=>{const x=field(m,k,l,n);x.lastChild.addEventListener('change',keep);return x},mine=(await all()).filter(n=>n.mission===m.name);
  return [el('h1',{},m.name),el('p',{},m.aim),el('div',{className:'card'},el('p',{lang:'nl',style:'font-weight:700'},m.line),m.ask.split('\n').filter(Boolean).map(q=>el('p',{lang:'nl'},q))),
  el('div',{className:'row'},btn('Write it down',()=>{draft={...blank(),mission:m.name};setkv('draft',draft).then(()=>go('new'))},'go'),btn(m.done?'Open again':'Mission done',async()=>{m.done=!m.done;await keep();draw()})),
  el('h2',{},mine.length?'What we know':'Nothing written down yet'),mine.map(item),
  el('details',{},el('summary',{style:'cursor:pointer;font-weight:600;min-height:44px;padding:10px 0'},'Change this mission'),f('aim','Aim',2),f('line','The claim or question they may challenge',3),f('ask','Then ask, one per line',4))]},
async new(){if(!draft)draft=await kv('draft')||blank();const t=field(draft,'text','What happened?',5,'Speak or type'),box=t.querySelector('textarea'),lang=el('select',{id:'lang',ariaLabel:'Speech language'},el('option',{value:'en-GB',textContent:'English'}),el('option',{value:'nl-NL',textContent:'Dutch'}));const Q=await missions();lang.value=await kv('lang')||'en-GB';lang.onchange=()=>{speech=lang.value;setkv('lang',speech)};
  const pic=el('input',{type:'file',accept:'image/*',hidden:true});pic.setAttribute('capture','environment');pic.onchange=async()=>{if(!pic.files[0])return;try{draft.photo=await small(pic.files[0]);await setkv('draft',draft);draw()}catch(e){say('That photo could not be used.')}};
  return [el('h1',{},'New note'),t,el('div',{className:'row'},mic(box,()=>lang.value),recorder(),el('label',{className:'file',style:'margin:0'},draft.photo?'Replace photo':'Photo',pic)),SR&&lang,
  draft.photo&&el('img',{className:'ph',src:url(draft.photo),alt:'Photo in this note'}),draft.audio&&el('audio',{controls:true,src:url(draft.audio)}),
  (()=>{const x=el('select',{id:'mission'},el('option',{value:'',textContent:'No mission'}),Q.map(m=>el('option',{value:m.name,textContent:m.name})));x.value=draft.mission||'';x.onchange=()=>{draft.mission=x.value;setkv('draft',draft)};return el('label',{},el('span',{},'Mission'),x)})(),
  field(draft,'who','Who did you speak to?'),field(draft,'where','Where?',0,'Building, desk, department'),field(draft,'contact','Their phone or email'),field(draft,'next','What is next?',0,'Call the project coordinator'),
  el('div',{className:'row'},btn('Save note',async()=>{if(![draft.text,draft.who,draft.where,draft.contact,draft.next].some(x=>x.trim())&&!draft.photo&&!draft.audio)return say('There is nothing in this note yet.');try{await put(draft)}catch(e){return say('The phone could not save this. Free some space and try again.')}await setkv('draft',null);draft=null;say('Saved on this phone.');go('notes')},'go'),btn('Discard',async()=>{if(!confirm('Discard this note?'))return;draft=null;await setkv('draft',null);go('home')})),
  el('p',{className:'s'},'Typing and photos make no sound from Largus. Speak sends sound to Google to turn it into text. Record keeps the sound on this phone. Ask people before you record them.')]},
async card(){const m=await kv('me')||{};if(!m.name)return [el('h1',{},'Make your card first'),el('p',{},'It takes a minute and stays on this phone.'),btn('Fill in my card',()=>go('setup'),'go')];
  const q=qrcode(0,'M');qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8']||(s=>[...new TextEncoder().encode(s)]);q.addData(vcard(m));q.make();
  return [el('div',{className:'card'},el('h1',{},m.name),m.org&&el('p',{},m.org),m.nl&&el('p',{lang:'nl'},m.nl),m.en&&el('p',{lang:'en'},m.en),el('div',{className:'qr'},el('img',{src:q.createDataURL(6,12),alt:'QR code with my contact details'})),el('p',{className:'s'},'Scan to save my details')),
  el('div',{className:'row'},btn('Take their details',()=>go('receive'),'go'),btn('Send my card',()=>share('my-card.vcf','text/vcard',vcard(m))))]},
async receive(){const o={who:'',where:'',contact:'',text:'',next:''};const c=el('input',{type:'checkbox',id:'ok'});return [el('h1',{},'Your details'),el('p',{},'Mag ik contact met u opnemen? U kunt hieronder uw gegevens invullen.'),el('p',{className:'s'},'May I contact you? Please fill in your details. They stay on this phone and are only used to follow up on our talk.'),
  field(o,'who','Naam / Name'),field(o,'where','Afdeling / Department'),field(o,'contact','Telefoon of e-mail / Phone or email'),field(o,'next','Wie kan ik het beste spreken? / Who should I speak to?'),
  el('label',{className:'c'},c,el('span',{},'Ja, u mag mij hierover benaderen / Yes, you may contact me about this')),
  btn('Opslaan / Save',async()=>{if(!o.contact.trim()&&!o.next.trim())return say('Vul een contact in / Fill in a contact');if(o.contact.trim()&&!c.checked)return say('Zet eerst het vinkje / Please tick the box first');try{await put({...blank(),...o,text:'Gave these details in person.'})}catch(e){return say('The phone could not save this.')}say('Dank u wel / Thank you');go('home')},'go')]},
async notes(){const L=await all(),b=el('div'),q=el('input',{type:'search',id:'q',placeholder:'Search notes',ariaLabel:'Search notes'}),show=()=>{const s=q.value.toLowerCase(),F=L.filter(n=>text(n).toLowerCase().includes(s));b.replaceChildren(...(F.length?F.map(item):[el('p',{className:'s'},L.length?'No note matches.':'No notes yet.')]))};q.oninput=show;show();
  return [el('h1',{},'Notes'),q,el('div',{className:'row'},btn('New note',()=>go('new'),'go'),L.length&&btn('Send all as text',()=>share('largus-notes.txt','text/plain',L.map(text).join('\n\n---\n\n')))),b]},
async note(){const n=(await all()).find(x=>x.id===cur);if(!n)return V.notes();const w=el('input',{type:'datetime-local',id:'when'}),d=new Date(Date.now()+864e5);d.setHours(10,0,0,0);w.value=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T10:00`;
  return [el('h1',{},n.who||'Note'),el('p',{style:'white-space:pre-wrap;overflow-wrap:anywhere'},text(n)),n.photo&&el('img',{className:'ph',src:url(n.photo),alt:'Photo in this note'}),n.audio&&el('audio',{controls:true,src:url(n.audio)}),
  el('div',{className:'row'},btn('Send to Claude or another app',()=>share('note.txt','text/plain',text(n)),'go'),btn('Edit',()=>{draft={...n};go('new')}),n.next&&btn('Follow-up done',async()=>{await put({...n,text:n.text+'\nDone: '+n.next,next:''});draw()}),btn('Delete',async()=>{if(!confirm('Delete this note? It cannot be brought back.'))return;await del(n.id);go('notes')},'bad')),
  el('h2',{},'Reminder'),el('p',{className:'s'},'Goes into your calendar app, which alerts you even when Largus is closed.'),w,el('div',{className:'row'},btn('Add to calendar',()=>w.value?share('follow-up.ics','text/calendar',ics(n,new Date(w.value))):say('Pick a time first.')))]},
async setup(){const m=await kv('me')||{},on='Notification' in window&&Notification.permission==='granted';const f=(k,l,r,p)=>{const x=field(m,k,l,r,p);x.lastChild.addEventListener('input',()=>setkv('me',m));return x};
  const alone=matchMedia('(display-mode:standalone)').matches;return [el('h1',{},'Setup'),
  el('h2',{},'Install'),el('p',{className:'s'},alone?'Installed. Hold the icon on your home screen for New note, Take details and My card.':ask?'Puts Largus on your home screen, full screen and offline.':'In Chrome, tap the three dots, then Add to Home screen, then Install.'),!alone&&ask&&btn('Install on this phone',install,'go'),
  el('h2',{},'Quick panel'),el('p',{className:'s'},'Keeps Largus in the panel you pull down, with New note and Take details. If you swipe it away, open Largus once and it comes back.'),el('div',{className:'row'},btn(on&&await kv('quick')?'Turn off':'Turn on',async()=>{if(await kv('quick')&&on){await setkv('quick',false);await quick();return draw()}if(!('Notification' in window))return say('Open this page in Chrome to use notifications.');if(await Notification.requestPermission()!=='granted')return say('Notifications are blocked. Allow them in the site settings in Chrome.');await setkv('quick',true);await quick();say('Pull down the panel to see it.');draw()},'go')),
  el('h2',{},'My card'),f('name','Name'),f('org','Business or role'),f('nl','What I am here for, in Dutch',3,'Ik zoek het laboratorium dat apparatuur ontwikkelt'),f('en','The same in English',3),f('phone','Phone'),f('email','Email'),el('p',{className:'s'},'Saved as you type. Everything you fill in here shows on the card.'),
  el('h2',{},'Your data'),el('p',{className:'s'},'Notes, photos and sound are only on this phone. Removing the app\'s data in Chrome deletes them, so send yourself a copy now and then with "Send all as text".')]}
};
const item=n=>{const b=btn('',()=>{cur=n.id;go('note')},'it');b.append(el('b',{},n.who||n.where||'Note'),(n.text||'').slice(0,140),n.next?'\nNext: '+n.next:'',el('small',{},'\n'+new Date(n.at).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})));return b};
let mr=null;const recorder=()=>{if(!window.MediaRecorder||!navigator.mediaDevices)return null;const b=btn(draft.audio?'Record again':'Record',async()=>{if(mr){mr.stop();return}try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),p=[],d=draft;mr=new MediaRecorder(s);mr.ondataavailable=e=>p.push(e.data);mr.onstop=async()=>{s.getTracks().forEach(t=>t.stop());d.audio=new Blob(p,{type:mr.mimeType});mr=null;if(draft===d){await setkv('draft',d);if(location.hash==='#new')draw()}};mr.start();b.textContent='Stop recording';b.className='bad'}catch(e){mr=null;say('The microphone is blocked. Allow it in the site settings.')}});return b};
const install=async()=>{if(!ask)return;ask.prompt();const r=await ask.userChoice;ask=null;if(r.outcome==='accepted')say('Largus is being installed.');draw()};
const quick=async()=>{if(!('serviceWorker' in navigator))return;const r=await navigator.serviceWorker.ready;if(!(await kv('quick'))){(await r.getNotifications({tag:'quick'})).forEach(n=>n.close());return}if(Notification.permission!=='granted')return;
  await r.showNotification('Largus AI is ready',{body:'Tap to give an order',tag:'quick',silent:true,requireInteraction:true,icon:'icon-192.png',badge:'icon-192.png',data:{go:'home'},actions:[{action:'new',title:'New note'},{action:'receive',title:'Take details'}]})};
let turn=0;const draw=async()=>{const me=++turn,h=location.hash.slice(1),v=Object.hasOwn(V,h)?h:'home';if(rec)rec.stop();if(mr&&v!=='new')mr.stop();const old=urls;urls=[];let k;try{k=await V[v]()}catch(e){k=[el('h1',{},'Largus could not open its storage'),el('p',{},'Close private browsing or free some space, then open it again.')]}if(me!==turn)return;
  $('m').replaceChildren(...k.flat().filter(Boolean));old.forEach(u=>URL.revokeObjectURL(u));document.querySelectorAll('nav button').forEach(b=>b.dataset.go===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))};
document.querySelector('nav').onclick=e=>{const v=e.target.dataset.go;if(v)go(v)};
addEventListener('hashchange',()=>{scrollTo(0,0);draw()});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;if(['','#home','#setup'].includes(location.hash))draw()});
if('serviceWorker' in navigator){if(navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(['#new','#receive','#setup'].includes(location.hash)||order.trim()||rec||mr)say('Largus AI has been updated. Close the app and open it again.');else location.reload()});navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&Object.hasOwn(V,e.data.go))go(e.data.go)});quick().catch(()=>{})}
navigator.storage?.persist?.().catch(()=>{});kv('lang').then(l=>{if(l)speech=l}).catch(()=>{});draw();
