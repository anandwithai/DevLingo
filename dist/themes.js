const skins=['Studio','Grove','Orbit','Mono','Airfield','Origami'],modes=['Device','Light','Dark']
function applyLook(){
 const root=document.documentElement
 root.dataset.skin=localStorage.getItem('dl-look')||skins[0]
 const m=localStorage.getItem('dl-mode')||'Device'
 root.dataset.mode=m==='Device'?(matchMedia('(prefers-color-scheme: dark)').matches?'Dark':'Light'):m
}
applyLook()
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyLook)
function restoreAppearance(){
 for(const key of ['look','mode']){
   if(db[key])localStorage.setItem('dl-'+key,db[key])
 }
 applyLook()
}
// Migrate pre-sync preferences only after checking for existing cloud choices.
function migrateAppearance(){
 let changed=false
 for(const [key,values] of [['look',skins],['mode',modes]]){
   const value=localStorage.getItem('dl-'+key)
   if(!db[key]&&values.includes(value)){db[key]=value;changed=true}
 }
 if(changed)save()
}
function choose(key,value){
 if(!accountAccess)return
 db[key]=value
 if(!save())return
 localStorage.setItem('dl-'+key,value);applyLook();preferences()
}
function preferences(){
 if(!accountAccess)return renderSignIn()
 view='preferences'
 const picker=(key,items)=>items.map(item=>`<button class="choice" aria-pressed="${(localStorage.getItem('dl-'+key)||items[0])===item}" onclick="choose('${key}','${item}')">${key==='look'?'<i class="'+item+'"></i>':''}${item==='Airfield'?'Air Force Blue':item}</button>`).join('')
 main.innerHTML=`<section class=quiz><div class=box><h2>Settings</h2><h3>Theme</h3><div class="choices palettes">${picker('look',skins)}</div><h3>Appearance</h3><div class=choices>${picker('mode',modes)}</div><button class=secondary onclick="settings()">Topic subscriptions</button><button class=secondary onclick="backupSettings()">Backup & restore</button>${authRequired?'<button class=secondary onclick="accountPanel()">Account</button>':''}<button class=primary onclick="render()">Dashboard</button></div></section>`
}
function accountPanel(){
 if(!accountAccess)return renderSignIn()
 view='account'
 main.innerHTML='<section class=quiz><div class=box><h2>Account</h2><p>Your study history is saved automatically.</p><button class=secondary onclick="DevLingoCloud.signOut()">Sign out</button><button class=primary onclick="preferences()">Settings</button></div></section>'
}
