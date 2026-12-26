'use strict';
/* The bots of Largus AI. They think inside Claude, on the owner's own account; these pages open only for him.
   To add a bot, add one entry: k id, n name, d what it does, a page, w words that call it. Order of ROUTE decides who hears an order first. */
const PAGE='https://claude.ai/artifact/';
const BOTS=[
 {k:'main',n:'Largus',d:'Your majordomo: talk, translate, mail, notes, hardware upgrades, and Command, which plans a goal across all units.',a:'5771uU1EU4mGnUYQBGD38q',w:'translat|vertaal|mail|partner|majordomo|upgrade|hardware|commander'},
 {k:'polder',n:'Largus I and II \u00b7 Polder',d:'Rules and money: ledgers, checks and deadlines.',a:'4yuUvjGfp5Zn2eRLk48Ug4',w:'polder|money|budget|bookkeep|invoice|ledger|expense|geld|boekhoud|factu'},
 {k:'studios',n:'Largus III \u00b7 Studios',d:'Builds websites and runs the content team.',a:'QV9berMqvk4MxPfU7BeYUb',w:'studios?\\b|websites?\\b|content'},
 {k:'info',n:'Largus IV \u00b7 Access to Information',d:'Information requests and their legal deadlines.',a:'34gGU6MoCirCGyi2Grhy1S',w:'access to information|information request|records request|informatieverzoek'},
 {k:'consulent',n:'Largus V \u00b7 Consulent',d:'Helps when a government body treats someone unfairly.',a:'WgPADLUrZW7EHrjzbFmaDY',w:'consulent|unfair|discriminat|complaint|appeal|bezwaar|klacht|oneerlijk'},
 {k:'cinema',n:'Largus VI \u00b7 Cinema',d:'Directs AI video: storyboard, shots and prompts.',a:'2dFETx56ZFjNizZu8xkXtM',w:'cinema|videos?\\b|storyboard|director'},
 {k:'cohors',n:'Largus\u2019 Cohors',d:'The Jamaica bots and the library that teaches.',a:'7PnRAtFbz1vZ9UuLo7vWkd',w:'cohors|jamaica|library|bibliotheek|teach|lesson|books?\\b'},
 {k:'film',n:'Film crew',d:'Makes short cartoon videos, with Mica on duty.',a:'Xeshgi4D1pYtmRZp2jhZtS',w:'film|cartoon|animation|mica\\b|tekenfilm'},
 {k:'woo',n:'Woo Command',d:'Seven heads and 100 delegates for Dutch government bodies.',a:'RwY2YewLK86nYy7rc3GCS3',w:'woo\\b'},
 {k:'demo',n:'Woo demonstration',d:'Shows officials how a Woo file is prepared.',a:'6VZkqchx8ehzNdHahh4BGM',w:'woo demo'},
 {k:'war',n:'Largus OS, first version',d:'Operations, strategy study and meeting capture.',a:'PaiVc6dmTWTbsdCLKP68eT',w:'warfare|strateg|operations?\\b|war room'},
 {k:'bots',n:'Bot builder',d:'Trains and tests new bots.',a:'YEvqrp4u9gxFufxTRedMbK',w:'bot builder|(?:new|train|build|make)(?: an?| my| the)? (?:new )?bots?\\b'},
 {k:'appmaker',n:'App builder',d:'Turns your words, pictures, text files or saved web pages into a working web app.',a:'5YqYcMgnVmbR6CbMntMS6J',w:'app ?(?:builder|maker)|(?:make|build|create|design|maak|bouw)(?: (?!websites?\\b)\\w+){0,4} apps?\\b'}];
const ROUTE=['demo','woo','bots','appmaker','info','polder','studios','consulent','film','cinema','cohors','war','main'];
/* where does an order go? {go:view} stays in this app, {bot} opens a bot */
const route=q=>{const s=q.trim().toLowerCase().replace(/^(hey |ok |okay )?largus[\s,:]*/,'');let m;
 if(m=/^(?:new note|take a note|note|write down|notitie|noteer|schrijf op)\b[\s:,.]*(.*)$/s.exec(s))return{go:'new',text:q.trim().slice(q.trim().length-m[1].length)};
 if(/\b(my card|business card|visitekaartje|mijn kaart)\b/.test(s))return{go:'card'};
 if(/\b(their details|take details|gegevens)\b/.test(s))return{go:'receive'};
 for(const k of ROUTE){const b=BOTS.find(b=>b.k===k);if(new RegExp('\\b(?:'+b.w+')').test(s))return{bot:b}}
 return{bot:BOTS[0]}};
if(typeof module!=='undefined')module.exports={BOTS,ROUTE,route};
