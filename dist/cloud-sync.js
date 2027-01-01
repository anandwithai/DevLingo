// Authenticated sync uses versioned writes, never blind upserts.
const DevLingoSync = (() => {
  class Profile {
    constructor(storage, user, normalize, fresh) {
      this.storage = storage;
      this.key = 'devlingo-account-v1:' + user;
      this.normalize = normalize;
      const raw = storage.getItem(this.key);
      this.existed = raw !== null;
      this.record = raw ? JSON.parse(raw) : {revision:0,dirty:false,progress:fresh()};
      if (!Number.isSafeInteger(this.record.revision) || this.record.revision < 0 || typeof this.record.dirty !== 'boolean') throw Error('Account cache is invalid.');
      const originalProgress = this.record.progress;
      this.record.progress = normalize(originalProgress);
      if (originalProgress.version !== this.record.progress.version && storage.getItem(this.key+'-pre-v4-backup')===null) {
        storage.setItem(this.key+'-pre-v4-backup',JSON.stringify(originalProgress));
      }
      this.remote = null;
    }
    store(next) {
      this.storage.setItem(this.key, JSON.stringify(next));
      this.record = next;
    }
    save(progress) {
      const valid = this.normalize(progress);
      if (JSON.stringify(valid) === JSON.stringify(this.record.progress)) return false;
      this.store({...this.record,base:this.record.dirty?this.record.base:this.record.progress,dirty:true,progress:valid});
      return true;
    }
    adopt(remote, backup=false) {
      if (backup) this.storage.setItem(this.key+'-conflict-backup',JSON.stringify(this.record.progress));
      this.store({revision:remote.revision,dirty:false,progress:this.normalize(remote.progress)});
      this.remote = null;
    }
    async synchronize(api) {
      const remote = await api.read();
      const normalized = {revision:remote.revision,progress:this.normalize(remote.progress)};
      if (!Number.isSafeInteger(normalized.revision) || normalized.revision < 0) throw Error('Invalid cloud revision.');
      if (!this.record.dirty) {
        if (normalized.revision !== this.record.revision) {
          this.adopt(normalized, true);
          return 'downloaded';
        }
        return 'synced';
      }
      if (normalized.revision !== this.record.revision) {
        // A previous request may have succeeded even if its response was lost.
        if (JSON.stringify(normalized.progress) === JSON.stringify(this.record.progress)) {
          this.adopt(normalized);
          return 'synced';
        }
        this.remote = normalized;
        return 'conflict';
      }
      const attempted = this.record;
      const next = await api.write(attempted.revision,attempted.progress);
      if (next === null) {
        const latest = await api.read();
        this.remote = {revision:latest.revision,progress:this.normalize(latest.progress)};
        return 'conflict';
      }
      if (!Number.isSafeInteger(next) || next !== attempted.revision+1) throw Error('Unexpected cloud revision.');
      this.store({...this.record,revision:next,base:this.record!==attempted?attempted.progress:undefined,dirty:this.record!==attempted});
      return this.record.dirty ? 'pending' : 'synced';
    }
    reconcile(today,roundScore) {
      if(!this.remote)return;
      const local=this.record.progress, remote=this.remote.progress;
      const result=this.normalize(remote);
      // Keep both inputs for recovery. A completed day cannot lose its credit.
      this.storage.setItem(this.key+'-conflict-backup',JSON.stringify(local));
      this.storage.setItem(this.key+'-cloud-backup',JSON.stringify(remote));
      result.days={...local.days,...remote.days};
      for(const field of ['enabled','look','mode','refresh']){
        if(local[field]!==undefined&&JSON.stringify(local[field])!==JSON.stringify(this.record.base?.[field]))result[field]=local[field];
      }
      for(const [id,value] of Object.entries(local.cards)){
        const other=remote.cards[id],base=this.record.base?.cards[id];
        if(!other||JSON.stringify(base)===JSON.stringify(other)||
          (JSON.stringify(base)!==JSON.stringify(value)&&value.due<other.due))result.cards[id]=value;
      }
      delete result.run;delete result.goal;
      if(!result.days[today]){
        const goals=[remote.goal,local.goal].filter(g=>g?.day===today);
        if(goals.length){
          const topics=[...new Set(goals.flatMap(g=>g.topics))];
          const rounds=Object.assign({},...goals.map(g=>g.rounds));
          if(topics.every(t=>Object.hasOwn(rounds,t)))result.days[today]={score:roundScore(rounds),rounds};
          else result.goal={day:today,topics,rounds};
        }
        const run=[local.run,remote.run].filter(r=>r?.day===today&&!result.days[today]&&
          (r.topic===undefined||result.goal?.topics.includes(r.topic)&&!Object.hasOwn(result.goal.rounds,r.topic)))
          .sort((a,b)=>b.count-a.count)[0];
        if(run)result.run=run;
      }
      this.store({revision:this.remote.revision,dirty:true,progress:this.normalize(result),base:remote});
      this.remote=null;
    }
    useCloud() {
      if (!this.remote) throw Error('No conflict to resolve.');
      this.adopt(this.remote,true);
    }
    keepDevice() {
      if (!this.remote) throw Error('No conflict to resolve.');
      this.storage.setItem(this.key+'-cloud-backup',JSON.stringify(this.remote.progress));
      this.store({...this.record,revision:this.remote.revision,dirty:true});
      this.remote = null;
    }
  }
  return {Profile};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DevLingoSync;
