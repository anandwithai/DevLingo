// Runs after app.js. The local app remains usable when cloud sync is unconfigured.
const DevLingoCloud = (() => {
  const panel = document.getElementById('cloudPanel');
  const config = window.DEVLINGO_CONFIG;
  if (!panel) return null;
  if (!config) { if (authRequired) panel.textContent='Sign-in is unavailable. Please contact the app administrator.'; return null; }
  const S = DevLingoStorage;
  let client, account, profile, busy=false, queued=false, status='Connecting…', generation=0;
  let changeQueue=Promise.resolve(), authMode='email', authMessage='', authEmail='', authBusy=false, authKey='', verifyingAccount=false;
  const H=typeof DevLingoHandoff==='undefined'?null:DevLingoHandoff;
  let pending=null,polling=false,checking=false,reconnecting=true,retryTimer,retryDelay=2500;
  function connectionProblem(error){
    return limited(error)||error?.status>=500||error?.status===0||error?.status===408||
      error?.name==='AuthRetryableFetchError'||error?.name==='TypeError'||/network|failed to fetch|load failed|timeout/i.test(error?.message||'');
  }
  function retryLater(){
    reconnecting=!account;
    status='Reconnecting… We’ll retry automatically.';
    clearTimeout(retryTimer);
    retryTimer=setTimeout(restoreSession,retryDelay);
    retryDelay=Math.min(60000,retryDelay*2);
    paint();
  }
  async function restoreSession(initial=false){
    if(checking||verifyingAccount||authBusy||(document.hidden&&initial!==true)||!client)return;
    checking=true;
    const gen=generation;
    try{
      const {data,error}=await client.auth.getSession();
      if(gen!==generation||authBusy)return;
      if(error)throw error;
      clearTimeout(retryTimer);
      const next=data.session?.user||null;
      if(!next&&!account&&!reconnecting)return;
      if(account&&next?.id===account.id)await schedule();
      else await queueAccount(next);
      if(!reconnecting)retryDelay=2500;
    }catch(error){
      if(gen!==generation)return;
      if(connectionProblem(error)||!error?.status)retryLater();
      else await queueAccount(null);
    }finally{checking=false}
  }
  const normalize = value => S.normalize(value,bank);
  const guestStorage = localStorage;
  // Sync status updates must not replace an authentication field while someone is typing.
  const summary=document.createElement('span');summary.setAttribute('role','status');
  const actions=document.createElement('div');actions.className='cloud-actions';
  const authBox=document.createElement('div');authBox.className='cloud-auth';
  panel.replaceChildren(summary,actions,authBox);
  function button(label, action, className='link') {
    const b=document.createElement('button');b.type='button';b.className=className;b.textContent=label;b.addEventListener('click',action);return b;
  }
  const statusMessage=document.createElement('p');statusMessage.className='auth-message';statusMessage.setAttribute('role','status');
  function setAuthMessage(text) {authMessage=text;statusMessage.textContent=text;statusMessage.hidden=!text;}
  function setMode(mode, email=authEmail) {
    if(authBusy)return;
    if(mode==='email'&&pending)cancelPending();
    authMode=mode;authEmail=email;setAuthMessage('');paint();
  }
  function field(form, {id,label,name,type,autocomplete,value='',required=true}) {
    const wrapper=document.createElement('label');wrapper.htmlFor=id;wrapper.textContent=label;
    const input=document.createElement('input');
    Object.assign(input,{id,name,type,autocomplete,required,value});
    if(type==='email'){input.autocapitalize='none';input.spellcheck=false;input.inputMode='email';}
    wrapper.append(input);form.append(wrapper);return input;
  }
  function formWithSubmit(label) {
    const form=document.createElement('form');form.className='cloud-form';form.method='post';
    const submit=document.createElement('button');submit.type='submit';submit.className='auth-submit';submit.textContent=label;
    return {form,submit};
  }
  function setAuthBusy(form,busy,trigger=null) {
    authBusy=busy;
    form.setAttribute('aria-busy',String(busy));
    const controls=Array.from(form.querySelectorAll('button,input'));
    const loadingButton=trigger||controls.find(control=>control.type==='submit');
    for(const control of controls){
      control.disabled=busy;
      if(control.type==='button'||control.type==='submit')control.setAttribute('data-loading',String(busy&&control===loadingButton));
    }
  }
  function limited(error) {
    return error?.status===429 || /rate_limit/.test(error?.code||'');
  }
  function accountChanged() {
    // Discard secrets and status when changing identity, retaining nothing in local storage.
    authMode='email';authEmail='';authBusy=false;setAuthMessage('');authKey='';
  }
  function parseSignInLink(raw) {
    // The implicit-flow confirmation URL contains the one-time token hash in
    // its token query parameter. Never fetch, navigate to, or retain this URL.
    const url=new URL(raw.trim());
    if(url.protocol!=='https:'||url.origin!==new URL(config.url).origin||
       url.pathname!=='/auth/v1/verify'||url.username||url.password||url.hash)throw Error('Invalid sign-in link');
    for(const name of url.searchParams.keys()){
      if(!['token','type','redirect_to'].includes(name)||url.searchParams.getAll(name).length!==1)throw Error('Invalid sign-in link');
    }
    const redirect=url.searchParams.get('redirect_to');
    if(redirect!==null){
      const target=new URL(redirect);
      if(target.origin!==location.origin||target.pathname!==location.pathname||target.username||target.password||target.hash||[...target.searchParams.keys()].some(k=>!['handoff','sb_flow_id'].includes(k))|| (target.searchParams.has('handoff')&&!H?.hex.test(target.searchParams.get('handoff'))))throw Error('Invalid sign-in link');
    }
    const tokenHash=url.searchParams.get('token'), type=url.searchParams.get('type');
    if(!['magiclink','signup','email'].includes(type)||!/^(?:pkce_)?[a-f0-9]{56}$/.test(tokenHash||''))throw Error('Invalid sign-in link');
    // Supabase maps type=email to the matching confirmation or recovery token.
    // No redirect_to from the pasted URL is used.
    return {token_hash:tokenHash,type:'email'};
  }
  async function verifyInApp(credentials,expectedEmail) {
    // Verify in memory first. In particular, a pasted link for another account
    // must never install its session in this device's persistent auth storage.
    const verifier=window.supabase.createClient(config.url,config.key,{auth:{
      persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,
      storageKey:'devlingo-one-time-verification'
    }});
    try{
      const {data,error}=await verifier.auth.verifyOtp(credentials);
      if(error)throw error;
      await installVerified(data?.session,expectedEmail,verifier);
    }finally{try{await verifier.auth.dispose()}catch{}}
  }
  async function installVerified(verified,expectedEmail,verifier){
      if(!verified?.user || verified.user.email?.toLowerCase()!==expectedEmail.toLowerCase()){
        if(verified)try{await verifier.auth.signOut({scope:'local'})}catch{}
        throw {code:'email_mismatch'};
      }
      const {data:installed,error:installError}=await client.auth.setSession({
        access_token:verified.access_token,refresh_token:verified.refresh_token
      });
      if(installError)throw installError;
      if(installed?.session?.user?.id!==verified.user.id){
        await client.auth.signOut({scope:'local'});
        throw Error('Session verification failed');
      }
      // Same verified account transition as auth events; no redirect or reload.
      await queueAccount(installed.session.user);
      await cancelPending();
  }
  async function cancelPending(){
    const p=pending;pending=null;H?.forget();
    if(p&&H)try{await H.rpc(config,'cancel',{p_id:p.id,p_secret:p.secret})}catch{}
  }
  async function pollHandoff(){
    if(!pending||polling||authBusy||account||document.hidden)return;
    if(pending.expires<=Date.now()){await cancelPending();authKey='';paint();setAuthMessage('Sign-in request expired. Request a fresh email.');return;}
    const p=pending;polling=true;
    let verifier,exchanging=false;
    try{
      const code=await H.rpc(config,'take',{p_id:p.id,p_secret:p.secret});
      if(!code||pending!==p||authBusy||!H.uuid.test(code))return;
      exchanging=true;authBusy=true;setAuthMessage('Finishing sign-in on this device…');
      verifier=H.pkce(config,p);
      const {data,error}=await verifier.auth.exchangeCodeForSession(code);
      if(error)throw error;
      await installVerified(data?.session,p.email,verifier);
    }catch(error){
      if(exchanging){await cancelPending();setAuthMessage('Could not finish sign-in. Request a fresh email or use the code option.');}
    }finally{
      if(verifier)try{await verifier.auth.dispose()}catch{}
      polling=false;if(exchanging)authBusy=false;
    }
  }
  function showCallback(cb){
    panel.replaceChildren();const message=document.createElement('p');message.setAttribute('role','status');
    main.innerHTML='<section class="hero signin-hero"><h1>Confirm DevLingo sign-in</h1><p>Only confirm if you personally requested this sign-in on your own device. If not, close this page.</p></section>';
    panel.append(message);
    if(cb.invalid){message.textContent='This sign-in link is invalid or expired. Return to the app and request another email.';return;}
    message.textContent='Match this confirmation code to your original DevLingo app: '+H.codeMatch(cb.id);
    const approve=button('Confirm sign-in on requesting device',async()=>{
      if(approve.disabled)return;approve.disabled=true;
      try{if(!await H.rpc(config,'publish',{p_id:cb.id,p_code:cb.code}))throw Error();cb.code='';message.textContent='Confirmed. Return to the original DevLingo app (or tab) to finish signing in.';approve.hidden=true;}
      catch{message.textContent='Confirmation unavailable or expired. Return to the original app and request a new email.';approve.hidden=true;}
    });panel.append(approve);
  }
  async function requestEmail(email,form,trigger=null) {
    if(authBusy)return;
    authEmail=email;setAuthBusy(form,true,trigger);setAuthMessage('Sending authentication email…');
    try{
      let sender=client,redirect=location.origin+location.pathname,verifier;
      if(H){
        await cancelPending();
        try{
          pending=H.fresh(authEmail);
          if(!await H.rpc(config,'create',{p_id:pending.id,p_secret:pending.secret}))throw Error('Relay unavailable');
          sender=verifier=H.pkce(config,pending);
          redirect=H.redirect(location.origin,location.pathname,pending.id);
        }catch{await cancelPending();}
      }
      let error;
      try{({error}=await sender.auth.signInWithOtp({email:authEmail,options:{emailRedirectTo:redirect}}));}
      finally{if(verifier)try{await verifier.auth.dispose()}catch{}}
      if(error)await cancelPending();

      if(error)throw error;
      if(authMode!=='paste-link')authMode='verify';setAuthMessage(pending?'Open the email link and confirm code '+H.codeMatch(pending.id)+', then return here.':'Check your email. Enter the one-time code below, or copy the sign-in link without opening it.');
      paint();
    }catch(error){
      setAuthMessage(limited(error)?'Email sending limit reached. Wait before requesting another message.':'Could not send the authentication email. Check your connection and try again.');
    }finally{
      setAuthBusy(form,false);
    }
  }
  function paintAuth() {
    const key=account?'account:'+account.id:(!client||verifyingAccount||reconnecting?'waiting':'guest:'+authMode);
    if(key===authKey)return;
    authKey=key;authBox.replaceChildren();authBox.hidden=!client||verifyingAccount||reconnecting;
    if(!client||verifyingAccount||reconnecting)return;
    if(account){authBox.hidden=true;return;}
    if(authMode==='verify'||authMode==='paste-link'){
      const pasteLink=authMode==='paste-link';
      const {form,submit}=formWithSubmit('Verify and sign in');
      const email=field(form,{id:'verify-email',label:'Email address',name:'username',type:'email',autocomplete:'username',value:authEmail});email.readOnly=true;
      const secret=field(form,pasteLink?
        {id:'signin-link',label:'Paste the sign-in link',name:'signin-link',type:'text',autocomplete:'off'}:
        {id:'signin-code',label:'One-time code (6 digits)',name:'one-time-code',type:'text',autocomplete:'one-time-code'});
      secret.spellcheck=false;secret.autocapitalize='none';
      if(pasteLink){secret.inputMode='url';secret.maxLength=4096;}
      else{secret.inputMode='numeric';secret.pattern='[0-9]{6}';secret.maxLength=6;}
      const toggle=button(pasteLink?'Enter a one-time code instead':'Email contains a link instead? Paste it here',()=>setMode(pasteLink?'verify':'paste-link'));
      const resend=button('Resend authentication email',()=>requestEmail(authEmail,form,resend));
      form.append(submit,toggle,resend,button('Change email address',()=>setMode('email')));
      if(pending)form.append(button('Cancel waiting for email link',()=>{if(authBusy)return;cancelPending();authKey='';paint();setAuthMessage('Link sign-in cancelled. You can request a fresh email.');}));
      const guide=document.createElement('p');
      guide.textContent=pasteLink?'Press and hold the sign-in link in your email, choose Copy Link, then paste it here. Do not open the link first. You’ll stay in this app.':pending?'Open the sign-in link from your email. If another browser opens, confirm the matching code and return here. A six-digit code, if present, also works.':'Enter the six-digit code from the email to sign in here, without leaving DevLingo. If the email contains a link rather than a code, use the paste-link option below.';
      form.addEventListener('submit',async e=>{
        e.preventDefault();if(authBusy)return;
        const expected=authEmail;
        let credentials;
        if(pasteLink){
          try{credentials=parseSignInLink(secret.value);}
          catch{secret.value='';setAuthMessage('Paste the original DevLingo sign-in link from your email. Do not paste a link from another service.');return;}
        }else{
          const token=secret.value.trim();
          if(!/^[0-9]{6}$/.test(token)){setAuthMessage('Enter a six-digit code.');return;}
          credentials={email:expected,token,type:'email'};
        }
        setAuthBusy(form,true);secret.value='';setAuthMessage('Verifying your sign-in…');
        try{
          await verifyInApp(credentials,expected);
        }catch(error){
          if(!account)setAuthMessage(error?.code==='email_mismatch'?'That link belongs to a different email, or the session could not be verified. Use a fresh email for the address above.':
            limited(error)?'Too many attempts. Wait a little before trying again.':
            error?.code==='otp_expired'?'This code or link is invalid, expired or already used. Request a new email.':'Could not verify the code or link. Check the message and try again.');
        }finally{if(!account)setAuthBusy(form,false);}
      });
      authBox.append(guide,form,statusMessage);setAuthMessage(authMessage);return;
    }
    const {form,submit}=formWithSubmit('Send authentication email');
    const email=field(form,{id:'signin-email',label:'Email address',name:'username',type:'email',autocomplete:'username',value:authEmail});
    form.append(submit,button('Already have a code or sign-in link?',()=>{
      if(!email.reportValidity())return;setMode('verify',email.value.trim());
    }));
    const guide=document.createElement('p');
    guide.textContent='Get a one-time authentication email and verify it here. There’s no need to leave the home-screen app.';
    form.addEventListener('submit',async e=>{
      e.preventDefault();if(authBusy)return;
      await requestEmail(email.value.trim(),form,submit);
    });
    authBox.append(guide,form,statusMessage);setAuthMessage(authMessage);
  }
  function paint() {
    if(authRequired&&!accountAccess&&(reconnecting||verifyingAccount)){
      main.innerHTML='<section class="hero signin-hero"><h1>DevLingo</h1><p role="status">Restoring your session…</p></section>';
    }
    panel.className='cloud-panel'+(accountAccess?'':' signin-panel');
    summary.textContent=status;actions.replaceChildren();
    summary.hidden=!!account && (status==='Syncing…'||status==='Synced to account');
    panel.hidden=summary.hidden && accountAccess;
    actions.hidden=!actions.childElementCount;
    paintAuth();
  }
  function displayProfile() {
    // Never share an object with the live session: editing it must be journaled.
    db=normalize(profile.record.progress);
    if(typeof restoreAppearance==='function')restoreAppearance();
    session=undefined;loadError='';render();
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
    if (!account || !profile) return;
    if (busy) {queued=true;return;}
    busy=true;const gen=generation,p=profile,user=account.id;status='Syncing…';paint();
    try {
      do {
        queued=false;
        if(p.remote){p.reconcile(date(),S.roundScore);displayProfile()}
        const result=await p.synchronize(api(user));
        if(gen!==generation)return;
        if(result==='downloaded')displayProfile();
        if(result==='conflict'){
          p.reconcile(date(),S.roundScore);displayProfile();
          status='Saving changes…';
          setTimeout(()=>{if(gen===generation)schedule()},500);
          break;
        }
        status=result==='pending'?'Syncing…':'Synced to account';
        if(result==='pending')queued=true;
      }while(queued);
    }catch{if(gen===generation)status='Offline or sync unavailable. Progress is saved on this device.'}
    finally {busy=false;if(gen===generation)paint();else if(queued&&account)schedule()}
  }
  async function setAccount(next) {
    if(next?.id&&next.id===account?.id)return;
    generation++;account=null;profile=null;queued=false;session=undefined;
    reconnecting=false;clearTimeout(retryTimer);verifyingAccount=Boolean(next);accountChanged();
    progressStorage=guestStorage;setAccountAccess(false);
    if(!next) {
      if(!authRequired){try{db=S.load(guestStorage,bank);loadError=''}catch(e){db=undefined;loadError=e.message}}
      status=authRequired?'Sign in with your email.':'Progress saved on this browser';render();paint();return;
    }
    // Validate the current session with Supabase before displaying private progress.
    if(authRequired){
      status='Verifying your sign-in…';paint();
      try{const {data,error}=await client.auth.getUser();if(error)throw error;if(!data.user||data.user.id!==next.id)throw Error('Session verification failed');next=data.user;}
      catch(error){verifyingAccount=false;if(connectionProblem(error)){retryLater();return;}renderSignIn();status='Could not verify your sign-in. Please try again while online.';paint();return;}
    }
    verifyingAccount=false;account=next;
    try {
      profile=new DevLingoSync.Profile(localStorage,next.id,normalize,S.fresh);
      const first=!profile.existed;
      const owner=localStorage.getItem('dl-appearance-owner');
      if(owner&&owner!==next.id){
        localStorage.removeItem('dl-look');
        localStorage.removeItem('dl-mode');
      }
      localStorage.setItem('dl-appearance-owner',next.id);
      progressStorage=accountStorage(profile);
      setAccountAccess(true);displayProfile();await schedule();
      // Only import a guest backup if the user chooses, and the cloud has no data.
      if(first && status==='Synced to account' && profile.record.revision===0){
        let guest;try{guest=S.load(guestStorage,bank)}catch{return;}
        if((Object.keys(guest.days).length||Object.keys(guest.cards).length||guest.run)&&confirm('Import the existing progress from this browser into your account?')){
          profile.save(guest);displayProfile();await schedule();
        }
      }
      if(status==='Synced to account'&&typeof migrateAppearance==='function')migrateAppearance();
    }catch{loadError='Account progress could not be loaded. Sign out and try signing in again.';status='Account cache needs attention';if(!accountAccess)renderSignIn();else renderRecovery();paint();}
  }
  function queueAccount(next){
    changeQueue=changeQueue.then(()=>setAccount(next)).catch(()=>{});return changeQueue;
  }
  async function init(){
    paint();
    try{
      await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='supabase.js';s.onload=resolve;s.onerror=reject;document.head.append(s)});
      const cb=H&&H.callback(location.href);
      if(cb){
        history.replaceState(null,'',location.origin+location.pathname);
        const p=H.load();
        if(cb.invalid||p?.id!==cb.id){showCallback(cb);return;}
        try{if(!await H.rpc(config,'publish',{p_id:cb.id,p_code:cb.code}))throw Error();}
        catch{showCallback({invalid:true});return;}
      }
      client=window.supabase.createClient(config.url,config.key,{auth:{
        persistSession:true,autoRefreshToken:true,storage:localStorage
      }});
      client.auth.onAuthStateChange((event,s)=>{
        if(event==='INITIAL_SESSION'||authBusy)return;
        if(event==='SIGNED_OUT'){setTimeout(()=>queueAccount(null),0);return;}
        if(verifyingAccount||checking)return;
        // Read the current session outside the SDK lock, never a stale event snapshot.
        if(s?.user&&s.user.id!==account?.id)setTimeout(restoreSession,0);
      });
      for(const event of ['online','focus','pageshow'])window.addEventListener(event,restoreSession);
      document.addEventListener?.('visibilitychange',restoreSession);
      setInterval(restoreSession,60000);
      await restoreSession(true);
      if(H){
        pending=account?null:H.load();if(account)H.forget();
        if(pending){authEmail=pending.email;authMode='verify';setAuthMessage('Open the email link and confirm code '+H.codeMatch(pending.id)+', then return here.');paint();}
        setInterval(pollHandoff,4000);
        window.addEventListener('focus',pollHandoff);
        document.addEventListener('visibilitychange',pollHandoff);
        await pollHandoff();
      }
    }catch{reconnecting=false;if(authRequired)renderSignIn();status=authRequired?'Sign-in temporarily unavailable. Please reload and try again.':'Cloud sync unavailable. Local progress is still saved.';paint()}
  }
  init();
  async function signOut(){if(!account)return;if(authBusy)return;if (profile?.record.dirty&&!confirm('Unsynced progress will remain on this device. Sign out?'))return;const {error}=await client.auth.signOut({scope:'local'});if(error){status='Could not sign out';paint()}else await queueAccount(null)}
  return {signOut,schedule,downloadConflictBackup:()=>{if(!profile)return;const copy=localStorage.getItem(profile.key+'-conflict-backup')||localStorage.getItem(profile.key+'-cloud-backup');if(copy)downloadData(copy,'devlingo-conflict-recovery.json');else alert('No conflict recovery copy is saved on this device.')}};
})();
