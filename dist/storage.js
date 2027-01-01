// Stable v1 migration order: preserve this list even when the bank changes.
const DevLingoStorage = (() => {
  const LEGACY_IDS = Object.freeze(["java.01","java.02","java.03","java.04","java.05","java.06","java.07","java.08","java.09","java.10","java.11","java.12","node.01","node.02","node.03","node.04","node.05","node.06","node.07","node.08","node.09","node.10","node.11","node.12","python.01","python.02","python.03","python.04","python.05","python.06","python.07","python.08","python.09","python.10","python.11","python.12","spring.01","spring.02","spring.03","spring.04","spring.05","spring.06","spring.07","spring.08","spring.09","spring.10","spring.11","spring.12","sql.01","sql.02","sql.03","sql.04","sql.05","sql.06","sql.07","sql.08","sql.09","sql.10","sql.11","sql.12","dsa.01","dsa.02","dsa.03","dsa.04","dsa.05","dsa.06","dsa.07","dsa.08","dsa.09","dsa.10","dsa.11","dsa.12","design.01","design.02","design.03","design.04","design.05","design.06","design.07","design.08","design.09","design.10","design.11","design.12"]);
  const KEY = 'daily-stack-v1', BACKUP_KEY = KEY + '-pre-v4-backup';
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const int = (v,min,max) => Number.isInteger(v) && v>=min && v<=max;
  const fail = message => { throw new Error(message); };
  const date = v => { if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false; const d = new Date(v+'T00:00:00.000Z'); return !isNaN(d) && d.toISOString().slice(0,10)===v; };
  // Version 4 adds a locked goal and round scores. Historical mixed-round
  // days stay valid; older clients must not overwrite the richer snapshots.
  const validTopics = v => Array.isArray(v)&&v.length>0&&v.every(n=>int(n,0,14))&&new Set(v).size===v.length;
  const roundScore = rounds => Math.round(Object.values(rounds).reduce((a,b)=>a+b,0)/Object.keys(rounds).length);
  function normalizeRounds(rounds,topics){
    if(!object(rounds))fail('Invalid topic rounds.');
    const result={};
    for(const [t,score] of Object.entries(rounds)){
      if(!/^(?:[0-9]|1[0-4])$/.test(t)||!topics.includes(+t)||!int(score,0,5))fail('Invalid topic round.');
      result[t]=score;
    }
    return result;
  }
  const fresh = () => ({version:4,days:{},cards:{},enabled:[0,1,2,3,4,5,6]});
  function normalize(raw, bank) {
    if (!object(raw)) fail('Progress must be an object.');
    if (raw.version !== undefined && ![1,2,3,4].includes(raw.version)) fail('Unsupported progress version.');
    const legacy=raw.version===undefined||raw.version===1||raw.version===2;
    const ids=new Set(bank.map(q=>q[7]));
    const subjectById=new Map(bank.map(q=>[q[7],q[0]]));
    const id = v => { const mapped=legacy && typeof v==='number' && int(v,0,83)?LEGACY_IDS[v]:v; if(typeof mapped!=='string'||!ids.has(mapped))fail('Unknown question ID.'); return mapped; };
    const out=fresh();
    if(!object(raw.days)||!object(raw.cards)||!Array.isArray(raw.enabled))fail('Missing progress fields.');
    if(!validTopics(raw.enabled))fail('Invalid topic selection.');
    out.enabled=[...raw.enabled];
    if(raw.refresh!==undefined){
      if(!validTopics(raw.refresh)&&!(Array.isArray(raw.refresh)&&!raw.refresh.length))fail('Invalid refresh topics.');
      out.refresh=[...raw.refresh];
    }
    if(['Studio','Grove','Orbit','Mono','Airfield','Origami'].includes(raw.look))out.look=raw.look;
    if(['Device','Light','Dark'].includes(raw.mode))out.mode=raw.mode;
    if(legacy&&!raw.v2&&raw.version!==2&&out.enabled.length===5&&[0,1,2,3,4].every(x=>out.enabled.includes(x)))out.enabled=[0,1,2,3,4,5,6];
    for(const [day,x] of Object.entries(raw.days)){
      if(!date(day)||!object(x)||!int(x.score,0,5))fail('Invalid review history.');
      out.days[day]={score:x.score};
      if(x.rounds!==undefined){const rounds=normalizeRounds(x.rounds,Array.from({length:15},(_,i)=>i));if(!Object.keys(rounds).length||roundScore(rounds)!==x.score)fail('Invalid daily round history.');out.days[day].rounds=rounds;}
    }
    if(raw.goal!==undefined){
      const x=raw.goal;
      if(!object(x)||!date(x.day)||!validTopics(x.topics)||own(out.days,x.day))fail('Invalid daily goal.');
      const rounds=normalizeRounds(x.rounds,x.topics);
      if(Object.keys(rounds).length===x.topics.length)fail('Completed goal must be recorded in history.');
      out.goal={day:x.day,topics:[...x.topics],rounds};
    }
    for(const [k,x] of Object.entries(raw.cards)){const mapped=id(legacy&&/^\d+$/.test(k)?Number(k):k);if(own(out.cards,mapped)||!object(x)||!int(x.level,0,5)||!date(x.due))fail('Invalid card progress.');out.cards[mapped]={level:x.level,due:x.due};}
    if(raw.run!==undefined){const x=raw.run;if(!object(x)||!date(x.day)||x.daily!==true||!int(x.count,0,4)||!Array.isArray(x.q)||x.q.length!==5-x.count||!Array.isArray(x.miss)||x.miss.length>5||!Array.isArray(x.order)||x.order.length!==3||new Set(x.order).size!==3||x.order.some(n=>!int(n,3,5))||own(out.days,x.day))fail('Invalid unfinished review.');const q=x.q.map(id),miss=x.miss.map(id);if(new Set(q).size!==q.length||new Set(miss).size!==miss.length||miss.length>x.count+q.length)fail('Duplicate review entries.');out.run={day:x.day,daily:true,count:x.count,q,miss,order:[...x.order]};
      if(out.goal&&out.goal.day!==x.day)fail('Unfinished review is on a different day from the daily goal.');
      if(x.topic!==undefined){
        if(!int(x.topic,0,14)||!out.goal||!out.goal.topics.includes(x.topic)||own(out.goal.rounds,x.topic)||q.concat(miss).some(k=>subjectById.get(k)!==x.topic))fail('Invalid unfinished topic round.');
        out.run.topic=x.topic;
      }
      if(x.checkpoint===true)out.run.checkpoint=true;
      if(x.answer!==undefined){if(!int(x.answer,3,5))fail('Invalid pending answer.');out.run.answer=x.answer;}}
    return out;
  }
  function parse(text,bank){let raw;try{raw=JSON.parse(text)}catch{fail('The file is not valid JSON.')}return normalize(raw,bank);}
  function load(storage,bank){const raw=storage.getItem(KEY);if(raw===null)return fresh();const parsed=parse(raw,bank);const obj=JSON.parse(raw);if(obj.version!==4){if(storage.getItem(BACKUP_KEY)===null)storage.setItem(BACKUP_KEY,raw);storage.setItem(KEY,JSON.stringify(parsed));}return parsed;}
  function persist(storage,db,bank){const valid=normalize(db,bank);storage.setItem(KEY,JSON.stringify(valid));return valid;}
  function restore(storage,text,bank){const valid=parse(text,bank);const existing=storage.getItem(KEY);if(existing!==null)storage.setItem(KEY+'-before-restore',existing);storage.setItem(KEY,JSON.stringify(valid));return valid;}
  return {KEY,BACKUP_KEY,LEGACY_IDS,roundScore,fresh,normalize,parse,load,persist,restore};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DevLingoStorage;
