(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.CoxScreenshots=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  const EXTENSIONS=new Set(['.png','.jpg','.jpeg','.webp']);

  function extension(name){
    const i=String(name||'').lastIndexOf('.');
    return i>=0?String(name).slice(i).toLowerCase():'';
  }
  function isScreenshotFile(name){return EXTENSIONS.has(extension(name));}
  function stem(name){const s=String(name||'');const i=s.lastIndexOf('.');return i>0?s.slice(0,i):s;}
  function dateKeyFromMs(ms){
    if(!Number.isFinite(+ms)||+ms<=0)return '';
    const d=new Date(+ms);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function timestampFromParts(y,mo,d,h,mi,s){
    const dt=new Date(Number(y),Number(mo)-1,Number(d),Number(h)||0,Number(mi)||0,Number(s)||0,0);
    if(dt.getFullYear()!==Number(y)||dt.getMonth()!==Number(mo)-1||dt.getDate()!==Number(d))return null;
    return dt.getTime()/1000;
  }
  function parseFilename(filename,lastModified=0){
    const base=stem(filename),lower=base.toLowerCase();
    let raidType='';
    if(lower.includes('chambers of xeric')||lower.includes('chambers_of_xeric')||/(^|[^a-z])cox([^a-z]|$)/i.test(base))raidType='cox';
    else if(lower.includes('theatre of blood')||lower.includes('theater of blood')||/(^|[^a-z])tob([^a-z]|$)/i.test(base))raidType='tob';
    else if(lower.includes('tombs of amascut')||/(^|[^a-z])toa([^a-z]|$)/i.test(base))raidType='toa';

    let kc=null;
    for(const re of [/\bkc[\s_\-:#]*(\d+)\b/i,/\bkill[\s_\-]*count[\s_\-:#]*(\d+)\b/i]){
      const m=base.match(re);if(m){kc=Number(m[1]);break;}
    }

    let dateKey='',timestamp=null;
    const patterns=[
      /(?<y>\d{4})[-_](?<m>\d{2})[-_](?<d>\d{2})(?:[_ T-](?<h>\d{2})[-_.:](?<mi>\d{2})(?:[-_.:](?<s>\d{2}))?)?/,
      /(?<y>\d{4})(?<m>\d{2})(?<d>\d{2})(?:[_-]?(?<h>\d{2})(?<mi>\d{2})(?<s>\d{2}))?/
    ];
    for(const re of patterns){
      const m=base.match(re);if(!m||!m.groups)continue;
      const ts=timestampFromParts(m.groups.y,m.groups.m,m.groups.d,m.groups.h||0,m.groups.mi||0,m.groups.s||0);
      if(ts===null)continue;
      const dt=new Date(ts*1000);
      dateKey=`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
      if(m.groups.h)timestamp=ts;
      break;
    }
    if(timestamp===null && Number.isFinite(+lastModified)&&+lastModified>0)timestamp=+lastModified/1000;
    return {raidType,kc,dateKey,timestamp,filename:base};
  }

  async function *walk(dir,prefix=''){
    if(!dir||typeof dir.entries!=='function')return;
    for await(const [name,handle] of dir.entries()){
      const rel=prefix?`${prefix}/${name}`:name;
      if(handle.kind==='directory')yield* walk(handle,rel);
      else if(handle.kind==='file')yield {name,handle,relativePath:rel};
    }
  }

  function sameFileMeta(a,b){return !!a&&!!b&&Number(a.size)===Number(b.size)&&Number(a.lastModified)===Number(b.lastModified);}

  async function buildIndex(folders,previousIndex=[]){
    const old=new Map((previousIndex||[]).map(x=>[x.relativePath,x]));
    const index=[];
    let reused=0,reindexed=0;
    for(const folder of folders||[]){
      for await(const item of walk(folder.handle)){
        if(!isScreenshotFile(item.name))continue;
        const relativePath=`${folder.relativePath}/${item.relativePath}`.replace(/\/+/g,'/');
        const file=await item.handle.getFile();
        const fp={size:Number(file.size)||0,lastModified:Number(file.lastModified)||0};
        const prior=old.get(relativePath);
        if(prior && sameFileMeta(prior,fp)){
          index.push({...prior,account:folder.account,relativePath});
          reused++;
          continue;
        }
        const meta=parseFilename(item.name,file.lastModified);
        index.push({
          account:folder.account||'',relativePath,fileName:item.name,
          size:fp.size,lastModified:fp.lastModified,
          timestamp:meta.timestamp,raidType:meta.raidType,kc:meta.kc,dateKey:meta.dateKey,filename:meta.filename
        });
        reindexed++;
      }
    }
    index.sort((a,b)=>String(a.relativePath).localeCompare(String(b.relativePath)));
    return {index,reused,reindexed,removed:Math.max(0,(previousIndex||[]).length-index.length)};
  }

  function purpleEntries(raid){return (raid.specialLootEntries||[]).filter(x=>x.kind==='purple');}
  function personalPurpleRaids(records){
    return (records||[]).filter(r=>purpleEntries(r).length && (r.specialLootInOwnName||Number(r.teamSize)===1));
  }

  function chooseForRaid(candidates,raid,used=new Set(),preferredAccount=''){
    const raidKc=Number(raid.kc)||0,raidDate=dateKeyFromMs(raid.date),raidTs=(Number(raid.date)||0)/1000;
    const scored=[];
    for(const shot of candidates||[]){
      if(used.has(shot.relativePath))continue;
      if(shot.raidType && shot.raidType!=='cox')continue;
      let score=0;const verified=[];
      if(shot.kc!==null&&shot.kc!==undefined){if(Number(shot.kc)!==raidKc)continue;score+=1000;verified.push('KC');}
      if(shot.dateKey){if(raidDate&&shot.dateKey!==raidDate)continue;score+=500;verified.push('date');}
      if(shot.raidType==='cox'){score+=250;verified.push('CoX');}
      let delta=null;
      if(shot.timestamp&&raidTs){delta=Math.abs(Number(shot.timestamp)-raidTs);if(delta<=900){score+=150;verified.push('time');}else if(delta<=7200)score+=50;}
      if(preferredAccount&&String(shot.account).toLowerCase()===String(preferredAccount).toLowerCase())score+=100;
      const strong=(verified.includes('KC')&&verified.includes('date'))||(verified.includes('KC')&&verified.includes('CoX'))||(verified.includes('date')&&verified.includes('CoX')&&verified.includes('time'));
      if(strong)scored.push({score,delta:delta===null?1e15:delta,shot,verified});
    }
    scored.sort((a,b)=>b.score-a.score||a.delta-b.delta);
    return scored[0]||null;
  }

  function scoreAccount(account,records,index){
    const shots=(index||[]).filter(x=>String(x.account).toLowerCase()===String(account).toLowerCase());
    const used=new Set();let matched=0;
    for(const raid of (records||[]).filter(r=>Number.isFinite(+r.date)&&Number.isFinite(+r.kc)).sort((a,b)=>(+a.date||0)-(+b.date||0))){
      const chosen=chooseForRaid(shots,raid,used,account);if(chosen){used.add(chosen.shot.relativePath);matched++;}
    }
    return matched;
  }

  function inferAccount(records,index){
    const accounts=[...new Set((index||[]).map(x=>x.account).filter(Boolean))];
    const soloCounts=new Map();
    for(const r of records||[]){
      if(Number(r.teamSize)!==1)continue;
      for(const e of purpleEntries(r))if((e.receiver||'').trim())soloCounts.set(e.receiver.trim(),(soloCounts.get(e.receiver.trim())||0)+1);
    }
    const byLower=new Map(accounts.map(a=>[a.toLowerCase(),a]));
    const solo=[...soloCounts.entries()].sort((a,b)=>b[1]-a[1]);
    for(const [name] of solo){const a=byLower.get(name.toLowerCase());if(a)return a;}
    let best='',bestScore=0;
    for(const account of accounts){const s=scoreAccount(account,records,index);if(s>bestScore||(s===bestScore&&s>0&&account.localeCompare(best)<0)){best=account;bestScore=s;}}
    return best;
  }

  function associationKey(raid,entryIndex){return `${raid.uniqueID||`${raid.date||0}:${raid.kc||0}`}:${entryIndex}`;}

  function attach(records,index){
    const inferredAccount=inferAccount(records,index),preferred=inferredAccount?(index||[]).filter(x=>String(x.account).toLowerCase()===inferredAccount.toLowerCase()):[];
    const used=new Set(),associations={};let personalPurples=0,matched=0;const unmatched=[];
    const ordered=(records||[]).map((r,i)=>({r,i})).sort((a,b)=>(+a.r.date||0)-(+b.r.date||0));
    for(const {r} of ordered){
      const entries=r.specialLootEntries||[];
      entries.forEach((entry,entryIndex)=>{
        if(entry.kind!=='purple')return;
        const receiver=(entry.receiver||'').trim();
        const personal=!!r.specialLootInOwnName||Number(r.teamSize)===1||(inferredAccount&&receiver.toLowerCase()===inferredAccount.toLowerCase());
        if(!personal)return;
        personalPurples++;
        let chosen=preferred.length?chooseForRaid(preferred,r,used,inferredAccount):null;
        if(!chosen)chosen=chooseForRaid(index,r,used,inferredAccount);
        if(!chosen){unmatched.push({kc:r.kc,loot:entry.name,receiver,date:r.date});return;}
        used.add(chosen.shot.relativePath);matched++;
        associations[associationKey(r,entryIndex)]={
          relativePath:chosen.shot.relativePath,fileName:chosen.shot.fileName,account:chosen.shot.account,
          deltaSeconds:Number.isFinite(chosen.delta)?Math.round(chosen.delta*10)/10:null,verifiedBy:chosen.verified
        };
      });
    }
    applyAssociations(records,associations);
    return {associations,info:{inferredAccount,screenshotsIndexed:(index||[]).length,personalPurples,screenshotsMatched:matched,unmatchedPersonalPurples:unmatched.slice(0,20)}};
  }

  function applyAssociations(records,associations={}){
    for(const r of records||[]){
      (r.specialLootEntries||[]).forEach((entry,i)=>{
        delete entry.screenshotUrl;
        entry.screenshotPath='';entry.screenshotFile='';entry.screenshotAccount='';entry.screenshotDeltaSeconds=null;entry.screenshotVerifiedBy=[];
        const a=associations[associationKey(r,i)];if(!a)return;
        entry.screenshotPath=a.relativePath||'';entry.screenshotFile=a.fileName||'';entry.screenshotAccount=a.account||'';
        entry.screenshotDeltaSeconds=Number.isFinite(+a.deltaSeconds)?+a.deltaSeconds:null;entry.screenshotVerifiedBy=a.verifiedBy||[];
      });
    }
    return records;
  }

  return Object.freeze({EXTENSIONS,isScreenshotFile,dateKeyFromMs,parseFilename,buildIndex,chooseForRaid,scoreAccount,inferAccount,associationKey,attach,applyAssociations,sameFileMeta});
});
