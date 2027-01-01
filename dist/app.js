const main=document.querySelector('main'),home=document.getElementById('home'),historyBtn=document.getElementById('historyBtn'),key=DevLingoStorage.KEY,date=(offset=0)=>{let d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')},fmt=(day,opt)=>new Date(day+'T12:00').toLocaleDateString('en-US',opt)
const authRequired=Boolean(window.DEVLINGO_CONFIG||window.DEVLINGO_REQUIRE_AUTH);
let accountAccess=!authRequired,db,session,view='today',today=date(),loadError='',progressStorage=localStorage;
if(!authRequired){try{db=DevLingoStorage.load(localStorage,bank)}catch(e){loadError=e.message}}
function setAccountAccess(allowed){
  accountAccess=!authRequired||allowed;
  for(const id of ['home','historyBtn','backupBtn'])document.getElementById(id).hidden=!accountAccess;
  if(!accountAccess){session=undefined;db=undefined;loadError='';renderSignIn();}
}
function renderSignIn(){view='signin';main.innerHTML='<section class="hero signin-hero"><div class=tag>Daily programming recall</div><h1>Sign in to DevLingo</h1><p>Use your email to sign in before starting a review. Your streak, history and practice progress will follow your account across devices.</p><p><small>Open the email link, confirm the matching code if another browser opens, and return here. A one-time code or unopened link can also be entered directly.</small></p></section>';}
function save(){if(!accountAccess)return false;try{DevLingoStorage.persist(progressStorage,db,bank);return true}catch(e){loadError='Progress could not be saved. Download a backup before leaving.';renderRecovery();return false}}
function downloadData(data,name){const blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportProgress(){if(!accountAccess)return renderSignIn();try{downloadData(JSON.stringify(DevLingoStorage.normalize(db,bank),null,2),'devlingo-progress-'+date()+'.json')}catch(e){alert('Could not export: '+e.message)}}
function exportRaw(){if(!accountAccess)return renderSignIn();try{const raw=progressStorage.getItem(key);if(raw!==null)downloadData(raw,'devlingo-recovery-'+date()+'.json');else if(db)exportProgress();else alert('No saved progress found.')}catch(e){if(db)exportProgress();else alert('Saved progress could not be read.')}}
function renderRecovery(){if(!accountAccess)return renderSignIn();view='recovery';main.innerHTML=`<div class=box><h2>Progress needs attention</h2><p role=alert>${esc(loadError)}</p><p>Your original saved data was not cleared. Export a copy or restore a valid backup.</p><button class=primary onclick="exportRaw()">Download recovery copy</button>${db?'<button class=link onclick="exportProgress()">Download in-memory progress</button>':''}<label class="restore-label">Restore backup<input type=file accept=".json,application/json" onchange="restoreFile(this)"></label></div>`}
async function restoreFile(input){if(!accountAccess)return renderSignIn();const activeStorage=progressStorage;const file=input.files?.[0];if(!file)return;try{if(file.size>2000000)throw new Error('File is too large.');const raw=await file.text();if(!accountAccess||activeStorage!==progressStorage)throw Error('Account changed; choose the backup again.');DevLingoStorage.parse(raw,bank);if(!confirm('Replace the currently active progress with the selected backup?'))return;db=DevLingoStorage.restore(progressStorage,raw,bank);loadError='';session=undefined;render();alert('Progress restored.')}catch(e){alert('Backup not restored: '+e.message)}finally{input.value=''}}
function backupSettings(){if(!accountAccess)return renderSignIn();if(loadError)return renderRecovery();main.innerHTML=`<section class=quiz><div class=box><h2>Back up progress</h2><p>Download a JSON backup before switching devices or clearing browser data. If you are signed in, progress syncs to your account. Restoring replaces active progress and syncs the restored copy if signed in.</p><button class=primary onclick="exportProgress()">Download backup</button><label class="restore-label">Restore from JSON<input type=file accept=".json,application/json" onchange="restoreFile(this)"></label><button class=link onclick="if(typeof DevLingoCloud!=='undefined'&&DevLingoCloud)DevLingoCloud.downloadConflictBackup()">Download recovery copy</button><button class=secondary onclick="render()">Dashboard</button></div></section>`;view='backup'}
const icons=[
'<path stroke="#df5025" stroke-width="2" d="M19 1C29 9 5 10 18 20M26 8Q15 14 22 19"/><path stroke="#2477a1" stroke-width="2" d="M9 19Q-4 25 26 22M8 25Q9 29 24 26M10 30Q13 33 24 30M5 32Q0 37 31 34M27 21Q38 18 28 27"/>',
'<path stroke="#469a42" stroke-width="2.7" d="M18 2 33 10V27L18 35 3 27V10Z"/><text x="7" y="24" fill="#408c38" font-size="15" font-weight="bold">JS</text>',
'<path fill="#3476a7" d="M9 11V6Q9 1 18 1T27 6V14Q27 18 23 18H14Q8 18 8 25H5Q1 25 1 17T6 9H18V11Z"/><path fill="#ffca36" transform="rotate(180 18 18)" d="M9 11V6Q9 1 18 1T27 6V14Q27 18 23 18H14Q8 18 8 25H5Q1 25 1 17T6 9H18V11Z"/><circle cx="14" cy="5" r="1.6" fill="white"/><circle cx="22" cy="31" r="1.6" fill="white"/>',
'<circle cx="18" cy="18" r="17" fill="#65b634"/><path fill="white" d="M5 28Q22 25 29 10Q27 28 10 27Q33 33 29 5C25 15 5 8 7 24Z"/>',
'<g stroke="#526fc1" stroke-width="2.5" fill="#e6edff"><path d="M4 8V28C4 36 32 36 32 28V8Z"/><ellipse cx="18" cy="8" rx="14" ry="5"/><path d="M4 18C4 26 32 26 32 18"/></g>']
icons.push('<path stroke="#8652ba" stroke-width="3" d="M18 7V16H6V28M18 16H30V28"/><g fill="#8652ba"><circle cx="18" cy="7" r="6"/><circle cx="6" cy="28" r="6"/><circle cx="30" cy="28" r="6"/></g>','<g stroke="#c66a1b" stroke-width="3"><rect x="3" y="3" width="30" height="11" rx="3"/><rect x="3" y="21" width="30" height="11" rx="3"/><path d="M8 9H13M8 27H13"/></g>')
icons.push(...['<circle cx="18" cy="7" r="4"/><circle cx="7" cy="28" r="4"/><circle cx="29" cy="28" r="4"/><path d="M16 11 9 24M20 11 27 24M11 28H25"/>','<circle cx="18" cy="18" r="12"/><circle cx="18" cy="18" r="5"/><path d="M18 0V9M18 27V36M0 18H9M27 18H36"/>','<path d="M18 2 32 8V17Q31 27 18 34Q5 27 4 17V8Z M11 17 16 22 25 12"/>'].map(path=>'<g stroke="var(--accent)" stroke-width="2.5">'+path+'</g>'))
icons.push(...[
 '<path d="M11 26V8L29 4V23M11 14L29 10"/><ellipse cx="6.5" cy="27" rx="5" ry="4"/><ellipse cx="24.5" cy="24" rx="5" ry="4"/>',
 '<path d="M4 6H31V11M31 25V30H4L17 18Z"/>',
 '<path d="M3 10h1m7 0h10m7 0h4M3 19h9m7 0h1m8 0h4M3 28h1m7 0h1m7 0h12"/>',
 '<g transform="rotate(-28 18 18)"><circle cx="18" cy="18" r="11"/><ellipse cx="18" cy="18" rx="18" ry="4"/></g>',
 '<rect x="7" y="7" width="22" height="22" rx="4"/><path d="M13 2V7M23 2V7M13 29V34M23 29V34M2 13H7M2 23H7M29 13H34M29 23H34M14 14H22V22H14Z"/>'
].map(path=>'<g stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+path+'</g>'))
const logo=i=>'<svg width="36" height="36" viewBox="0 0 36 36" fill="none">'+icons[i]+'</svg>', flame='<svg width="42" height="50" viewBox="0 0 42 50"><path fill="#ff762f" d="M20 1C21 18 9 14 11 26Q6 24 6 17C-6 36 8 48 21 48S48 35 35 14Q36 23 31 24Q35 12 20 1"/><path fill="#ffcd58" d="M21 23C20 30 11 32 13 40S31 49 30 37Q29 31 21 23"/></svg>'
const hasRound=(rounds,t)=>Object.prototype.hasOwnProperty.call(rounds,t)
function streak(){let n=0,i=db.days[today]?0:1;while(db.days[date(-i++)])n++;return n}
function week(){let start=-((new Date().getDay()+6)%7);return `<div class="box week"><div class=big>${flame}<div><strong>${streak()} day streak</strong><br><small>${db.days[today]?'Today is complete':streak()?'Finish all daily topics to keep it going':'Complete all daily topics to start your streak'}</small></div></div><div class=days>${Array.from({length:7},(_,i)=>{let d=date(start+i);return `<div class="day ${d===today?'now':''} ${db.days[d]?'done':''}">${fmt(d,{weekday:'short'})}<b>${db.days[d]?'✓':+d.slice(-2)}</b></div>`}).join('')}</div></div>`}
function dailyTopics(){return db.goal?.topics||(db.days[today]?.rounds?Object.keys(db.days[today].rounds).map(Number):db.enabled)}
function dailyRounds(){return db.goal?.rounds||db.days[today]?.rounds||{}}
function lockGoal(){if(!db.goal&&!db.days[today])db.goal={day:today,topics:[...db.enabled],rounds:{}}}
function scoreText(day){return day.rounds?Object.values(day.rounds).reduce((a,b)=>a+b,0)+'/'+(5*Object.keys(day.rounds).length)+' first try':day.score+'/5 first try'}
function completion(i){
 const deck=bank.filter(q=>q[0]===i)
 const count=deck.filter(q=>Object.hasOwn(db.cards,q[7])).length
 return count===deck.length?'100':count===0?'0':String(Math.floor(1000*count/deck.length)/10)
}
function topicCard(i,required=false){
  const percent=completion(i)
  const completed=required&&hasRound(dailyRounds(),i),active=required&&db.run?.topic===i,waiting=required&&!completed&&!active&&!!db.run;
  return `<button class="topic ${completed?'topic-done':''}" onclick="start(${i})" ${waiting?'disabled':''}><span class=deckTop>${logo(i)}<span class=percent>${percent}%</span></span><strong>${topics[i]}</strong>${db.refresh?.includes(i)?'<span class=mode-label>Refresh</span>':''}${required?`<span class="topic-status ${completed?'topic-status-done':''}">${completed?'✓ Done today':active?'Resume · '+db.run.count+'/5':waiting?'Finish current round first':'5 questions pending'}</span>`:''}<i aria-hidden=true><span style="width:${percent}%"></span></i></button>`
}
function render(page='today'){
if(!accountAccess)return renderSignIn();if(loadError)return renderRecovery();view=page;today=date();if(db.run?.day!==today)delete db.run;if(db.goal?.day!==today)delete db.goal;
home.className=page==='today'?'on':'';historyBtn.className=page==='history'?'on':''
if(page==='history'){let dates=Object.keys(db.days).sort().reverse();main.innerHTML='<h2>Review history</h2>'+week()+'<div class=box><h2>Daily sessions</h2>'+ (dates.map(d=>`<div class="row line"><div><strong>${fmt(d,{dateStyle:'medium'})}</strong>${db.days[d].rounds?`<br><small>${Object.keys(db.days[d].rounds).length} topics completed</small>`:''}</div><small>${scoreText(db.days[d])}</small></div>`).join('')||'<p>Finish all your daily topics to see the day here.</p>')+'</div>';return}
let done=db.days[today],run=db.run,selected=dailyTopics(),completed=Object.keys(dailyRounds()).length,legacyDone=done&&!done.rounds;
main.innerHTML=`<section class=hero><canvas width=180 height=110></canvas><div class=scenery aria-hidden=true>${landscape()}</div><div class=tag>${fmt(today,{weekday:'long',month:'long',day:'numeric'})}</div><h1>${done?'Review complete':"Today’s review"}</h1><p>${done?'Streak earned · '+scoreText(done):completed+' of '+selected.length+' daily topics complete · '+((selected.length-completed)*5-(run?.topic!==undefined?run.count:0))+' questions left'}</p>${!legacyDone?`<progress class="daily-progress" aria-label="Daily topics completed" value=${completed} max=${selected.length}></progress>`:''}<button class=primary onclick="start()">${done?'Practice more':run?'Resume review':completed?'Next daily topic':'Start review'}</button></section>${week()}<div class=row><h2>${legacyDone?'Practice by topic':'Your daily topics'}</h2><button class=link onclick="settings()">Subscriptions</button></div><div class=grid>${(legacyDone?topics.map((_,i)=>i):selected).map(i=>topicCard(i,!legacyDone)).join('')}</div>${!legacyDone&&selected.length<topics.length?`<div class="row extra-heading"><h2>Extra practice</h2><small>Optional · no streak credit</small></div><div class=grid>${topics.map((_,i)=>i).filter(i=>!selected.includes(i)).map(i=>topicCard(i)).join('')}</div>`:''}`;art()
}
function settings(){if(!accountAccess)return renderSignIn();view='settings';main.innerHTML=`<section class=quiz><div class=box><h2>Topic subscriptions</h2><p>Finish one five-question round in every selected topic to earn your daily streak. Choose at least one topic. ${db.goal||db.run||db.days[today]?'Today’s topics are locked. Changes apply tomorrow.':'You can change your selection before you begin today.'}</p><p>Learn starts with the basics. Refresh mixes questions from every level and brings back missed concepts. Mode changes apply to new rounds.</p><div class=subscriptions>${topics.map((t,i)=>`<button type=button class=subscription data-topic="${i}" aria-pressed="${db.enabled.includes(i)}" onclick="toggleTopic(this)">${logo(i)}<span>${t}</span><i aria-hidden=true></i></button>
<div class=study-mode role=group aria-label="${t} study mode">
${['Learn','Refresh'].map((label,n)=>`<button type=button data-topic="${i}" data-mode="${label}" aria-pressed="${Boolean(db.refresh?.includes(i))===Boolean(n)}" onclick="selectMode(this)">${label}</button>`).join('')}
</div>`).join('')}</div><p id=selectionNote role=status></p><button class=primary id=apply onclick="setDailyTopics(selectedTopics(),refreshTopics())">Save subscriptions</button><button class=secondary onclick="render()">Cancel</button></div></section>`}
function selectMode(button){
 for(const option of button.parentElement.children)option.setAttribute('aria-pressed',String(option===button))
}
function refreshTopics(){
 return Array.from(main.querySelectorAll('[data-mode="Refresh"][aria-pressed="true"]'),x=>Number(x.dataset.topic))
}
function selectedTopics(){
 return Array.from(main.querySelectorAll('.subscription[aria-pressed="true"]'),x=>Number(x.dataset.topic))
}
function toggleTopic(button){
 button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'))
 const empty=!selectedTopics().length
 document.getElementById('apply').disabled=empty
 document.getElementById('selectionNote').textContent=empty?'Add at least one topic to continue.':''
}
function setDailyTopics(selection,refresh=db.refresh||[]){if(!accountAccess)return renderSignIn();if(today!==date()){today=date();delete db.run;delete db.goal;}if(!selection.length||selection.some(t=>!Number.isInteger(t)||t<0||t>=topics.length)||new Set(selection).size!==selection.length)return;if(db.run)lockGoal();db.enabled=[...selection];db.refresh=[...refresh];if(save())render()}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function start(t){
if(!accountAccess)return renderSignIn();if(today!==date())return render()
const done=db.days[today],required=dailyTopics(),rounds=dailyRounds()
let daily=!done&&(t===undefined||(required.includes(t)&&!hasRound(rounds,t)));
if(daily){
  lockGoal();
  // A daily run is resumable, even if it was a mixed-topic run in an older
  // release. Finish it first; legacy mixed work does not satisfy a new topic.
  if(db.run){session=db.run;view='quiz';if(save())question();return}
  if(t===undefined)t=db.goal.topics.find(i=>!hasRound(db.goal.rounds,i));
}
const ts=t===undefined?db.enabled:[t],queues=ts.map(i=>(db.refresh?.includes(i)?refreshQueue:lessonQueue)(i,db.cards,today))
const q=Array.from({length:5},(_,j)=>queues[j%ts.length].shift())
session={day:today,daily,q,count:0,miss:[],order:shuffle([3,4,5])}
if(daily){session.topic=t;db.run=session}
view='quiz';if(!save())return;question()
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function question(){
if(!accountAccess||!session)return render();let s=session,b=bankById[s.q[0]],a=s.answer
main.innerHTML=`<div class=quiz><div class=row><b>${s.daily?(s.topic===undefined?'Previous review':topics[s.topic]+' daily round'):'Extra practice'} · ${s.count}/5 complete</b><button class=link onclick="render()">${s.daily?'Save & exit':'Exit practice'}</button></div><progress aria-label="Review progress" value=${s.count} max=5></progress><section class=box><div class=big>${logo(b[0])}<strong>${topics[b[0]]}</strong>${s.miss.includes(s.q[0])?'<small>Retry</small>':''}</div><h2>${esc(b[1])}</h2>${!a&&syllabus[b[7]].stage===0?`<details><summary>Learn the basics</summary><p>${primers[b[0]]}</p></details>`:''}${signals[b[7]]?`<pre class=signal>${esc(b[2])}</pre><button type=button class="secondary playSignal" onclick="playMorse(this)">▶ &nbsp; Play signal</button>`:b[2]?snippet(b[2]):''}${s.order.map((v,i)=>`<button class="option ${a?v===3?'yes':v===a?'no':'':''}" onclick="answer(${v})" ${a?'disabled':''}><b>${'ABC'[i]}</b><span>${esc(b[v])}</span></button>`).join('')}${a?`<div class=feedback role=status><strong>${a===3?'Correct':'Try this again in a moment'}</strong><p>${esc(b[6])}</p></div><button class=primary onclick="advance()">${s.count===4&&a===3?'Finish session':'Continue'}</button>`:''}</section></div>`
}
function answer(v){if(!accountAccess||!session||!session.q.length)return render();if(date()!==today)return render();let s=session;if(s.answer!==undefined||![3,4,5].includes(v))return;s.answer=v;if(v!==3&&!s.miss.includes(s.q[0]))s.miss.push(s.q[0]);if(save())question()}
function advance(){
if(!accountAccess||!session)return render();if(date()!==today)return render()
let s=session;if(s.answer===undefined||!s.q.length)return;let i=s.q.shift()
if(s.answer===3){s.count++;let level=s.miss.includes(i)?0:Math.min(5,(db.cards[i]?.level||0)+1);db.cards[i]={level,due:date([1,3,7,14,30,60][level])}}else s.q.push(i)
delete s.answer;s.order=shuffle([3,4,5])
if(s.q.length){if(save())question();return}
let score=5-s.miss.length
if(s.daily){
  if(s.topic!==undefined){
    db.goal.rounds[s.topic]=score;
    if(db.goal.topics.every(t=>hasRound(db.goal.rounds,t))){
      db.days[today]={score:DevLingoStorage.roundScore(db.goal.rounds),rounds:{...db.goal.rounds}};delete db.goal;
    }
  }
  delete db.run
}
if(!save())return;view='result';
const complete=!!db.days[today],remaining=s.daily&&!complete?db.goal.topics.length-Object.keys(db.goal.rounds).length:0;
main.innerHTML=`<div class=box><div class=tag>${s.daily?(s.topic===undefined?'Previous review':topics[s.topic]+' daily round'):'Extra practice'}</div><h1>All 5 complete</h1><p>${score}/5 correct on your first try. ${score<5?'You corrected every miss.':'Perfect recall.'}</p>${s.daily?`<p><strong>${complete?'All daily topics complete. Streak earned!':remaining+' daily topic'+(remaining===1?'':'s')+' left to earn today’s streak.'}</strong></p>`:''}${s.daily&&!complete?'<button class=primary onclick="start()">Next daily topic</button><button class=secondary onclick="render()">Dashboard</button>':'<button class=primary onclick="render()">Dashboard</button>'}</div>${week()}`
}
window.addEventListener('storage',e=>{if(e.key===key)location.reload()})
setInterval(()=>{if(today!==date())render()},10000)
setAccountAccess(accountAccess);render()
function snippet(raw){
 const lines=raw.replaceAll('|','\n')
 const tokens=lines.split(/("(?:[^"\\]|\\.)*"|'[^'\n]*'|\b(?:SELECT|FROM|JOIN|ON|WHERE|AS|ORDER|BY|LIMIT|if|else|return|for|in|class|int|const|var|let|new|void|public|static|async|await|def|function|true|false|null|None|True|False|\d+)\b)/g)
 return '<pre><code>'+tokens.map((x,i)=>i%2?'<span class="'+(/^[\x22'\d]/.test(x)?'literal':'keyword')+'">'+esc(x)+'</span>':esc(x)).join('')+'</code></pre>'
}
function landscape(){
 return `<svg class="paper" viewBox="0 0 420 240" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" aria-hidden="true">
 <g transform="translate(26 2)">
 <path d="M70 165 203 102 320 151 320 161 187 224 70 175Z" fill="currentColor"/>
 <path d="M70 165 203 102 320 151 187 214Z" fill="var(--page)"/>
 <path d="M70 124 203 61 320 110 320 120 187 183 70 134Z" fill="currentColor"/>
 <path d="M70 124 203 61 320 110 187 173Z" fill="var(--page)"/>
 <path d="M70 83 203 20 320 69 320 79 187 142 70 93Z" fill="currentColor"/>
 <path d="M70 83 203 20 320 69 187 132Z" fill="var(--page)"/>
 <path d="M182 67 147 83 184 88M206 63 241 68 208 84M201 59 189 94" stroke-width="5" stroke-linecap="round"/>
 <path d="M55 34v32M39 50h32M330 180v22M319 191h22M290 12v16M282 20h16"/>
 </g></svg>
 <svg class="flight" viewBox="0 0 420 240" fill="none" aria-hidden="true">
 <circle cx="271" cy="106" r="86" fill="#ffbd77"/>
 <path d="M10 189H107Q116 169 132 179Q149 138 184 171Q209 170 216 189H412M30 203H330M325 53H417M64 96H145M100 108H124" stroke="white" stroke-opacity=".6" stroke-width="2"/>
 <path d="M10 175h74q20-37 43-16 21-43 58-16 16-8 31 7h80" fill="#bcd7e5" opacity=".75"/>
 <path d="M10 185q91-7 156 9t254-17v63H10Z" fill="#699bb5"/>
 <path d="M0 212q135-32 240-5t180-8v41H0Z" fill="#386785"/>
 <path d="M0 235q223-12 420-21v26H0Z" fill="#234962"/>
 <g fill="#173b53"><path d="M201 225l12-111h26l13 111Z"/><path d="M194 110h64l-15 22h-35Z"/><rect x="190" y="105" width="72" height="7" rx="2"/><path d="M199 80h54l-5 25h-44Z"/><path d="M192 79l16-9h35l17 9Z"/></g>
 <path d="M204 84h44l-4 16h-36Z" fill="#ffd29a"/>
 <path d="M226 70V39M216 72V58M214 82l3 20m9-20v20m12-20-3 20" stroke="#173b53" stroke-width="3"/>
 <circle cx="226" cy="38" r="4" fill="#ffba74"/>
 <path d="M244 223l-10-90h-10v90" fill="#275673"/>
 <path d="M53 66h24m-12-12v24M358 135h18m-9-9v18" stroke="#ffdcaf" stroke-width="3"/>
 </svg>
 <svg class="fold" viewBox="0 0 420 240" aria-hidden="true">
 <ellipse cx="218" cy="219" rx="133" ry="8" fill="#461e4d" opacity=".13"/>
 <path fill="#df6652" d="M135 207 30 100 80 208 187 218Z"/>
 <path fill="#fff4df" d="M30 100 78 140 52 156Z"/>
 <path fill="#b73e4b" d="M78 140 184 218 124 205Z"/>
 <path fill="#f58953" d="M111 206 191 99 291 218 146 218Z"/>
 <path fill="#b83845" d="M151 214 191 99 234 159 208 218Z"/>
 <path fill="#ffd5a5" d="M191 99 269 153 291 218Z"/>
 <path fill="#de6445" d="M192 218 251 145 242 218Z"/>
 <path fill="#c7494f" d="M176 29 253 84 182 119Z"/>
 <path fill="#ee8057" d="M348 29 277 85 338 120Z"/>
 <path fill="#7d3245" d="M188 48 226 83 197 104ZM337 48 300 83 326 104Z"/>
 <path fill="#f7975a" d="M181 110 261 58 340 110 261 184Z"/>
 <path fill="#ffead4" d="M181 110 239 127 261 184ZM340 110 283 127 261 184Z"/>
 <path fill="#f17848" d="M261 58 261 184 283 127 340 110Z"/>
 <path fill="#382538" d="M249 168H273L261 184ZM213 107 234 114 226 118ZM309 107 288 114 296 118Z"/>
 </svg>`
}
let morseAudio
async function playMorse(button){
 const pattern=signals[session?.q[0]]
 if(!pattern||button.disabled)return
 button.disabled=true
 try{
  morseAudio??=new (window.AudioContext||window.webkitAudioContext)()
  const ctx=morseAudio
  await ctx.resume()
  const unit=.11,start=ctx.currentTime+.04
  let time=start
  for(const symbol of pattern){
   if(symbol===' '){time+=2*unit;continue}
   const duration=symbol==='.'?unit:unit*3
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.frequency.value=590
   gain.gain.setValueAtTime(0,time)
   gain.gain.linearRampToValueAtTime(.085,time+.006)
   gain.gain.setValueAtTime(.085,time+duration-.006)
   gain.gain.linearRampToValueAtTime(0,time+duration)
   osc.connect(gain).connect(ctx.destination)
   osc.start(time);osc.stop(time+duration)
   time+=duration+unit
  }
  button.textContent='Playing…'
  setTimeout(()=>{button.disabled=false;button.textContent='▶  Replay signal'},(time-start)*1000)
 }catch{button.disabled=false;button.textContent='Audio unavailable · Retry'}
}
