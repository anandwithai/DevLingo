// PKCE email clicks authorize code exchange on the requesting device only.
const DevLingoHandoff=(()=>{
  const KEY='devlingo-login-handoff-v1', TTL=10*60*1000;
  const hex=/^[a-f0-9]{64}$/, uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
  const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  const valid=p=>p&&hex.test(p.id)&&hex.test(p.secret)&&typeof p.email==='string'&&Number.isFinite(p.expires)&&p.expires>Date.now()&&p.expires<=Date.now()+TTL;
  const storage=()=>window.navigator?.standalone||window.matchMedia?.('(display-mode: standalone)').matches?localStorage:sessionStorage;
  function load(){try{const s=storage(),p=JSON.parse(s.getItem(KEY));if(valid(p))return p;s.removeItem(KEY);}catch{}return null;}
  function save(p){storage().setItem(KEY,JSON.stringify(p));}
  function forget(){try{storage().removeItem(KEY);}catch{}}
  function fresh(email){const p={id:random(),secret:random(),email,expires:Date.now()+TTL};save(p);return p;}
  function callback(url){
    const u=new URL(url);
    if(!u.searchParams.has('handoff'))return null;
    const id=u.searchParams.get('handoff'),code=u.searchParams.get('code');
    if(!hex.test(id||'')||!uuid.test(code||'')||u.hash||[...u.searchParams.keys()].some(k=>!['handoff','code','sb_flow_id'].includes(k)||u.searchParams.getAll(k).length!==1))return {invalid:true};
    return {id,code};
  }
  const redirect=(origin,path,id)=>origin+path+'?handoff='+id;
  function pkce(config,p){
    const key='devlingo-pkce-'+p.id, memory=new Map();
    const adapter={
      getItem:k=>k.startsWith(key+'-code-verifier')?load()?.id===p.id?load()?.verifier?.[k]??null:null:memory.get(k)??null,
      setItem:(k,v)=>{if(k.startsWith(key+'-code-verifier')){const current=load();if(current?.id===p.id){current.verifier={...(current.verifier||{}),[k]:v};save(current);}}else memory.set(k,v);},
      removeItem:k=>{if(k.startsWith(key+'-code-verifier')){const current=load();if(current?.id===p.id){delete (current.verifier||{})[k];save(current);}}else memory.delete(k);}
    };
    return window.supabase.createClient(config.url,config.key,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,storageKey:key,storage:adapter}});
  }
  function relay(config){return window.supabase.createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'devlingo-relay'}});}
  async function rpc(config,name,args){const c=relay(config);try{const{data,error}=await c.rpc('devlingo_handoff_'+name,args);if(error)throw error;return data;}finally{await c.auth.dispose();}}
  const codeMatch=id=>id.slice(0,6).toUpperCase();
  return {load,save,forget,fresh,callback,redirect,pkce,rpc,codeMatch,hex,uuid};
})();
