const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
const plain=x=>JSON.parse(JSON.stringify(x));
const project='https://demo-project.supabase.co', origin='https://devlingo.test';
const email='learner@example.com', hash='a'.repeat(56);
const user={id:'learner-id',email};
const token={user,access_token:'test-access-token',refresh_token:'test-refresh-token'};
const link=(type='magiclink',target=origin+'/')=>project+'/auth/v1/verify?token='+hash+'&type='+type+'&redirect_to='+encodeURIComponent(target);
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),dump:()=>JSON.stringify([...m])}}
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
async function harness({session=null,failAt,verified=token,verifyError=null,sendError=null,rejectUser=false,sendWait=null}={}){
  const main=new Element('main'),panel=new Element('div'),head=new Element('head'),nav={},storage=memory(),requests=[],events={};
  let persisted=session,onAuth;
  const real={
    auth:{
      async getSession(){if(failAt==="session"){failAt=null;throw new TypeError("Load failed")}return {data:{session:persisted}}},
      async signInWithOtp(params){requests.push(['request',plain(params)]);if(sendWait)await sendWait;return {error:sendError}},
      async getUser(){requests.push(['getUser']);if(failAt==='user'){failAt=null;return {error:{status:503}}}return rejectUser?{error:{code:'bad_jwt'}}:{data:{user:persisted?.user}}},
      async setSession(params){requests.push(['install',plain(params)]);persisted=verified;onAuth?.('SIGNED_IN',persisted);return {data:{session:persisted}}},
      async signOut(){requests.push(['signOut']);persisted=null;onAuth?.('SIGNED_OUT',null);return {error:null}},
      onAuthStateChange(callback){onAuth=callback;}
    },
    from(){requests.push(['read']);return {select(){return this},eq(){return this},async maybeSingle(){return {data:null}}}},
    async rpc(){throw Error('Unexpected write')}
  };
  const supabase={createClient(url,key,options){
    assert.equal(url,project);if(!options.auth.storageKey){
      assert.equal(options.auth.persistSession,true);assert.equal(options.auth.autoRefreshToken,true);
      assert.equal(options.auth.storage,storage);return real;
    }
    assert.equal(options.auth.persistSession,false);assert.equal(options.auth.autoRefreshToken,false);assert.equal(options.auth.detectSessionInUrl,false);
    return {auth:{
      async verifyOtp(params){requests.push(['verify',plain(params)]);return {data:{session:verified},error:verifyError}},
      async signOut(){requests.push(['discardTemporarySession']);return {error:null}},
      async dispose(){requests.push(['disposeTemporaryClient'])},
    }};
  }};
  const document={documentElement:{dataset:{}},head,querySelector:q=>q==='main'?main:null,getElementById:id=>id==='cloudPanel'?panel:nav[id]??(nav[id]=new Element('button')),createElement:tag=>new Element(tag)};
  const context=vm.createContext({matchMedia:()=>({matches:false,addEventListener(){}}),document,localStorage:storage,window:{addEventListener:(k,v)=>events[k]=v,DEVLINGO_CONFIG:{url:project,key:'sb_publishable_test'},supabase},location:{origin,pathname:'/'},console,confirm:()=>false,alert(){},art(){},setTimeout,clearTimeout,setInterval(){},URL,Blob});
  for(const f of ['bank.js','learning.js','themes.js','storage.js','app.js','cloud-sync.js','cloud-ui.js'])vm.runInContext(source(f),context,{filename:f});
  await flush();await flush();
  const byId=id=>find(panel,n=>n.id===id),button=txt=>find(panel,n=>n.tag==='button'&&n.textContent===txt),form=()=>find(panel,n=>n.tag==='form');
  return {run:code=>vm.runInContext(code,context),logout:()=>vm.runInContext("DevLingoCloud.signOut()",context),byId,button,form,main,storage,requests,nav,events,persisted:()=>persisted,
    loggedIn:()=>vm.runInContext('accountAccess',context),message:()=>find(panel,n=>n.className==='auth-message')?.textContent,
    authEvent:(event,s)=>onAuth(event,s)};
}
async function enter(h,{send=true}={}){
  h.byId('signin-email').value=email;
  if(send)await h.form().submit();
  else await h.button('Already have a code or sign-in link?').click();
}
async function pasteMode(h){await h.button('Email contains a link instead? Paste it here').click();}
test('numeric one-time code signs in on this device and gates progress until getUser',async()=>{
  const h=await harness();
  assert.equal(h.loggedIn(),false);assert.equal(h.nav.home.hidden,true);
  await enter(h);
  assert.deepEqual(h.requests[0],['request',{email,options:{emailRedirectTo:origin+'/'}}]);
  const code=h.byId('signin-code');
  assert.equal(code.autocomplete,'one-time-code');assert.equal(code.inputMode,'numeric');
  code.value='123456';await h.form().submit();await flush();
  assert.deepEqual(h.requests.find(r=>r[0]==='verify'),['verify',{email,token:'123456',type:'email'}]);
  assert.deepEqual(h.requests.find(r=>r[0]==='install'),['install',{access_token:token.access_token,refresh_token:token.refresh_token}]);
  assert.ok(h.requests.findIndex(r=>r[0]==='getUser')<h.requests.findIndex(r=>r[0]==='read'));
  assert.equal(code.value,'');assert.equal(h.loggedIn(),true);assert.equal(h.nav.home.hidden,false);
  assert.match(h.main.innerHTML,/Today’s review/);assert.doesNotMatch(h.storage.dump(),/123456/);
});
test('copied magic-link and signup links exchange only their hash, with no new email or redirect',async()=>{
  for(const type of ['magiclink','signup','email']){
    const h=await harness();await enter(h,{send:false});await pasteMode(h);
    const input=h.byId('signin-link');input.value=link(type);h.events.focus?.();
    assert.equal(h.byId('signin-link').value,link(type));
    await h.form().submit();await flush();
    assert.equal(input.value,'');assert.equal(h.loggedIn(),true);
    assert.deepEqual(h.requests[0],['verify',{token_hash:hash,type:'email'}]);
    assert.equal(h.requests.filter(r=>r[0]==='request').length,0);assert.doesNotMatch(h.storage.dump(),new RegExp(hash));
  }
});
test('untrusted, malformed or cross-origin links never invoke verification',async()=>{
  const h=await harness();await enter(h,{send:false});await pasteMode(h);
  const bad=[
    link().replace(project,'https://attacker.example'),
    link().replace(project,'http://demo-project.supabase.co'),
    link().replace(project,'https://evil@demo-project.supabase.co'),
    link().replace(project,'https://demo-project.supabase.co.evil.example'),
    link().replace('/verify','/other'),
    link()+'&token='+hash,
    link()+'&other=1',
    link()+'#access_token=secret',
    link('recovery'),link('invite'),link('magiclink','https://attacker.example/'),
    link().replace(hash,'bad'),origin+'/#access_token='+hash,
  ];
  for(const value of bad){h.byId('signin-link').value=value;await h.form().submit();assert.match(h.message(),/original DevLingo sign-in link/);}
  assert.deepEqual(h.requests,[]);assert.equal(h.loggedIn(),false);
});
test('mismatched email never installs a persistent account session or reads private progress',async()=>{
  const h=await harness({verified:{...token,user:{id:'other',email:'other@example.com'}}});
  await enter(h,{send:false});await pasteMode(h);h.byId('signin-link').value=link();
  await h.form().submit();await flush();
  assert.deepEqual(h.requests.map(r=>r[0]),['verify','discardTemporarySession','disposeTemporaryClient']);
  assert.equal(h.persisted(),null);assert.equal(h.loggedIn(),false);assert.match(h.message(),/different email/);
});
test('expired verification and rate limit return actionable messages without unlocking practice',async()=>{
  const expired=await harness({verifyError:{code:'otp_expired'}});await enter(expired,{send:false});
  expired.byId('signin-code').value='123456';await expired.form().submit();
  assert.equal(expired.loggedIn(),false);assert.match(expired.message(),/expired/);
  assert.equal(expired.byId('signin-code').value,'');
  const limited=await harness({sendError:{status:429}});await enter(limited);
  assert.match(limited.message(),/Email sending limit/);assert.ok(limited.byId('signin-email'));
  assert.equal(limited.loggedIn(),false);
});
test('email can be changed, and verification failure does not expose existing private progress',async()=>{
  const h=await harness({rejectUser:true});await enter(h,{send:false});
  await h.button('Change email address').click();assert.equal(h.byId('signin-email').value,email);
  await enter(h);h.byId('signin-code').value='123456';await h.form().submit();await flush();
  assert.equal(h.loggedIn(),false);assert.equal(h.requests.filter(r=>r[0]==='read').length,0);
  assert.match(h.main.innerHTML,/Sign in to DevLingo/);
});
test('existing sessions still open on reload after server verification, and sign out restores sign-in screen',async()=>{
  const h=await harness({session:token});assert.equal(h.loggedIn(),true);assert.match(h.main.innerHTML,/Today’s review/);
  assert.equal(h.requests[0][0],'getUser');assert.ok(!h.button('Sign out'));assert.ok(!h.button('Sync now'));await h.logout();await flush();
  assert.equal(h.loggedIn(),false);assert.match(h.main.innerHTML,/Sign in to DevLingo/);
});

test('Send mail displays a rotating busy indicator and prevents duplicate clicks until response',async()=>{
  let finish;
  const sendWait=new Promise(resolve=>{finish=resolve;});
  const h=await harness({sendWait,sendError:{status:429}});
  const original=h.button('Send authentication email'),form=h.form();
  h.byId('signin-email').value=email;
  const request=form.submit();
  await flush();
  assert.equal(form['aria-busy'],'true');
  assert.equal(original['data-loading'],'true');
  assert.equal(original.disabled,true);
  assert.match(h.message(),/Sending authentication email/);
  await form.submit();
  assert.equal(h.requests.filter(r=>r[0]==='request').length,1);
  finish();await request;
  assert.equal(form['aria-busy'],'false');
  assert.equal(original['data-loading'],'false');
  assert.equal(original.disabled,false);
  assert.match(h.message(),/Email sending limit/);
  assert.match(source('index.html'),/@keyframes devlingo-spin/);
});

for(const failAt of ['session','user'])test('reconnect after temporary '+failAt+' failure without another email',async()=>{
 const h=await harness({session:token,failAt});
 assert.equal(h.loggedIn(),false);assert.equal(h.form(),undefined);
 assert.match(h.main.innerHTML,/Restoring your session/);
 assert.equal(h.requests.some(r=>r[0]==='read'),false);
 await h.events.online();await flush();
 assert.equal(h.loggedIn(),true);assert.equal(h.persisted(),token);
 assert.equal(h.requests.some(r=>r[0]==='request'),false);
 await h.logout();await h.events.pageshow();assert.equal(h.loggedIn(),false);
});
test('Air Force Blue is saved with the profile and restored over local defaults',async()=>{
 const h=await harness({session:token});
 h.run("choose('look','Airfield');choose('mode','Dark')");
 const p=JSON.parse(h.storage.getItem('devlingo-account-v1:'+user.id)).progress;
 assert.equal(p.look,'Airfield');assert.equal(p.mode,'Dark');
 h.storage.setItem('dl-look','Studio');
 assert.equal(h.run('restoreAppearance();document.documentElement.dataset.skin'),'Airfield');
 assert.equal(h.run('document.documentElement.dataset.mode'),'Dark');
});
