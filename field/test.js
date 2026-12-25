// Orders must reach the right bot. Run: node test.js
const {BOTS,ROUTE,route}=require('./bots.js'),T=[['Make a website for a bakery','studios'],['check my mail','main'],['Translate this talk','main'],['the gemeente was unfair to me','consulent'],['Woo demo','demo'],['prepare a Woo file','woo'],['Jamaica bots','cohors'],['make a cartoon about Athens','film'],['storyboard for a video','cinema'],['my budget for January','polder'],['build a new bot','bots'],['plan the operation','war'],['access to information request','info'],['good evening','main'],['note: Anna said call Monday','new'],['Show my card','card'],['take details','receive']];
let bad=0;for(const[q,w]of T){const t=route(q),g=t.go||t.bot.k;if(g!==w){bad++;console.log('FAIL',q,g,w)}}
if(route('Note: Anna said Hi').text!=='Anna said Hi')bad++,console.log('FAIL note text');
if(new Set(ROUTE).size!==BOTS.length||BOTS.some(b=>!ROUTE.includes(b.k)))bad++,console.log('FAIL a bot has no route');
console.log(bad?bad+' failed':T.length+2+' passed');process.exit(bad?1:0);
