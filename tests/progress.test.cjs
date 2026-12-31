const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const S = require('../dist/storage.js');
const source = name => fs.readFileSync(path.join(__dirname,'../dist',name),'utf8');
const {bank,topics}=vm.runInNewContext(source('bank.js')+'\n;({bank,topics})');
const plain = x => JSON.parse(JSON.stringify(x));
function memory(data={}) {const m=new Map(Object.entries(data));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),has:k=>m.has(k)};}
function legacy(overrides={}){return {days:{'2026-12-29':{score:4}},cards:{0:{level:2,due:'2027-01-03'},83:{level:0,due:'2026-12-31'}},enabled:[0,1,2,3,4],...overrides};}
const id = i => S.LEGACY_IDS[i];

test('84 immutable question IDs, seven balanced tracks and a complete migration map',()=>{
  assert.equal(bank.length,84);assert.equal(topics.length,7);assert.equal(new Set(bank.map(q=>q[7])).size,84);
  assert.deepEqual(plain(bank.map(q=>q[7])),S.LEGACY_IDS);
  for(let i=0;i<7;i++) assert.equal(bank.filter(q=>q[0]===i).length,12);
  for(const q of bank){assert.equal(q.length,8);assert.equal(new Set(q.slice(3,6)).size,3);assert.ok(q[1]&&q[3]&&q[6]);}
});
test('migrate all 84 numeric cards, first-attempt history, and pending/missed queue',()=>{
 const old=legacy({cards:Object.fromEntries(S.LEGACY_IDS.map((_,i)=>[i,{level:i%6,due:'2027-01-03'}])),run:{day:'2026-12-30',daily:true,q:[62,83,4],count:2,miss:[0,62],order:[5,3,4],answer:5}});
 const out=S.normalize(old,bank);assert.equal(out.version,3);assert.equal(Object.keys(out.cards).length,84);
 for(let i=0;i<84;i++)assert.deepEqual(out.cards[id(i)],old.cards[i]);
 assert.deepEqual(out.enabled,[0,1,2,3,4,5,6]);assert.deepEqual(out.days,old.days);
 assert.deepEqual(out.run,{...old.run,q:[id(62),id(83),id(4)],miss:[id(0),id(62)]});
});
test('v2 and custom topic selections are preserved; mapped IDs do not depend on bank order',()=>{
 assert.deepEqual(S.normalize(legacy({v2:true}),bank).enabled,[0,1,2,3,4]);
 assert.deepEqual(S.normalize(legacy({enabled:[1,4]}),bank).enabled,[1,4]);
 assert.deepEqual(S.normalize(legacy(),[...bank].reverse()).cards[id(83)],{level:0,due:'2026-12-31'});
});
test('migration stores an original backup; invalid or failed migration does not overwrite original',()=>{
 const raw=JSON.stringify(legacy()),m=memory({[S.KEY]:raw});const out=S.load(m,bank);
 assert.equal(m.getItem(S.BACKUP_KEY),raw);assert.equal(JSON.parse(m.getItem(S.KEY)).version,3);assert.deepEqual(S.load(m,bank),out);
 const bad=memory({[S.KEY]:'not JSON'});assert.throws(()=>S.load(bad,bank));assert.equal(bad.getItem(S.KEY),'not JSON');
 const failing=memory({[S.KEY]:raw});const set=failing.setItem;failing.setItem=(k,v)=>{if(k===S.KEY)throw Error('quota');set(k,v);};assert.throws(()=>S.load(failing,bank));assert.equal(failing.getItem(S.KEY),raw);
});
test('validated export restores history and unfinished work, invalid data leaves progress unchanged',()=>{
 const original=JSON.stringify(S.fresh()),m=memory({[S.KEY]:original});const db=S.normalize(legacy({run:{day:'2026-12-30',daily:true,q:[1,2,3,4,5],count:0,miss:[1],order:[4,3,5],answer:4}}),bank);
 const backup=JSON.stringify(db);const restored=S.restore(m,backup,bank);assert.deepEqual(restored,db);assert.equal(m.getItem(S.KEY+'-before-restore'),original);
 for(const bad of ['{',JSON.stringify({...db,version:99}),JSON.stringify({...db,enabled:[]}),JSON.stringify({...db,days:{'2026-02-30':{score:4}}}),JSON.stringify({...db,cards:{'missing':{level:1,due:'2027-01-01'}}}),JSON.stringify({...db,run:{...db.run,q:[id(1),id(1),id(2),id(3),id(4)]}})]) {assert.throws(()=>S.restore(m,bad,bank));assert.equal(m.getItem(S.KEY),backup);}
});
// Execute the production JS entry point against a minimal DOM/storage harness.
function app(storage, initial='2026-12-30T12:00:00',auth=false){
  let time=new Date(initial).getTime();class TestDate extends Date{constructor(...args){super(...(args.length?args:[time]));}static now(){return time;}}
  let main={innerHTML:''},nav={};const document={querySelector:q=>q==='main'?main:null,getElementById:id=>nav[id]??(nav[id]={}),createElement:()=>({click(){}})};
  const alerts=[];const context=vm.createContext({document,localStorage:storage,window:{addEventListener(){},DEVLINGO_REQUIRE_AUTH:auth},location:{reload(){}},Date:TestDate,console,alert:s=>alerts.push(s),confirm:()=>true,setInterval(){},setTimeout(){},art(){},Blob,URL});
  for(const f of ['bank.js','storage.js','app.js'])vm.runInContext(source(f),context,{filename:f});
  return {run:code=>plain(vm.runInContext(code,context)??null),html:()=>main.innerHTML,setDay:s=>{time=new Date(s+'T12:00:00').getTime()},alerts};
}
function finish(a){while(a.run('session.q.length'))a.run('answer(3);advance()');}
test('daily run: same-day resume, two misses on one card, first-attempt score and extra-practice no credit',()=>{
 const m=memory();let a=app(m);assert.match(a.html(),/Today’s review/);a.run('start()');const first=a.run('session.q[0]');a.run('answer(4);advance()');
 // cycle back to first question after the other four are correct
 for(let i=0;i<4;i++)a.run('answer(3);advance()');assert.equal(a.run('session.q[0]'),first);a.run('answer(5);advance()');assert.equal(a.run('session.miss.length'),1);
 a=app(m);a.run('start()');assert.equal(a.run('session.count'),4);assert.equal(a.run('session.q[0]'),first);a.run('answer(3);advance()');
 assert.match(a.html(),/All 5 complete/);assert.equal(a.run('db.days[today].score'),4);assert.equal(a.run('db.cards["'+first+'"].level'),0);assert.equal(a.run('streak()'),1);
 a.run('start(0)');finish(a);assert.equal(a.run('Object.keys(db.days).length'),1);assert.equal(a.run('db.days[today].score'),4);
});
test('topic rotation across two days, 1-7 enabled topics, year rollover and missed day',()=>{
 for(let i=1;i<=7;i++){const a=app(memory());a.run('db.enabled = Array.from({length:'+i+'},(_,i)=>i); start()');const q=a.run('session.q');assert.equal(new Set(q).size,5);assert.equal(new Set(a.run('session.q.map(id=>bankById[id][0])')).size,Math.min(i,5));}
 const a=app(memory(),'2026-12-31T12:00:00');a.run('start()');const first=a.run('session.q.map(id=>bankById[id][0])');finish(a);a.setDay('2027-01-01');a.run('render();start()');const second=a.run('session.q.map(id=>bankById[id][0])');assert.equal(new Set([...first,...second]).size,7);finish(a);assert.equal(a.run('streak()'),2);a.setDay('2027-01-03');a.run('render()');assert.equal(a.run('streak()'),0);
});
test('invalid saved data shows a recovery screen rather than overwriting it',()=>{const m=memory({[S.KEY]:'broken'});const a=app(m);assert.match(a.html(),/Progress needs attention/);assert.equal(m.getItem(S.KEY),'broken');});

test('production waits for verified account before showing history, practice or guest data',()=>{
 const raw=JSON.stringify(S.normalize(legacy(),bank)),m=memory({[S.KEY]:raw});
 const a=app(m,'2026-12-30T12:00:00',true);
 assert.match(a.html(),/Sign in to DevLingo/);assert.equal(a.run('accountAccess'),false);
 assert.equal(a.run('document.getElementById("home").hidden'),true);
 assert.equal(a.run('typeof db'),'undefined');
 for(const call of ['render("history")','start()','settings()','backupSettings()','answer(3)','advance()']){a.run(call);assert.match(a.html(),/Sign in to DevLingo/);}
 assert.equal(m.getItem(S.KEY),raw);
 a.run('db=DevLingoStorage.fresh();setAccountAccess(true);render()');
 assert.equal(a.run('document.getElementById("home").hidden'),false);assert.match(a.html(),/Today’s review/);
 a.run('setAccountAccess(false);render()');assert.match(a.html(),/Sign in to DevLingo/);
 assert.equal(a.run('typeof db'),'undefined');assert.equal(m.getItem(S.KEY),raw);
});
