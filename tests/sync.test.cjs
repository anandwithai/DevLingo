const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Profile}=require('../dist/cloud-sync.js');
const {fresh,normalize}=require('../dist/storage.js');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const bank=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/bank.js'),'utf8')+';bank');
const valid=x=>normalize(x,bank);
const copy=x=>structuredClone(x);
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
function remote(){
 let row={revision:0,progress:fresh()};
 return {read:async()=>copy(row),write:async(rev,progress)=>{if(rev!==row.revision)return null;row={revision:rev+1,progress:copy(progress)};return row.revision}};
}
function setup(storage=memory(),id='u1'){return new Profile(storage,id,valid,fresh)}
function completed(day,score=4){const p=fresh();p.days[day]={score};return p}
test('progress syncs to another device, including cards and same-day unfinished run',async()=>{
 const a=setup(),b=setup(),r=remote();
 const p=completed('2026-12-29');p.cards['java.01']={level:1,due:'2027-01-02'};
 p.run={day:'2026-12-30',daily:true,q:['java.02','java.03','java.04','java.05'],count:1,miss:['java.01'],order:[3,4,5]};
 a.save(p);assert.equal(await a.synchronize(r),'synced');assert.equal(a.record.revision,1);
 assert.equal(await b.synchronize(r),'downloaded');assert.deepEqual(b.record.progress,p);
});
test('offline changes survive reload and sync later; accounts have isolated caches',async()=>{
 const m=memory(),a=setup(m),r=remote();a.save(completed('2026-12-30'));
 await assert.rejects(a.synchronize({read:async()=>{throw Error('offline')}}));
 const reopened=setup(m),other=setup(m,'u2');
 assert.equal(reopened.record.dirty,true);assert.deepEqual(other.record.progress,fresh());
 assert.equal(await reopened.synchronize(r),'synced');
});
test('concurrent changes detect conflict rather than overwriting remote; both resolution paths keep a backup',async()=>{
 const r=remote(),m=memory(),a=setup(),b=setup(m);
 a.save(completed('2026-12-29'));await a.synchronize(r);
 b.save(completed('2026-12-30'));
 assert.equal(await b.synchronize(r),'conflict');
 assert.deepEqual((await r.read()).progress,a.record.progress);
 b.useCloud();assert.equal(b.record.revision,1);assert.deepEqual(b.record.progress,a.record.progress);
 assert.deepEqual(JSON.parse(m.getItem(b.key+'-conflict-backup')),completed('2026-12-30'));
 b.save(completed('2026-12-30'));a.save(completed('2026-12-31'));await a.synchronize(r);
 assert.equal(await b.synchronize(r),'conflict');b.keepDevice();
 assert.deepEqual(JSON.parse(m.getItem(b.key+'-cloud-backup')),completed('2026-12-31'));
 assert.equal(await b.synchronize(r),'synced');assert.equal((await r.read()).revision,3);
});
test('a write acknowledgement cannot accidentally mark newer local changes as synced',async()=>{
 const a=setup(),r=remote();a.save(completed('2026-12-29'));
 const pending={read:r.read,write:async(rev,p)=>{a.save(completed('2026-12-30'));return r.write(rev,p)}};
 assert.equal(await a.synchronize(pending),'pending');assert.equal(a.record.dirty,true);
 assert.equal(await a.synchronize(r),'synced');assert.deepEqual((await r.read()).progress,completed('2026-12-30'));
});
test('lost write response is recovered without a duplicate update',async()=>{
 const a=setup(),r=remote();a.save(completed('2026-12-29'));
 await assert.rejects(a.synchronize({read:r.read,write:async(...x)=>{await r.write(...x);throw Error('lost response')}}));
 assert.equal(await a.synchronize(r),'synced');assert.equal(a.record.revision,1);
});
test('CAS race after remote read is detected',async()=>{
 const a=setup(),b=setup(),r=remote();a.save(completed('2026-12-29'));b.save(completed('2026-12-30'));
 assert.equal(await a.synchronize({read:r.read,write:async(...x)=>{await b.synchronize(r);return r.write(...x)}}),'conflict');
 assert.equal(a.remote.revision,1);assert.equal(a.record.dirty,true);
});
test('malformed remote snapshot is not silently adopted',async()=>{
 const a=setup();await assert.rejects(a.synchronize({read:async()=>({revision:1,progress:{version:99}})}));
 assert.deepEqual(a.record.progress,fresh());
});
