// Runs after app.js. The local app remains usable when cloud sync is unconfigured.
const DevLingoCloud = (() => {
  const panel = document.getElementById('cloudPanel');
  const config = window.DEVLINGO_CONFIG;
  if (!panel) return null;
  if (!config) { if (authRequired) panel.textContent='Sign-in is unavailable. Please contact the app administrator.'; return null; }
  const S = DevLingoStorage;
  let client, account, profile, busy=false, queued=false, status='Connecting…', generation=0;
  let changeQueue=Promise.resolve();
  const normalize = value => S.normalize(value,bank);
  const guestStorage = localStorage;
  function button(label, action) {
    const b=document.createElement('button');b.className='link';b.textContent=label;b.addEventListener('click',action);return b;
  }
  function paint() {
    panel.replaceChildren();
    panel.className='cloud-panel'+(accountAccess?'':' signin-panel');
    const summary=document.createElement('span');summary.setAttribute('role','status');summary.textContent=status;
    panel.append(summary);
    if (account && profile?.remote) {
      panel.append(button('Use cloud',()=>{if(confirm('Keep the cloud progress? This device’s current copy will be backed up locally.')){try{profile.useCloud();displayProfile();status='Synced';paint()}catch{status='Unable to save local copy';paint()}}}));
      panel.append(button('Keep this device',()=>{if(confirm('Replace cloud progress with this device’s copy? The previous cloud state will be backed up locally.')){try{profile.keepDevice();schedule()}catch{status='Unable to save local copy';paint()}}}));
    }
    if (account) {
      if (!busy && !profile?.remote) panel.append(button('Sync now',schedule));
      panel.append(button('Sign out',async()=>{if (profile?.record.dirty&&!confirm('Unsynced progress will remain on this device. Sign out?'))return;const {error}=await client.auth.signOut({scope:'local'});if(error){status='Could not sign out';paint()}else await setAccount(null)}));
    } else if (client) {
      const form=document.createElement('form');form.className='cloud-form';
      const input=document.createElement('input');input.type='email';input.required=true;input.placeholder='Email address';input.autocomplete='email';input.setAttribute('aria-label','Email address');
      const send=document.createElement('button');send.type='submit';send.className='link';send.textContent='Send sign-in link';
      form.append(input,send);
      form.addEventListener('submit',async e=>{e.preventDefault();send.disabled=true;try{
        const {error}=await client.auth.signInWithOtp({email:input.value.trim(),options:{emailRedirectTo:location.origin+location.pathname}});
        if(error)throw error;status='Check your email for the sign-in link.';
      }catch{status='Could not send sign-in link. Please try again.'}paint()});
      panel.append(form);
    }
  }
  function displayProfile() {
    // Never share an object with the live session: editing it must be journaled.
    db=normalize(profile.record.progress);session=undefined;loadError='';render();
  }
  function accountStorage(p) {
    return {getItem:key=>key===S.KEY?JSON.stringify(p.record.progress):localStorage.getItem(p.key+':'+key),
      setItem:(key,value)=>{if(key===S.KEY){p.save(S.parse(value,bank));schedule()}else localStorage.setItem(p.key+':'+key,value)}};
  }
  function api(user) {
    return {read:async()=>{const {data,error}=await client.from('devlingo_progress').select('revision,progress').eq('user_id',user).maybeSingle();if(error)throw error;return data||{revision:0,progress:S.fresh()}},
      write:async(revision,progress)=>{const {data,error}=await client.rpc('save_devlingo_progress',{p_user:user,p_revision:revision,p_progress:progress});if(error)throw error;return data}};
  }
  async function schedule() {
    if (!account || !profile || profile.remote) return;
    if (busy) {queued=true;return;}
    busy=true;const gen=generation,p=profile,user=account.id;status='Syncing…';paint();
    try {
      do {
        queued=false;
        const result=await p.synchronize(api(user));
        if(gen!==generation)return;
        if(result==='downloaded')displayProfile();
        status=result==='conflict'?'Different progress on another device. Choose which copy to keep.':result==='pending'?'Syncing…':'Synced to account';
        if(result==='conflict')break;
        if(result==='pending')queued=true;
      }while(queued);
    }catch{if(gen===generation)status='Offline or sync unavailable. Progress is saved on this device.'}
    finally {busy=false;if(gen===generation)paint();else if(queued&&account)schedule()}
  }
  async function setAccount(next) {
    if(next?.id&&next.id===account?.id)return;
    generation++;account=null;profile=null;queued=false;session=undefined;
    progressStorage=guestStorage;setAccountAccess(false);
    if(!next) {
      if(!authRequired){try{db=S.load(guestStorage,bank);loadError=''}catch(e){db=undefined;loadError=e.message}}
      status=authRequired?'Sign in with your email.':'Progress saved on this browser';render();paint();return;
    }
    // Validate the current session with Supabase before displaying private progress.
    if(authRequired){
      status='Verifying your sign-in…';paint();
      try{const {data,error}=await client.auth.getUser();if(error||!data.user||data.user.id!==next.id)throw Error('Session verification failed');next=data.user;}
      catch{status='Could not verify your sign-in. Please try again while online.';paint();return;}
    }
    account=next;
    try {
      profile=new DevLingoSync.Profile(localStorage,next.id,normalize,S.fresh);
      const first=!profile.existed;
      progressStorage=accountStorage(profile);
      setAccountAccess(true);displayProfile();await schedule();
      // Only import a guest backup if the user chooses, and the cloud has no data.
      if(first && status==='Synced to account' && profile.record.revision===0){
        let guest;try{guest=S.load(guestStorage,bank)}catch{return;}
        if((Object.keys(guest.days).length||Object.keys(guest.cards).length||guest.run)&&confirm('Import the existing progress from this browser into your account?')){
          profile.save(guest);displayProfile();await schedule();
        }
      }
    }catch{loadError='Account progress could not be loaded. Sign out and try signing in again.';status='Account cache needs attention';if(!accountAccess)renderSignIn();else renderRecovery();paint();}
  }
  async function init(){
    paint();
    try{
      await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='supabase.js';s.onload=resolve;s.onerror=reject;document.head.append(s)});
      client=window.supabase.createClient(config.url,config.key);
      const {data,error}=await client.auth.getSession();if(error)throw error;
      await setAccount(data.session?.user||null);
      client.auth.onAuthStateChange((event,s)=>{if(event==='TOKEN_REFRESHED')return;setTimeout(()=>{changeQueue=changeQueue.then(()=>setAccount(s?.user||null)).catch(()=>{})},0)});
      window.addEventListener('online',schedule);
      window.addEventListener('focus',schedule);
      setInterval(schedule,60000);
    }catch{status=authRequired?'Sign-in temporarily unavailable. Please reload and try again.':'Cloud sync unavailable. Local progress is still saved.';paint()}
  }
  init();
  return {schedule,downloadConflictBackup:()=>{if(!profile)return;const copy=localStorage.getItem(profile.key+'-conflict-backup')||localStorage.getItem(profile.key+'-cloud-backup');if(copy)downloadData(copy,'devlingo-conflict-recovery.json');else alert('No conflict recovery copy is saved on this device.')}};
})();
