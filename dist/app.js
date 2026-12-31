const main=document.querySelector('main'),home=document.getElementById('home'),historyBtn=document.getElementById('historyBtn'),key=DevLingoStorage.KEY,date=(offset=0)=>{let d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')},fmt=(day,opt)=>new Date(day+'T12:00').toLocaleDateString('en-US',opt)
const authRequired=Boolean(window.DEVLINGO_CONFIG||window.DEVLINGO_REQUIRE_AUTH);
let accountAccess=!authRequired,db,session,view='today',today=date(),loadError='',progressStorage=localStorage;
if(!authRequired){try{db=DevLingoStorage.load(localStorage,bank)}catch(e){loadError=e.message}}
function setAccountAccess(allowed){
  accountAccess=!authRequired||allowed;
  for(const id of ['home','historyBtn','backupBtn'])document.getElementById(id).hidden=!accountAccess;
  if(!accountAccess){session=undefined;db=undefined;loadError='';renderSignIn();}
}
function renderSignIn(){view='signin';main.innerHTML='<section class="hero signin-hero"><div class=tag>Daily programming recall</div><h1>Sign in to DevLingo</h1><p>Use your email to sign in before starting a review. Your streak, history and practice progress will follow your account across devices.</p><p><small>Open the sign-in link we send to your email. No password needed.</small></p></section>';}
function save(){if(!accountAccess)return false;try{DevLingoStorage.persist(progressStorage,db,bank);return true}catch(e){loadError='Progress could not be saved. Download a backup before leaving.';renderRecovery();return false}}
function downloadData(data,name){const blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportProgress(){if(!accountAccess)return renderSignIn();try{downloadData(JSON.stringify(DevLingoStorage.normalize(db,bank),null,2),'devlingo-progress-'+date()+'.json')}catch(e){alert('Could not export: '+e.message)}}
function exportRaw(){if(!accountAccess)return renderSignIn();try{const raw=progressStorage.getItem(key);if(raw!==null)downloadData(raw,'devlingo-recovery-'+date()+'.json');else if(db)exportProgress();else alert('No saved progress found.')}catch(e){if(db)exportProgress();else alert('Saved progress could not be read.')}}
function renderRecovery(){if(!accountAccess)return renderSignIn();view='recovery';main.innerHTML=`<div class=box><h2>Progress needs attention</h2><p role=alert>${esc(loadError)}</p><p>Your original saved data was not cleared. Export a copy or restore a valid backup.</p><button class=primary onclick="exportRaw()">Download recovery copy</button>${db?'<button class=link onclick="exportProgress()">Download in-memory progress</button>':''}<label class="restore-label">Restore backup<input type=file accept=".json,application/json" onchange="restoreFile(this)"></label></div>`}
async function restoreFile(input){if(!accountAccess)return renderSignIn();const activeStorage=progressStorage;const file=input.files?.[0];if(!file)return;try{if(file.size>2000000)throw new Error('File is too large.');const raw=await file.text();if(!accountAccess||activeStorage!==progressStorage)throw Error('Account changed; choose the backup again.');DevLingoStorage.parse(raw,bank);if(!confirm('Replace the currently active progress with the selected backup?'))return;db=DevLingoStorage.restore(progressStorage,raw,bank);loadError='';session=undefined;render();alert('Progress restored.')}catch(e){alert('Backup not restored: '+e.message)}finally{input.value=''}}
function backupSettings(){if(!accountAccess)return renderSignIn();if(loadError)return renderRecovery();main.innerHTML=`<section class=quiz><div class=box><h2>Back up progress</h2><p>Download a JSON backup before switching devices or clearing browser data. If you are signed in, progress syncs to your account. Restoring replaces active progress and syncs the restored copy if signed in.</p><button class=primary onclick="exportProgress()">Download backup</button><label class="restore-label">Restore from JSON<input type=file accept=".json,application/json" onchange="restoreFile(this)"></label><button class=link onclick="if(typeof DevLingoCloud!=='undefined'&&DevLingoCloud)DevLingoCloud.downloadConflictBackup()">Download sync recovery copy (if available)</button><button class=link onclick="render()">Back to today</button></div></section>`;view='backup'}
const icons=[
'<path stroke="#df5025" stroke-width="2" d="M19 1C29 9 5 10 18 20M26 8Q15 14 22 19"/><path stroke="#2477a1" stroke-width="2" d="M9 19Q-4 25 26 22M8 25Q9 29 24 26M10 30Q13 33 24 30M5 32Q0 37 31 34M27 21Q38 18 28 27"/>',
'<path stroke="#469a42" stroke-width="2.7" d="M18 2 33 10V27L18 35 3 27V10Z"/><text x="7" y="24" fill="#408c38" font-size="15" font-weight="bold">JS</text>',
'<path fill="#3476a7" d="M9 11V6Q9 1 18 1T27 6V14Q27 18 23 18H14Q8 18 8 25H5Q1 25 1 17T6 9H18V11Z"/><path fill="#ffca36" transform="rotate(180 18 18)" d="M9 11V6Q9 1 18 1T27 6V14Q27 18 23 18H14Q8 18 8 25H5Q1 25 1 17T6 9H18V11Z"/><circle cx="14" cy="5" r="1.6" fill="white"/><circle cx="22" cy="31" r="1.6" fill="white"/>',
'<circle cx="18" cy="18" r="17" fill="#65b634"/><path fill="white" d="M5 28Q22 25 29 10Q27 28 10 27Q33 33 29 5C25 15 5 8 7 24Z"/>',
'<g stroke="#526fc1" stroke-width="2.5" fill="#e6edff"><path d="M4 8V28C4 36 32 36 32 28V8Z"/><ellipse cx="18" cy="8" rx="14" ry="5"/><path d="M4 18C4 26 32 26 32 18"/></g>']
icons.push('<path stroke="#8652ba" stroke-width="3" d="M18 7V16H6V28M18 16H30V28"/><g fill="#8652ba"><circle cx="18" cy="7" r="6"/><circle cx="6" cy="28" r="6"/><circle cx="30" cy="28" r="6"/></g>','<g stroke="#c66a1b" stroke-width="3"><rect x="3" y="3" width="30" height="11" rx="3"/><rect x="3" y="21" width="30" height="11" rx="3"/><path d="M8 9H13M8 27H13"/></g>')
const logo=i=>'<svg width="36" height="36" viewBox="0 0 36 36" fill="none">'+icons[i]+'</svg>', flame='<svg width="42" height="50" viewBox="0 0 42 50"><path fill="#ff762f" d="M20 1C21 18 9 14 11 26Q6 24 6 17C-6 36 8 48 21 48S48 35 35 14Q36 23 31 24Q35 12 20 1"/><path fill="#ffcd58" d="M21 23C20 30 11 32 13 40S31 49 30 37Q29 31 21 23"/></svg>'
function streak(){let n=0,i=db.days[today]?0:1;while(db.days[date(-i++)])n++;return n}
function week(){let start=-((new Date().getDay()+6)%7);return `<div class="box week"><div class=big>${flame}<div><strong>${streak()} day streak</strong><br><small>${db.days[today]?'Today is complete':streak()?'Keep it going today':'Start your streak today'}</small></div></div><div class=days>${Array.from({length:7},(_,i)=>{let d=date(start+i);return `<div class="day ${d===today?'now':''} ${db.days[d]?'done':''}">${fmt(d,{weekday:'short'})}<b>${db.days[d]?'✓':+d.slice(-2)}</b></div>`}).join('')}</div></div>`}
function render(page='today'){
if(!accountAccess)return renderSignIn();if(loadError)return renderRecovery();view=page;today=date();if(db.run?.day!==today)delete db.run
home.className=page==='today'?'on':'';historyBtn.className=page==='history'?'on':''
if(page==='history'){let dates=Object.keys(db.days).sort().reverse();main.innerHTML='<h2>Review history</h2>'+week()+'<div class=box><h2>Daily sessions</h2>'+ (dates.map(d=>`<div class="row line"><strong>${fmt(d,{dateStyle:'medium'})}</strong><small>${db.days[d].score}/5 first try</small></div>`).join('')||'<p>Finish your first daily review to see it here.</p>')+'</div>';return}
let done=db.days[today],run=db.run
main.innerHTML=`<section class=hero><canvas width=180 height=110></canvas><div class=tag>${fmt(today,{weekday:'long',month:'long',day:'numeric'})}</div><h1>${done?'Review complete':"Today’s review"}</h1><p>${done?done.score+'/5 correct on your first try':run?run.count+' of 5 concepts complete':'5 questions &nbsp; · &nbsp; '+Math.min(5,db.enabled.length)+' topic'+(db.enabled.length===1?'':'s')+' &nbsp; · &nbsp; ~5 min'}</p><button class=primary onclick="start()">${done?'Practice more':run?'Resume review':'Start review'}</button></section>${week()}<div class=row><h2>Practice by topic</h2><button class=link onclick="settings()">☷ &nbsp; Daily topics</button></div><div class=grid>${topics.map((t,i)=>{let n=bank.filter(b=>b[0]===i&&db.cards[b[7]]).length;return `<button class=topic onclick="start(${i})">${logo(i)}<strong>${t}</strong><small>${n} / ${bank.filter(q=>q[0]===i).length} reviewed</small><i><span style="width:${100*n/bank.filter(q=>q[0]===i).length}%"></span></i></button>`}).join('')}</div>`;art()
}
function settings(){if(!accountAccess)return renderSignIn();view='settings';main.innerHTML=`<section class=quiz><div class=box><h2>Daily topics</h2><p>Choose at least one topic. If you pick more than five, the mix rotates after each completed day. Changes apply to your next new review.</p>${topics.map((t,i)=>`<label class="row line">${t}<input type=checkbox value=${i} ${db.enabled.includes(i)?'checked':''} onchange="apply.disabled=!document.querySelector('input:checked')"></label>`).join('')}<button class=primary id=apply onclick="db.enabled=Array.from(document.querySelectorAll('input:checked'),x=>+x.value);if(save())render()">Save topics</button></div></section>`}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function start(t){
if(!accountAccess)return renderSignIn();if(today!==date())return render()
let daily=t===undefined&&!db.days[today],ts=t===undefined?db.enabled:[t],pool=shuffle(bank.map(q=>q[7])).sort((a,b)=>priority(a)-priority(b))
function priority(i){let c=db.cards[i];return !c?1:c.due<=today?0:2+c.level}
let q=Array.from({length:5},(_,j)=>pool.splice(pool.findIndex(i=>bankById[i][0]===ts[(j+5*(1+Object.keys(db.days).length))%ts.length]),1)[0])
session=(daily&&db.run)||{day:today,daily,q,count:0,miss:[],order:shuffle([3,4,5])}
if(daily)db.run=session
view='quiz';if(!save())return;question()
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function question(){
if(!accountAccess||!session)return render();let s=session,b=bankById[s.q[0]],a=s.answer
main.innerHTML=`<div class=quiz><div class=row><b>${s.daily?'Daily review':'Extra practice'} · ${s.count}/5 complete</b><button class=link onclick="render()">${s.daily?'Save & exit':'Exit practice'}</button></div><progress aria-label="Review progress" value=${s.count} max=5></progress><section class=box><div class=big>${logo(b[0])}<strong>${topics[b[0]]}</strong>${s.miss.includes(s.q[0])?'<small>Retry</small>':''}</div><h2>${esc(b[1])}</h2>${b[2]?'<pre>'+esc(b[2]).replaceAll('|','\n')+'</pre>':''}${s.order.map((v,i)=>`<button class="option ${a?v===3?'yes':v===a?'no':'':''}" onclick="answer(${v})" ${a?'disabled':''}><b>${'ABC'[i]}</b>${esc(b[v])}</button>`).join('')}${a?`<div class=feedback role=status><strong>${a===3?'Correct':'Try this again in a moment'}</strong><p>${esc(b[6])}</p></div><button class=primary onclick="advance()">${s.count===4&&a===3?'Finish session':'Continue'}</button>`:''}</section></div>`
}
function answer(v){if(!accountAccess||!session)return render();if(date()!==today)return render();let s=session;s.answer=v;if(v!==3&&!s.miss.includes(s.q[0]))s.miss.push(s.q[0]);if(save())question()}
function advance(){
if(!accountAccess||!session)return render();if(date()!==today)return render()
let s=session,i=s.q.shift()
if(s.answer===3){s.count++;let level=s.miss.includes(i)?0:Math.min(5,(db.cards[i]?.level||0)+1);db.cards[i]={level,due:date([1,3,7,14,30,60][level])}}else s.q.push(i)
delete s.answer;s.order=shuffle([3,4,5])
if(s.q.length){if(save())question();return}
let score=5-s.miss.length
if(s.daily){db.days[today]={score};delete db.run}
if(!save())return;view='result';main.innerHTML=`<div class=box><div class=tag>${s.daily?'Daily review':'Extra practice'}</div><h1>All 5 complete</h1><p>${score}/5 correct on your first try. ${score<5?'You corrected every miss.':'Perfect recall.'}</p><button class=primary onclick="render()">Back to today</button></div>${week()}`
}
window.addEventListener('storage',e=>{if(e.key===key)location.reload()})
setInterval(()=>{if(today!==date())render()},10000)
setAccountAccess(accountAccess);render()
