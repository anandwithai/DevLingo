const {test}=require('node:test');
const assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
const plain=x=>JSON.parse(JSON.stringify(x));
const project='https://demo-project.supabase.co', origin='https://devlingo.test';
const email='learner@example.com', hash='a'.repeat(56);
const user={id:'learner-id',email};
const token={user,access_token:'test-access-token',refresh_token:'test-refresh-token'};
const link=(type='magiclink',target=origin+'/')=>project+'/auth/v1/verify?token='+hash+'&type='+type+'&redirect_to='+encodeURIComponent(target);
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),dump:()=>JSON.stringify([...m])}}
class Element{
  constructor(tag){this.tag=tag;this.children=[];this.events={};this.value='';this.textContent='';this.hidden=false;this.innerHTML='';}
  setAttribute(k,v){this[k]=v;}
  addEventListener(k,f){this.events[k]=f;}
  append(...nodes){for(const n of nodes){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);this.children.push(n);n.parent=this;}if(this.tag==='head')for(const n of nodes)n.onload?.();}
  replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.append(...nodes);}
  get childElementCount(){return this.children.length}
  querySelectorAll(selector){const tags=selector.split(',');return this.children.flatMap(n=>[...(tags.includes(n.tag)?[n]:[]),...n.querySelectorAll(selector)]);}
  reportValidity(){return /^.+@.+\..+$/.test(this.value);}
  async submit(){await this.events.submit({preventDefault(){}});}
  async click(){await this.events.click?.();}
}
function find(node,predicate){
  if(predicate(node))return node;
  for(const child of node.children){const f=find(child,predicate);if(f)return f;}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function harness({session=null,verified=token,verifyError=null,sendError=null,rejectUser=false,relay=new Map(),sessionStore=memory(),localStore=memory(),url=origin+'/',standalone=false,hidden=false}={}){
  const main=new Element('main'),panel=new Element('div'),head=new Element('head'),nav={},storage=localStore,requests=[],events={};
  let persisted=session,onAuth;
  const real={
    auth:{
      async getSession(){return {data:{session:persisted}}},
      async signInWithOtp(params){requests.push(['request',plain(params)]);return {error:sendError}},
      async getUser(){requests.push(['getUser']);return rejectUser?{error:{code:'bad_jwt'}}:{data:{user:persisted?.user}}},
      async setSession(params){requests.push(['install',plain(params)]);persisted=verified;onAuth?.('SIGNED_IN',persisted);return {data:{session:persisted}}},
      async signOut(){requests.push(['signOut']);persisted=null;onAuth?.('SIGNED_OUT',null);return {error:null}},
      onAuthStateChange(callback){onAuth=callback;}
    },
    from(){requests.push(['read']);return {select(){return this},eq(){return this},async maybeSingle(){return {data:null}}}},
    async rpc(){throw Error('Unexpected write')}
  };
  const code='11111111-1111-4111-8111-111111111111';
  const supabase={createClient(url,key,options){
    assert.equal(url,project);if(!options.auth.storageKey){
      assert.equal(options.auth.persistSession,true);assert.equal(options.auth.autoRefreshToken,true);
      assert.equal(options.auth.storage,storage);return real;
    }
    if(options.auth.storageKey==='devlingo-relay')return {rpc:async(name,args)=>{
      requests.push([name,plain(args)]);const p=relay.get(args.p_id);
      if(name.endsWith('_create')){relay.set(args.p_id,{secret:args.p_secret});return {data:true};}
      if(name.endsWith('_publish')){if(!p||p.code)return {data:false};p.code=args.p_code;return {data:true};}
      if(name.endsWith('_take')){if(!p||p.secret!==args.p_secret||!p.code)return {data:null};relay.delete(args.p_id);return {data:p.code};}
      if(name.endsWith('_cancel')){if(p?.secret===args.p_secret)relay.delete(args.p_id);return {data:true};}
    },auth:{async dispose(){}}};
    if(options.auth.flowType==='pkce'){
      const {storage,storageKey}=options.auth;
      return {auth:{
        async signInWithOtp(params){storage.setItem(storageKey+'-code-verifier','mock-verifier');requests.push(['request',plain(params)]);return {error:sendError};},
        async exchangeCodeForSession(c){requests.push(['exchange',c]);assert.equal(c,code);assert.equal(storage.getItem(storageKey+'-code-verifier'),'mock-verifier');return {data:{session:verified},error:verifyError};},
        async signOut(){requests.push(['discardTemporarySession']);return {error:null}},async dispose(){}
      }};
    }
    assert.equal(options.auth.persistSession,false);assert.equal(options.auth.autoRefreshToken,false);assert.equal(options.auth.detectSessionInUrl,false);
    return {auth:{
      async verifyOtp(params){requests.push(['verify',plain(params)]);return {data:{session:verified},error:verifyError}},
      async signOut(){requests.push(['discardTemporarySession']);return {error:null}},
      async dispose(){requests.push(['disposeTemporaryClient'])},
    }};
  }};
  const listen=(k,v)=>{const before=events[k];events[k]=async()=>{await before?.();await v();};};
  const document={head,hidden,addEventListener:listen,querySelector:q=>q==='main'?main:null,getElementById:id=>id==='cloudPanel'?panel:nav[id]??(nav[id]=new Element('button')),createElement:tag=>new Element(tag)};
  const context=vm.createContext({document,localStorage:storage,sessionStorage:sessionStore,crypto:webcrypto,history:{replaceState:(a,b,target)=>{requests.push(['scrub',target])}},window:{navigator:{standalone},addEventListener:listen,DEVLINGO_CONFIG:{url:project,key:'sb_publishable_test'},supabase},location:{origin,pathname:'/',href:url},console,confirm:()=>false,alert(){},art(){},setTimeout,clearTimeout,setInterval(){},URL,Blob});
  for(const f of ['bank.js','learning.js','storage.js','app.js','cloud-sync.js','handoff.js','cloud-ui.js'])vm.runInContext(source(f),context,{filename:f});
  await flush();await flush();
  const byId=id=>find(panel,n=>n.id===id),button=txt=>find(panel,n=>n.tag==='button'&&n.textContent===txt),form=()=>find(panel,n=>n.tag==='form');
  return {byId,button,form,main,storage,requests,nav,events,persisted:()=>persisted,
    loggedIn:()=>vm.runInContext('accountAccess',context),message:()=>find(panel,n=>n.className==='auth-message')?.textContent,
    authEvent:(event,s)=>onAuth(event,s),sessionStore,relay,context,panel};
}
async function enter(h,{send=true}={}){
  h.byId('signin-email').value=email;
  if(send)await h.form().submit();
  else await h.button('Already have a code or sign-in link?').click();
}
async function pasteMode(h){await h.button('Email contains a link instead? Paste it here').click();}

const authCode='11111111-1111-4111-8111-111111111111';
function pending(h){return vm.runInContext('DevLingoHandoff.load()',h.context)}
function callbackURL(p){return origin+'/?handoff='+p.id+'&code='+authCode+'&sb_flow_id=fixture'}
test('cross-browser callback requires confirmation; original tab exchanges code, no tokens in relay',async()=>{
  const h=await harness();await enter(h);const p=pending(h);assert.ok(p);
  assert.equal(h.requests.find(r=>r[0]==='request')[1].options.emailRedirectTo,origin+'/?handoff='+p.id);
  assert.match(h.message(),new RegExp(p.id.slice(0,6).toUpperCase()));
  const b=await harness({relay:h.relay,url:callbackURL(p),session:token});
  assert.match(b.main.innerHTML,/Confirm DevLingo sign-in/);assert.equal(b.loggedIn(),false);
  assert.equal(b.requests.some(r=>r[0]==='devlingo_handoff_publish'),false);
  assert.deepEqual(b.requests[0],['scrub',origin+'/']);assert.equal(b.requests.some(r=>r[0]==='getUser'),false);
  await b.button('Confirm sign-in on requesting device').click();
  assert.deepEqual(h.relay.get(p.id),{secret:p.secret,code:authCode});
  await h.events.focus();await flush();
  assert.equal(h.loggedIn(),true);assert.equal(pending(h),null);assert.equal(h.relay.has(p.id),false);
  assert.equal(h.requests.filter(r=>r[0]==='exchange').length,1);
  assert.equal(b.persisted(),token);
});
test('same initiating tab callback automatically completes and reload restores access',async()=>{
  const a=await harness();await enter(a);const p=pending(a);
  const b=await harness({relay:a.relay,url:callbackURL(p),sessionStore:a.sessionStore});
  await flush();assert.equal(b.loggedIn(),true);assert.equal(pending(b),null);assert.equal(b.requests.filter(r=>r[0]==='exchange').length,1);
});
test('standalone app restores pending verifier after relaunch; wrong email never installs session',async()=>{
  const shared=memory(),a=await harness({standalone:true,localStore:shared});await enter(a);const p=pending(a);
  const b=await harness({standalone:true,localStore:shared,relay:a.relay,verified:{...token,user:{id:'other',email:'other@example.com'}}});
  assert.equal(pending(b).id,p.id);
  const c=await harness({relay:a.relay,url:callbackURL(p),localStore:shared});await c.button('Confirm sign-in on requesting device').click();
  await b.events.focus();assert.equal(b.loggedIn(),false);assert.equal(b.requests.some(r=>r[0]==='install'),false);assert.equal(pending(b),null);
});
test('cancel and invalid callback do not exchange code; polling suspended on background tab',async()=>{
  const a=await harness({hidden:true});await enter(a);const p=pending(a);
  const b=await harness({relay:a.relay,url:callbackURL(p)});await b.button('Confirm sign-in on requesting device').click();
  await a.events.focus();assert.equal(a.requests.some(r=>r[0]==='exchange'),false);
  await a.button('Cancel waiting for email link').click();await flush();
  assert.equal(pending(a),null);assert.equal(a.relay.has(p.id),false);
  const bad=await harness({url:origin+'/?handoff=bad&code=bad'});assert.equal(bad.button('Confirm sign-in on requesting device'),undefined);
});
test('malformed query, duplicate code, fragment, and expired local state fail closed',async()=>{
  const a=await harness();await enter(a);const p=pending(a);
  for(const url of [callbackURL(p)+'&code='+authCode,callbackURL(p)+'&unexpected=1',callbackURL(p)+'#access_token=x']){
    const b=await harness({relay:a.relay,url});assert.equal(b.button('Confirm sign-in on requesting device'),undefined);
    assert.equal(b.requests.some(r=>r[0]==='devlingo_handoff_publish'),false);
  }
  const expired={...p,expires:Date.now()-1};a.sessionStore.setItem('devlingo-login-handoff-v1',JSON.stringify(expired));
  const c=await harness({sessionStore:a.sessionStore,relay:a.relay});assert.equal(pending(c),null);assert.equal(c.requests.some(r=>r[0]==='exchange'),false);
});
