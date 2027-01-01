const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const S = require('../dist/storage.js');
const source = name => fs.readFileSync(path.join(__dirname,'../dist',name),'utf8');
const {bank,topics}=vm.runInNewContext(source('bank.js')+'\n'+source('learning.js')+'\n;({bank,topics})');
const plain = x => JSON.parse(JSON.stringify(x));
function memory(data={}) {const m=new Map(Object.entries(data));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),has:k=>m.has(k)};}
function legacy(overrides={}){return {days:{'2026-12-29':{score:4}},cards:{0:{level:2,due:'2027-01-03'},83:{level:0,due:'2026-12-31'}},enabled:[0,1,2,3,4],...overrides};}
const id = i => S.LEGACY_IDS[i];

test('immutable legacy question IDs, fifteen expanded tracks and a complete migration map',()=>{
  assert.ok(bank.length>=700);assert.equal(topics.length,15);assert.equal(new Set(bank.map(q=>q[7])).size,bank.length);
  assert.deepEqual(plain(bank.slice(0,84).map(q=>q[7])),S.LEGACY_IDS);
  for(let i=0;i<15;i++) assert.ok(bank.filter(q=>q[0]===i).length>=100);
  for(const q of bank){assert.equal(q.length,8);assert.equal(new Set(q.slice(3,6)).size,3);assert.ok(q[1]&&q[3]&&q[6]);}
});
test('migrate all 84 numeric cards, first-attempt history, and pending/missed queue',()=>{
 const old=legacy({cards:Object.fromEntries(S.LEGACY_IDS.map((_,i)=>[i,{level:i%6,due:'2027-01-03'}])),run:{day:'2026-12-30',daily:true,q:[62,83,4],count:2,miss:[0,62],order:[5,3,4],answer:5}});
 const out=S.normalize(old,bank);assert.equal(out.version,4);assert.equal(Object.keys(out.cards).length,84);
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
 assert.equal(m.getItem(S.BACKUP_KEY),raw);assert.equal(JSON.parse(m.getItem(S.KEY)).version,4);assert.deepEqual(S.load(m,bank),out);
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
  for(const f of ['bank.js','learning.js','storage.js','app.js'])vm.runInContext(source(f),context,{filename:f});
  return {run:code=>plain(vm.runInContext(code,context)??null),html:()=>main.innerHTML,setDay:s=>{time=new Date(s+'T12:00:00').getTime()},alerts};
}
function finish(a){while(a.run('session.q.length'))a.run('answer(3);advance()');}
test('one selected subject: same-day resume, two misses on one card, first-attempt score and extra-practice no credit',()=>{
 const m=memory();let a=app(m);assert.match(a.html(),/Today’s review/);a.run('setDailyTopics([0]);start()');const first=a.run('session.q[0]');a.run('answer(4);advance()');
 for(let i=0;i<4;i++)a.run('answer(3);advance()');assert.equal(a.run('session.q[0]'),first);a.run('answer(5);advance()');assert.equal(a.run('session.miss.length'),1);
 a=app(m);a.run('start()');assert.equal(a.run('session.count'),4);assert.equal(a.run('session.q[0]'),first);a.run('answer(3);advance()');
 assert.match(a.html(),/All 5 complete/);assert.equal(a.run('db.days[today].score'),4);assert.deepEqual(a.run('db.days[today].rounds'),{0:4});assert.equal(a.run('db.cards["'+first+'"].level'),0);assert.equal(a.run('streak()'),1);
 a.run('start(0)');finish(a);assert.equal(a.run('Object.keys(db.days).length'),1);assert.equal(a.run('db.days[today].score'),4);
});
test('every selected subject requires its own distinct five-question round; 1-15 subjects',()=>{
 for(let i=1;i<=15;i++){
  const a=app(memory());a.run('setDailyTopics(Array.from({length:'+i+'},(_,i)=>i))');
  assert.match(a.html(),new RegExp('0 of '+i+' daily topics complete'));
  for(let t=0;t<i;t++){
   a.run('start()');assert.equal(a.run('session.daily'),true);assert.equal(a.run('session.topic'),t);
   assert.equal(new Set(a.run('session.q')).size,5);assert.deepEqual(a.run('session.q.map(id=>bankById[id][0])'),[t,t,t,t,t]);finish(a);
   assert.equal(a.run('streak()'),t===i-1?1:0);
   if(t<i-1){assert.equal(a.run('db.days[today]||null'),null);a.run('render()');assert.match(a.html(),new RegExp((t+1)+' of '+i+' daily topics complete'));}
  }
  assert.equal(a.run('Object.keys(db.days[today].rounds).length'),i);a.run('render("history")');assert.match(a.html(),new RegExp((i*5)+'/'+(i*5)+' first try'));
 }
});
test('topic cards and next round mark partial completion; extra and duplicate rounds cannot earn streak',()=>{
 const m=memory();let a=app(m);a.run('setDailyTopics([2,0,6]);start(2)');finish(a);assert.match(a.html(),/2 daily topics left/);assert.equal(a.run('streak()'),0);
 a.run('render()');assert.match(a.html(),/1 of 3 daily topics complete/);assert.match(a.html(),/✓ Done today/);assert.match(a.html(),/Optional · no streak credit/);
 a.run('start(2)');assert.equal(a.run('session.daily'),false);finish(a);a.run('start(1)');assert.equal(a.run('session.daily'),false);finish(a);
 assert.deepEqual(a.run('db.goal.rounds'),{2:5});assert.equal(a.run('streak()'),0);
 a=app(m);a.run('start(6);answer(3);advance();render()');assert.match(a.html(),/Resume · 1\/5/);
 a=app(m);a.run('start(0)');assert.equal(a.run('session.topic'),6);assert.equal(a.run('session.count'),1);finish(a);
 a.run('start()');assert.equal(a.run('session.topic'),0);finish(a);assert.equal(a.run('streak()'),1);assert.deepEqual(a.run('db.days[today].rounds'),{0:5,2:5,6:5});a.run('advance()');assert.equal(a.run('Object.keys(db.days).length'),1);
});
test('topic selection locks after the first round starts, changed preferences apply tomorrow',()=>{
 const m=memory();let a=app(m,'2026-12-31T12:00:00');a.run('setDailyTopics([0,2,6]);start(0);answer(3);advance();render();settings()');
 assert.match(a.html(),/Today’s topics are locked/);a.run('setDailyTopics([0])');assert.deepEqual(a.run('db.goal.topics'),[0,2,6]);assert.deepEqual(a.run('db.enabled'),[0]);
 a=app(m,'2026-12-31T12:00:00');a.run('start()');finish(a);assert.equal(a.run('streak()'),0);a.run('start()');finish(a);assert.equal(a.run('streak()'),0);a.run('start()');finish(a);assert.equal(a.run('streak()'),1);
 a.setDay('2027-01-01');a.run('render();start()');assert.deepEqual(a.run('db.goal.topics'),[0]);finish(a);assert.equal(a.run('streak()'),2);
 a.setDay('2027-01-02');a.run('render();setDailyTopics([0,2]);start()');finish(a);assert.equal(a.run('streak()'),2);
 a.setDay('2027-01-03');a.run('render();start()');assert.equal(a.run('streak()'),0);assert.deepEqual(a.run('db.goal.rounds'),{});assert.equal(a.run('session.count'),0);assert.equal(a.run('db.days["2027-01-02"]||null'),null);
});
test('v3 history survives v4 migration; legacy unfinished mixed round resumes without all-topic credit',()=>{
 const old={version:3,days:{'2026-12-29':{score:4}},cards:{'java.01':{level:1,due:'2027-01-02'}},enabled:[0,2],run:{day:'2026-12-30',daily:true,q:['java.02','python.02','java.03','python.03'],count:1,miss:[],order:[3,4,5]}};
 const m=memory({[S.KEY]:JSON.stringify(old)});let a=app(m);assert.equal(a.run('db.version'),4);assert.deepEqual(a.run('db.days["2026-12-29"]'),{score:4});assert.equal(a.run('streak()'),1);assert.equal(m.getItem(S.BACKUP_KEY),JSON.stringify(old));
 a.run('start()');assert.match(a.html(),/Previous review/);assert.equal(a.run('session.count'),1);finish(a);
 assert.equal(a.run('db.days[today]||null'),null);assert.deepEqual(a.run('db.goal.rounds'),{});a.run('start()');finish(a);assert.equal(a.run('streak()'),1);a.run('start()');finish(a);assert.equal(a.run('streak()'),2);
});
test('v3 earned current day remains credited; a new selection does not remove historical credit',()=>{
 const v3={version:3,days:{'2026-12-30':{score:3}},cards:{},enabled:[0,2,6]},a=app(memory({[S.KEY]:JSON.stringify(v3)}));
 assert.match(a.html(),/Review complete/);assert.equal(a.run('streak()'),1);a.run('settings();setDailyTopics([2])');assert.equal(a.run('streak()'),1);
 a.setDay('2026-12-31');a.run('render();start()');assert.deepEqual(a.run('db.goal.topics'),[2]);finish(a);assert.equal(a.run('streak()'),2);
});
test('midnight while settings are open safely applies preferences to the new day',()=>{
 const a=app(memory(),'2026-12-31T12:00:00');a.run('setDailyTopics([0,2]);start();answer(3);advance();settings()');
 a.setDay('2027-01-01');a.run('setDailyTopics([6]);start()');assert.deepEqual(a.run('db.goal.topics'),[6]);assert.equal(a.run('session.count'),0);assert.equal(a.run('db.goal.day'),'2027-01-01');finish(a);assert.equal(a.run('streak()'),1);
});
test('v4 storage and backups validate locked goals, per-subject rounds and pending answers',()=>{
 const day='2026-12-30',p=S.fresh(),m=memory();
 p.goal={day,topics:[0,2],rounds:{0:4}};p.run={day,daily:true,topic:2,count:0,q:['python.01','python.02','python.03','python.04','python.05'],miss:[],order:[4,3,5],answer:3};
 S.persist(m,p,bank);assert.deepEqual(S.load(m,bank),p);assert.deepEqual(S.restore(m,JSON.stringify(p),bank),p);
 for(const bad of [
  {...p,goal:{...p.goal,topics:[0]}},
  {...p,goal:{...p.goal,rounds:{3:4}}},
  {...p,goal:{...p.goal,rounds:{0:6}}},
  {...p,run:{...p.run,day:'2026-12-31'}},
  {...p,run:{...p.run,topic:0}},
  {...p,run:{...p.run,q:['java.01',...p.run.q.slice(1)]}},
  {...p,days:{[day]:{score:4,rounds:{0:4}}}},
  {...p,days:{'2026-12-29':{score:4,rounds:{0:1}}}}
 ])assert.throws(()=>S.restore(m,JSON.stringify(bad),bank));
 assert.deepEqual(S.load(m,bank),p);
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

test('beginner entry, delayed reviews and progression through every stage for all topics',()=>{
 const a=app(memory())
 for(let t=0;t<15;t++){
  const ids=a.run('lessonQueue('+t+',{},today)')
  assert.deepEqual(a.run(JSON.stringify(ids)+'.map(k=>syllabus[k].stage)'),[0,0,0,0,0])
  assert.deepEqual(a.run('Array.from(new Set(bank.filter(q=>q[0]==='+t+').map(q=>syllabus[q[7]].stage))).sort()'),[0,1,2,3,4])
  const result=a.run('lessonQueue('+t+',Object.fromEntries('+JSON.stringify(ids)+'.map(k=>[k,{level:0,due:today}])),today)')
  assert.equal(result.filter(k=>ids.includes(k)).length,3)
 }
})
test('all tracks teach prerequisites, revisit misses and end with a graded scenario',()=>{
 const a=app(memory())
 assert.doesNotMatch(a.html(),/Advanced practice/)
 a.run('settings()');assert.doesNotMatch(a.html(),/checkbox/);assert.equal(a.html().match(/class=subscription /g).length,15)
 for(let t=0;t<15;t++){
  const path=a.run('bank.filter(q=>q[0]==='+t+').map(q=>[q[7],syllabus[q[7]].stage,syllabus[q[7]].order]).sort((a,b)=>a[1]-b[1]||a[2]-b[2])')
  const cards={}
  for(let stage=0;stage<=4;stage++){
   const keys=path.filter(x=>x[1]===stage).map(x=>x[0])
   const next=()=>a.run('lessonQueue('+t+','+JSON.stringify(cards)+',today)')
   assert.deepEqual(next().slice(0,5),keys.slice(0,5))
   for(const id of keys)cards[id]={level:1,due:'2027-01-02'}
   cards[keys[0]]={level:0,due:'2026-12-30'}
   assert.equal(next()[0],keys[0]);assert.ok(next().every(k=>cards[k]))
   cards[keys[0]]={level:1,due:'2027-01-02'}
  }
  assert.match(path.at(-1)[0],/\.3000$/)
 }
})
test('new decks stay optional, completion is per unique answered card, and saved progress reloads',()=>{
 const m=memory(),a=app(m)
 assert.deepEqual(a.run('db.enabled'),[0,1,2,3,4,5,6])
 assert.equal(a.run('completion(14)'),'0')
 a.run('setDailyTopics([14]);start()');finish(a)
 assert.equal(a.run('completion(14)'),'4.9')
 assert.equal(app(m).run('completion(14)'),'4.9')
 a.run('for(const q of bank.filter(q=>q[0]===14))db.cards[q[7]]={level:1,due:today}')
 assert.equal(a.run('completion(14)'),'100')
 assert.match(a.run('topicCard(14)'),/100%/)
})

test('refresh draws from multiple stages across every deck, with priority for due misses',()=>{
 const a=app(memory());
 for(let t=0;t<topics.length;t++){
   const q=a.run('refreshQueue('+t+',{},today)');
   assert.equal(new Set(q).size,5);
   assert.ok(a.run('new Set('+JSON.stringify(q)+'.map(k=>syllabus[k].stage)).size')>=2);
   assert.ok(q.every(k=>bank.find(b=>b[7]===k)[0]===t));
   assert.equal(a.run('refreshQueue('+t+',{["'+q[0]+'"]:{level:0,due:today}},today)[0]'),q[0]);
 }
});
test('learn and refresh share a streak and mode changes preserve unfinished rounds',()=>{
 const m=memory();let a=app(m);
 a.run('settings()');assert.equal(a.html().match(/data-mode="Refresh"/g).length,15);
 a.run('setDailyTopics([0,2],[0]);start(0)');
 const q=a.run('session.q');
 assert.ok(a.run('session.q.some(k=>syllabus[k].stage>0)'));
 a=app(m);assert.deepEqual(a.run('db.refresh'),[0]);
 a.run('setDailyTopics([0,2],[]);start()');assert.deepEqual(a.run('session.q'),q);
 finish(a);assert.equal(a.run('streak()'),0);
 a.run('start(2)');assert.ok(a.run('session.q.every(k=>syllabus[k].stage===0)'));
 finish(a);assert.equal(a.run('streak()'),1);assert.deepEqual(app(m).run('db.refresh'),[]);
});

test('all fifteen decks support silent recall, matching and ordering',()=>{
 const a=app(memory());
 assert.doesNotMatch(source('app.js'),/AudioContext|getUserMedia|playMorse|speechSynthesis|Play signal/);
 for(let i=0;i<15;i++){
   a.run('session={day:today,daily:false,count:0,miss:[],order:[4,3,5],q:lessonQueue('+i+',{},today)};view="quiz";question()');
   assert.match(a.html(),/Reveal answer/);
   a.run("interact('flip')");assert.match(a.html(),/Review again/);
   a.run('gradeFlash(3);answer(3);advance()');
   assert.match(a.html(),/Match three pairs/);
   assert.equal(a.run('new Set(activity.pairs.map(p=>p[1])).size'),3);
   a.run("for(const i of [2,0,1]){interact('right',i);interact('left',i)}");
   assert.match(a.html(),/Continue to question/);
   a.run("interact('next');answer(3);advance()");
   assert.match(a.html(),/Put in order/);
   a.run("activity.steps.forEach((_,i)=>interact('pick',i));interact('check')");
   assert.match(a.html(),/Nicely done/);
   a.run("interact('next');answer(3);advance();answer(3);advance()");
   assert.match(a.html(),/Perfect recall/);
 }
});
test('mistakes preserve spaced review and a completed checkpoint survives reload',()=>{
 const m=memory();let a=app(m);
 a.run("setDailyTopics([2]);start();interact('flip');gradeFlash(4)");
 const first=a.run('session.miss[0]');
 assert.equal(a.run('session.q.at(-1)'),first);
 a.run("answer(3);advance();answer(3);advance();interact('left',1);interact('right',0)");
 assert.match(a.html(),/don’t match/);
 const key=a.run('session.q[0]');
 a.run("for(let i=0;i<3;i++){interact('left',i);interact('right',i)}interact('next')");
 a=app(m);a.run('start()');assert.doesNotMatch(a.html(),/Match three pairs/);
 assert.equal(a.run('session.checkpoint'),true);
 a.run("answer(3);advance();interact('pick',1);interact('pick',1)");
 assert.deepEqual(a.run('activity.picks'),[1]);
 a.run("interact('remove',0);activity.steps.forEach((_,i)=>interact('pick',activity.steps.length-1-i));interact('check')");
 assert.match(a.html(),/Try step 1/);
 a.run("activity.steps.forEach((_,i)=>interact('pick',i));interact('check');interact('next')");
 assert.equal(a.run('streak()'),0);
 finish(a);assert.equal(a.run('streak()'),1);
 assert.equal(a.run('db.days[today].score'),2);assert.equal(a.run('db.cards["'+key+'"].level'),0);
});

test('native snapshot respects the locked goal, local date, and sign-out without sharing private account data',()=>{
 const a=app(memory(),'2027-01-01T12:00:00',true)
 const bridge=fs.readFileSync(path.join(__dirname,'../ios/Snapshot.js'),'utf8')
 a.run(`location.origin='https://devlingo-daily.vercel.app';location.pathname='/';
 let updates=[],notify;
 window.webkit={messageHandlers:{progress:{postMessage:m=>updates.push(JSON.parse(m))}}};
 document.addEventListener=()=>{};
 class MutationObserver{constructor(fn){notify=fn} observe(){}};void 0
 `)
 a.run(bridge)
 assert.deepEqual(a.run('updates'),[null])
 a.run('db=DevLingoStorage.fresh();setAccountAccess(true);setDailyTopics([0,4]);start(0)')
 finish(a)
 a.run('setDailyTopics([0]);notify()')
 assert.deepEqual(a.run('updates.at(-1)'),{day:'2027-01-01',streak:0,required:2,finished:1,complete:false})
 a.run('start(4)');finish(a)
 assert.deepEqual(a.run('notify();updates.at(-1)'),{day:'2027-01-01',streak:1,required:2,finished:2,complete:true})
 a.setDay('2027-01-02')
 assert.deepEqual(a.run('render();notify();updates.at(-1)'),{day:'2027-01-02',streak:1,required:1,finished:0,complete:false})
 assert.equal(a.run('setAccountAccess(false);notify();updates.at(-1)'),null)
})
