// Browser-only runtime. No local backend endpoints are required.
let BROWSER_FOLDER_SELECTION=null;
let SAVED_DIRECTORY_HANDLE=null;
let RAID_CACHE=null;
let SCREENSHOT_CACHE=null;
const SCREENSHOT_OBJECT_URLS=new Map();
let DATA=[];
const $=id=>document.getElementById(id);const state={sortKey:"date",sortDir:-1};const playerLootState={sortKey:"purples",sortDir:-1};let statsPeriod="all";let statsMode="all";let purpleReceiver="all";let roomPbTeamSize="any";
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function fmtNum(n){return Number.isFinite(+n)?Math.round(+n).toLocaleString():"—"}
function fmtGp(n){if(!Number.isFinite(+n)||+n<=0)return"—";let v=+n;if(v>=1e9)return(v/1e9).toFixed(2)+"b";if(v>=1e6)return(v/1e6).toFixed(2)+"m";if(v>=1e3)return(v/1e3).toFixed(1)+"k";return Math.round(v).toLocaleString()}
function fmtTime(s){if(!Number.isFinite(+s)||+s<0)return"—";s=Math.round(+s);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
function personalPointsPerHour(r){const sec=+r.raidTime||0,pts=+r.personalPoints||0;return sec>0?pts/(sec/3600):0}
function weightedPersonalPointsPerHour(rows){const sec=rows.reduce((s,r)=>s+(+r.raidTime||0),0),pts=rows.reduce((s,r)=>s+(+r.personalPoints||0),0);return sec>0?pts/(sec/3600):0}
function fmtDate(ms){return ms?new Date(ms).toLocaleString([],{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}):"—"}
function dateOnly(ms){const d=new Date(ms);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function refill(id,vals,label){const el=$(id),old=el.value;el.innerHTML=`<option value="">${label}</option>`;[...new Set(vals.filter(v=>v!==null&&v!==undefined&&v!==""))].sort((a,b)=>typeof a==="number"?a-b:String(a).localeCompare(String(b))).forEach(v=>el.add(new Option(id==="size"?v+" player":v,v)));if([...el.options].some(o=>o.value===old))el.value=old}
function populate(){const e=DATA.flatMap(r=>r.specialLootEntries||[]);refill("player",e.map(x=>x.receiver),"All players");refill("special",e.map(x=>x.name),"All loot");refill("size",DATA.map(r=>r.teamSize),"All sizes")}

// Canonical frontend data model. Everything below this boundary consumes Raid[]
// and does not need to know how the records were obtained. A future browser-side
// parser only needs to return objects with this same shape.
function normalizeSpecialLootEntry(raw={}){
  return {
    name:raw.name??"",
    receiver:raw.receiver??"",
    value:Number.isFinite(+raw.value)?+raw.value:0,
    kind:raw.kind??"",
    screenshotUrl:raw.screenshotUrl??"",
    screenshotPath:raw.screenshotPath??"",
    screenshotFile:raw.screenshotFile??"",
    screenshotAccount:raw.screenshotAccount??"",
    screenshotDeltaSeconds:Number.isFinite(+raw.screenshotDeltaSeconds)?+raw.screenshotDeltaSeconds:null,
    screenshotVerifiedBy:raw.screenshotVerifiedBy??""
  };
}

function normalizeLootEntry(raw={}){
  return {
    name:raw.name??"",
    quantity:Number.isFinite(+raw.quantity)?+raw.quantity:0,
    price:Number.isFinite(+raw.price)?+raw.price:0
  };
}

function normalizeRaid(raw={}){
  return {
    uniqueID:raw.uniqueID??"",
    date:Number.isFinite(+raw.date)?+raw.date:null,
    kc:Number.isFinite(+raw.kc)?+raw.kc:null,
    teamSize:Number.isFinite(+raw.teamSize)?+raw.teamSize:null,
    challengeMode:!!raw.challengeMode,
    raidTime:Number.isFinite(+raw.raidTime)?+raw.raidTime:null,
    upperTime:Number.isFinite(+raw.upperTime)?+raw.upperTime:null,
    middleTime:Number.isFinite(+raw.middleTime)?+raw.middleTime:null,
    lowerTime:Number.isFinite(+raw.lowerTime)?+raw.lowerTime:null,
    shamansTime:Number.isFinite(+raw.shamansTime)?+raw.shamansTime:null,
    vasaTime:Number.isFinite(+raw.vasaTime)?+raw.vasaTime:null,
    vanguardsTime:Number.isFinite(+raw.vanguardsTime)?+raw.vanguardsTime:null,
    mysticsTime:Number.isFinite(+raw.mysticsTime)?+raw.mysticsTime:null,
    tektonTime:Number.isFinite(+raw.tektonTime)?+raw.tektonTime:null,
    muttadilesTime:Number.isFinite(+raw.muttadilesTime)?+raw.muttadilesTime:null,
    guardiansTime:Number.isFinite(+raw.guardiansTime)?+raw.guardiansTime:null,
    vespulaTime:Number.isFinite(+raw.vespulaTime)?+raw.vespulaTime:null,
    iceDemonTime:Number.isFinite(+raw.iceDemonTime)?+raw.iceDemonTime:null,
    thievingTime:Number.isFinite(+raw.thievingTime)?+raw.thievingTime:null,
    tightropeTime:Number.isFinite(+raw.tightropeTime)?+raw.tightropeTime:null,
    crabsTime:Number.isFinite(+raw.crabsTime)?+raw.crabsTime:null,
    totalPoints:Number.isFinite(+raw.totalPoints)?+raw.totalPoints:0,
    personalPoints:Number.isFinite(+raw.personalPoints)?+raw.personalPoints:0,
    percentage:Number.isFinite(+raw.percentage)?+raw.percentage:0,
    personalDeaths:Number.isFinite(+raw.personalDeaths)?+raw.personalDeaths:0,
    specialLootInOwnName:!!raw.specialLootInOwnName,
    specialLootEntries:Array.isArray(raw.specialLootEntries)?raw.specialLootEntries.map(normalizeSpecialLootEntry):[],
    specialLootValue:Number.isFinite(+raw.specialLootValue)?+raw.specialLootValue:0,
    regularLootValue:Number.isFinite(+raw.regularLootValue)?+raw.regularLootValue:0,
    lootList:Array.isArray(raw.lootList)?raw.lootList.map(normalizeLootEntry):[]
  };
}

// Browser-only data-source boundary with IndexedDB caching.
// Unchanged logs reuse cached Raid[]; append-only logs parse only new bytes.
async function parseFullRaidFile(file){
  const text=await file.text();
  const parsed=CoxRaidParser.parseRaidLogText(text);
  return {
    raids:(parsed.records||[]).map(normalizeRaid),
    skippedLines:parsed.skippedLines??0,
    trailingNewline:/\r?\n$/.test(text)
  };
}

async function loadRaids(){
  if(!BROWSER_FOLDER_SELECTION)throw new Error("Choose or reconnect a RuneLite folder before refreshing raid data.");
  const file=await CoxFileSystem.readRaidLog(BROWSER_FOLDER_SELECTION);
  const fingerprint=CoxPersistence.fingerprintFile(file);
  const prefixSignature=await CoxPersistence.filePrefixSignature(file);
  const cached=RAID_CACHE;

  if(cached && CoxPersistence.sameFingerprint(cached.fingerprint,fingerprint)){
    return {
      raids:(cached.raids||[]).map(normalizeRaid),
      meta:{recordCount:(cached.raids||[]).length,skippedLines:cached.skippedLines||0,source:BROWSER_FOLDER_SELECTION.relativePath,cacheMode:"cached"}
    };
  }

  let raids,skippedLines,trailingNewline,cacheMode="full parse";
  if(cached && CoxPersistence.isAppendCandidate(cached.fingerprint,fingerprint,cached.trailingNewline,cached.prefixSignature===prefixSignature)){
    const appendedText=await file.slice(cached.fingerprint.size).text();
    const parsed=CoxRaidParser.parseRaidLogText(appendedText);
    const appended=(parsed.records||[]).map(normalizeRaid);
    raids=[...(cached.raids||[]).map(normalizeRaid),...appended];
    skippedLines=(cached.skippedLines||0)+(parsed.skippedLines||0);
    trailingNewline=/\r?\n$/.test(appendedText);
    cacheMode=`incremental · ${appended.length} new`;
  }else{
    const full=await parseFullRaidFile(file);
    raids=full.raids;
    skippedLines=full.skippedLines;
    trailingNewline=full.trailingNewline;
  }

  RAID_CACHE={fingerprint,prefixSignature,raids,skippedLines,trailingNewline,source:BROWSER_FOLDER_SELECTION.relativePath,directoryName:BROWSER_FOLDER_SELECTION.directoryName};
  try{await CoxPersistence.saveRaidCache(RAID_CACHE);}catch(e){console.warn('Unable to persist raid cache:',e);}
  return {raids,meta:{recordCount:raids.length,skippedLines,source:BROWSER_FOLDER_SELECTION.relativePath,cacheMode}};
}

function showBrowserSetupError(message){
  const el=$("browserSetupError");
  if(!el)return;
  el.textContent=message||"";
  el.hidden=!message;
}

async function activateDirectory(directory,{requestPermission=false}={}){
  let permission=await CoxPersistence.queryReadPermission(directory);
  if(permission!=="granted" && requestPermission)permission=await CoxPersistence.requestReadPermission(directory);
  if(permission!=="granted")return false;
  BROWSER_FOLDER_SELECTION=await CoxFileSystem.selectionFromDirectory(directory);
  SAVED_DIRECTORY_HANDLE=directory;
  try{await CoxPersistence.saveDirectoryHandle(directory);}catch(e){console.warn('Unable to remember folder:',e);}
  $("browserSetupOverlay").classList.remove("open");
  return true;
}

async function connectBrowserFolder(){
  try{
    showBrowserSetupError("");
    if(SAVED_DIRECTORY_HANDLE){
      const restored=await activateDirectory(SAVED_DIRECTORY_HANDLE,{requestPermission:true});
      if(restored){await loadData();return;}
    }
    const selection=await CoxFileSystem.chooseRaidFolder();
    BROWSER_FOLDER_SELECTION=selection;
    SAVED_DIRECTORY_HANDLE=selection.directory;
    try{await CoxPersistence.saveDirectoryHandle(selection.directory);}catch(e){console.warn('Unable to remember folder:',e);}
    $("browserSetupOverlay").classList.remove("open");
    await loadData();
  }catch(e){
    if(e && e.name==="AbortError")return;
    const message=e&&e.message?e.message:String(e);
    showBrowserSetupError(message);
    $("error").textContent=message;
    $("error").hidden=false;
  }
}

async function chooseDifferentFolder(){
  SAVED_DIRECTORY_HANDLE=null;
  BROWSER_FOLDER_SELECTION=null;
  RAID_CACHE=null;
  revokeScreenshotObjectUrls();
  SCREENSHOT_CACHE=null;
  try{await CoxPersistence.clearDirectoryHandle();await CoxPersistence.clearRaidCache();await CoxPersistence.clearScreenshotCache();}catch(e){console.warn('Unable to clear saved folder:',e);}
  await connectBrowserFolder();
}


async function refreshScreenshots(records){
  const discovery=BROWSER_FOLDER_SELECTION?await CoxFileSystem.discoverBossKillFolders(BROWSER_FOLDER_SELECTION.directory):null;
  if(BROWSER_FOLDER_SELECTION)BROWSER_FOLDER_SELECTION.screenshotDiscovery=discovery;
  if(!discovery||!discovery.available){
    CoxScreenshots.applyAssociations(records,{});
    return {available:false,reason:discovery&&discovery.reason?discovery.reason:"Screenshots unavailable. Select your main .runelite folder to enable them.",screenshotsIndexed:SCREENSHOT_CACHE?.index?.length||0,screenshotsMatched:SCREENSHOT_CACHE?.info?.screenshotsMatched||0,personalPurples:SCREENSHOT_CACHE?.info?.personalPurples||0,reused:0,reindexed:0};
  }
  const previousIndex=SCREENSHOT_CACHE&&Array.isArray(SCREENSHOT_CACHE.index)?SCREENSHOT_CACHE.index:[];
  const scanned=await CoxScreenshots.buildIndex(discovery.folders,previousIndex);
  const attached=CoxScreenshots.attach(records,scanned.index);
  SCREENSHOT_CACHE={index:scanned.index,associations:attached.associations,info:attached.info};
  try{await CoxPersistence.saveScreenshotCache(SCREENSHOT_CACHE);}catch(e){console.warn('Unable to persist screenshot cache:',e);}
  return {available:true,reason:discovery.reason||'',...attached.info,reused:scanned.reused,reindexed:scanned.reindexed,removed:scanned.removed,folders:discovery.folders.length};
}

function screenshotDiagnosticsText(info){
  if(!info)return 'Screenshots not scanned.';
  if(!info.available)return info.reason||'Screenshots unavailable. Select your main .runelite folder.';
  const account=info.inferredAccount?` · account ${info.inferredAccount}`:'';
  const scan=info.reindexed?` · ${info.reindexed} new/changed indexed`:` · screenshot index unchanged`;
  const empty=info.reason?` · ${info.reason}`:'';
  return `Screenshots: ${info.folders||0} Boss Kills folder(s) · ${info.screenshotsIndexed||0} image(s) · ${info.screenshotsMatched||0}/${info.personalPurples||0} personal purples matched${account}${scan}${empty}`;
}

function revokeScreenshotObjectUrls(){
  for(const url of SCREENSHOT_OBJECT_URLS.values())try{URL.revokeObjectURL(url);}catch(_){}
  SCREENSHOT_OBJECT_URLS.clear();
}

async function screenshotObjectUrl(relativePath){
  if(SCREENSHOT_OBJECT_URLS.has(relativePath))return SCREENSHOT_OBJECT_URLS.get(relativePath);
  if(!BROWSER_FOLDER_SELECTION){
    if(SAVED_DIRECTORY_HANDLE){
      const restored=await activateDirectory(SAVED_DIRECTORY_HANDLE,{requestPermission:true});
      if(!restored)throw new Error('Reconnect your .runelite folder to view screenshots.');
    }else throw new Error('Reconnect your .runelite folder to view screenshots.');
  }
  const file=await CoxFileSystem.getFileByRelativePath(BROWSER_FOLDER_SELECTION.directory,relativePath);
  const url=URL.createObjectURL(file);
  SCREENSHOT_OBJECT_URLS.set(relativePath,url);
  return url;
}

async function hydrateScreenshotThumbnails(){
  const imgs=[...document.querySelectorAll('img[data-shot-thumb]')];
  await Promise.all(imgs.map(async img=>{
    if(img.src)return;
    try{img.src=await screenshotObjectUrl(img.dataset.shotThumb);}catch(_){img.style.display='none';}
  }));
}

function renderDashboard(){
  populate();
  renderStats();
  render();
  queueMicrotask(()=>hydrateScreenshotThumbnails().catch(()=>{}));
}

function renderCachedData(cache){
  if(!cache || !Array.isArray(cache.raids) || !cache.raids.length)return false;
  DATA=cache.raids.map(normalizeRaid);
  if(SCREENSHOT_CACHE&&SCREENSHOT_CACHE.associations)CoxScreenshots.applyAssociations(DATA,SCREENSHOT_CACHE.associations);
  renderDashboard();
  const when=cache.savedAt?new Date(cache.savedAt).toLocaleString():"an earlier visit";
  $("source").textContent=`Cached local data · ${cache.directoryName||"RuneLite folder"}/${cache.source||"raid_tracker_data.log"}`;
  $("shotDiagnostics").textContent=`${DATA.length} cached records · saved ${when} · reconnect folder to check for new raids`;
  $("shotDiagnostics").classList.add("warn");
  $("liveText").textContent="Cached";
  $("browserSetupOverlay").classList.remove("open");
  return true;
}

async function loadData(){
  if(!BROWSER_FOLDER_SELECTION){
    if(RAID_CACHE && renderCachedData(RAID_CACHE))return;
    $("liveText").textContent="Choose folder";
    $("source").textContent="No RuneLite folder connected.";
    return;
  }
  try{
    $("liveText").textContent="Refreshing…";
    const loaded=await loadRaids();
    DATA=loaded.raids;
    const shotInfo=await refreshScreenshots(DATA);
    $("source").textContent=`Local folder · ${BROWSER_FOLDER_SELECTION.directoryName}/${loaded.meta.source}`;
    $("shotDiagnostics").textContent=`${loaded.meta.recordCount} records · ${loaded.meta.skippedLines} skipped line(s) · ${loaded.meta.cacheMode} · ${screenshotDiagnosticsText(shotInfo)}`;
    $("shotDiagnostics").classList.toggle("warn",!shotInfo.available || ((shotInfo.personalPurples||0)>0 && (shotInfo.screenshotsMatched||0)===0));
    renderDashboard();
    $("liveText").textContent="Live · updated "+new Date().toLocaleTimeString();
    $("connectBrowserFolder").textContent="Change RuneLite Folder";
    $("error").hidden=true;
  }catch(e){
    $("error").textContent=e&&e.message?e.message:String(e);
    $("error").hidden=false;
    $("liveText").textContent="Data error";
  }
}

async function initializeBrowserState(){
  if(!CoxFileSystem.supported()){
    const msg="Folder access is not supported by this browser. Use a current Chromium-based browser such as Chrome or Edge.";
    showBrowserSetupError(msg);
    $("connectBrowserFolder").disabled=true;
    $("browserSetupChoose").disabled=true;
    $("liveText").textContent="Unsupported browser";
    return;
  }

  try{
    if(CoxPersistence.supported()){
      RAID_CACHE=await CoxPersistence.getRaidCache();
      SCREENSHOT_CACHE=await CoxPersistence.getScreenshotCache();
      SAVED_DIRECTORY_HANDLE=await CoxPersistence.getDirectoryHandle();
    }
  }catch(e){console.warn('Unable to restore local persistence:',e);}

  if(SAVED_DIRECTORY_HANDLE){
    try{
      const restored=await activateDirectory(SAVED_DIRECTORY_HANDLE,{requestPermission:false});
      if(restored){await loadData();return;}
    }catch(e){console.warn('Saved folder could not be restored:',e);}
    if(RAID_CACHE)renderCachedData(RAID_CACHE);
    $("connectBrowserFolder").textContent="Reconnect RuneLite Folder";
    $("browserSetupChoose").textContent="Reconnect saved folder";
    return;
  }

  if(RAID_CACHE)renderCachedData(RAID_CACHE);
  else $("liveText").textContent="Choose folder";
}

function filtered(){const q=$("search").value.trim().toLowerCase(),p=$("player").value,sp=$("special").value,sz=$("size").value,mode=$("mode").value,from=$("dateFrom").value,to=$("dateTo").value,only=$("specialOnly").checked;
return DATA.filter(r=>{const e=r.specialLootEntries||[],hay=[r.kc,...e.flatMap(x=>[x.name,x.receiver]),...(r.lootList||[]).map(x=>x.name)].join(" ").toLowerCase();if(q&&!hay.includes(q))return false;if(p&&!e.some(x=>x.receiver===p))return false;if(sp&&!e.some(x=>x.name===sp))return false;if(sz&&String(r.teamSize)!==sz)return false;if(mode==="cm"&&!r.challengeMode)return false;if(mode==="reg"&&r.challengeMode)return false;if(only&&!e.length)return false;if(from&&dateOnly(r.date)<from)return false;if(to&&dateOnly(r.date)>to)return false;return true}).sort((a,b)=>{let av=a[state.sortKey],bv=b[state.sortKey];if(typeof av==="string"||typeof bv==="string")return String(av||"").localeCompare(String(bv||""))*state.sortDir;return((+av||0)-(+bv||0))*state.sortDir})}
function specialHtml(e){return e.length?e.map(x=>`<div class="loot-with-icon ${x.kind==="kit"?"kit":x.kind==="dust"?"dust":"purple"}">${lootIconHtml(x.name,true)}<span>${esc(x.name)}</span></div>`).join(""):'<span class="muted">—</span>'}
function receiverHtml(e){return e.length?e.map(x=>`<div>${esc(x.receiver||"—")}</div>`).join(""):'<span class="muted">—</span>'}

function isPurpleEntry(x){return x && x.kind==="purple"}

function raidHasPurple(r){
  return (r.specialLootEntries||[]).some(isPurpleEntry);
}

function raidHasPersonalPurple(r){
  return !!r.specialLootInOwnName && raidHasPurple(r);
}

function fastestRaid(teamSize, challengeMode){
  return DATA
    .filter(r=>+r.teamSize===teamSize && !!r.challengeMode===challengeMode && Number.isFinite(+r.raidTime) && +r.raidTime>0)
    .sort((a,b)=>(+a.raidTime)-(+b.raidTime))[0] || null;
}

function dryStreak(records){
  const raids=[...records].sort((a,b)=>(+a.date||0)-(+b.date||0));
  let current=0,currentPoints=0,currentStart=null;
  let best=0,bestPoints=0,bestStart=null,bestEnd=null;

  for(const r of raids){
    if(raidHasPersonalPurple(r)){
      if(current>best){
        best=current;
        bestPoints=currentPoints;
        bestStart=currentStart;
        bestEnd=r;
      }
      current=0;
      currentPoints=0;
      currentStart=null;
    }else{
      if(current===0) currentStart=r;
      current++;
      currentPoints+=(+r.personalPoints||0);
    }
  }

  // Current/open streak through the end of the log can itself be the longest.
  if(current>best){
    best=current;
    bestPoints=currentPoints;
    bestStart=currentStart;
    bestEnd=null;
  }

  return {
    count:best,
    points:bestPoints,
    start:bestStart,
    end:bestEnd,
    open:bestEnd===null && best>0
  };
}

function dryDetail(s){
  if(!s.count || !s.start) return "No dry streak recorded";
  const startDate=new Date(s.start.date).toLocaleDateString();
  if(s.open){
    const last=DATA.length?[...DATA].sort((a,b)=>(+a.date||0)-(+b.date||0)).at(-1):null;
    const endDate=last?new Date(last.date).toLocaleDateString():"current";
    return `${startDate} → ${endDate} · current/open streak`;
  }
  const endDate=s.end?new Date(s.end.date).toLocaleDateString():"—";
  return `${startDate} → ${endDate}`;
}


function playerLootStats(){
  const map=new Map();

  for(const r of DATA){
    for(const x of (r.specialLootEntries||[])){
      const player=(x.receiver||"").trim();
      if(!player) continue;

      if(!map.has(player)){
        map.set(player,{player,purples:0,kits:0,dust:0,total:0});
      }

      const row=map.get(player);
      if(x.kind==="purple") row.purples++;
      else if(x.kind==="kit") row.kits++;
      else if(x.kind==="dust") row.dust++;
      row.total++;
    }
  }

  const rows=[...map.values()];
  const key=playerLootState.sortKey;
  const dir=playerLootState.sortDir;

  rows.sort((a,b)=>{
    if(key==="player") return a.player.localeCompare(b.player)*dir;
    const diff=(+a[key]||0)-(+b[key]||0);
    return (diff!==0 ? diff : a.player.localeCompare(b.player))*dir;
  });

  return rows;
}

function renderPlayerLootStats(){
  const rows=playerLootStats();

  $("playerLootBody").innerHTML=rows.length
    ? rows.map(r=>`<tr>
        <td class="player-name" title="${esc(r.player)}">${esc(r.player)}</td>
        <td>${fmtNum(r.purples)}</td>
        <td class="kit">${fmtNum(r.kits)}</td>
        <td class="dust">${fmtNum(r.dust)}</td>
        <td>${fmtNum(r.total)}</td>
      </tr>`).join("")
    : '<tr><td colspan="5" class="muted">No named special-loot receivers found.</td></tr>';
}


function wikiIconUrl(name){
  // MediaWiki Special:Redirect/file avoids hard-coding hashed /images/ paths.
  const file=(name||"").trim().replace(/ /g,"_")+".png";
  return "https://oldschool.runescape.wiki/w/Special:Redirect/file/"+encodeURIComponent(file);
}
function lootIconHtml(name,small=false){
  const cls=small?"loot-icon small":"loot-icon";
  return `<img class="${cls}" data-wiki-icon src="${wikiIconUrl(name)}" alt="" title="${esc(name)}" loading="lazy">`;
}


function regularLootStats(records){
  const items=new Map();
  let regularValue=0;
  let purpleValue=0;

  function addItem(name,quantity,value,kind="regular"){
    name=(name||"").trim();
    if(!name) return;

    if(!items.has(name)) items.set(name,{name,quantity:0,value:0,kind});
    const agg=items.get(name);
    agg.quantity+=(+quantity||0);
    agg.value+=(+value||0);
    if(kind==="purple") agg.kind="purple";
  }

  for(const r of records){
    regularValue+=(+r.regularLootValue||0);

    for(const item of (r.lootList||[])){
      addItem(item.name,item.quantity,item.price,"regular");
    }

    for(const item of (r.specialLootEntries||[])){
      if(item.kind!=="purple") continue;
      const value=(+item.value||0);
      purpleValue+=value;
      addItem(item.name,1,value,"purple");
    }
  }

  const rows=[...items.values()].sort((a,b)=>
    b.value-a.value ||
    b.quantity-a.quantity ||
    a.name.localeCompare(b.name)
  );

  return {rows,regularValue,purpleValue,totalValue:regularValue+purpleValue};
}

function renderRegularLoot(records){
  const result=regularLootStats(records);
  $("lootGridPurpleValue").textContent=fmtGp(result.purpleValue);
  $("lootGridRegularValue").textContent=fmtGp(result.regularValue);
  $("lootGridTotalValue").textContent=fmtGp(result.totalValue);

  $("regularLootGrid").innerHTML=result.rows.length
    ? result.rows.map(item=>{
        const title=`${item.name}\n${fmtNum(item.quantity)} received\n${fmtGp(item.value)} total value`;
        return `<div class="regular-loot-item ${item.kind==="purple"?"purple-loot-item":""}" title="${esc(title)}">
          <div class="regular-loot-qty ${item.kind==="purple"?"purple-loot-qty":""}">${fmtNum(item.quantity)}</div>
          <img class="regular-loot-icon" data-wiki-icon src="${wikiIconUrl(item.name)}" alt="${esc(item.name)}" loading="lazy">
        </div>`;
      }).join("")
    : '<div class="regular-loot-empty">No loot in this Stats period.</div>';
}

function screenshotCell(x){
  if(!x || !x.screenshotPath) return '<span class="shot-none">—</span>';
  const title=x.screenshotFile?`View ${esc(x.screenshotFile)}`:"View screenshot";
  return `<button type="button" class="shot-btn" data-shot-path="${esc(x.screenshotPath)}" data-shot-title="${title}"><img class="shot-thumb" data-shot-thumb="${esc(x.screenshotPath)}" alt="" loading="lazy"><span>View</span></button>`;
}
async function openScreenshot(path,title){
  const url=await screenshotObjectUrl(path);
  $("shotImage").src=url;
  $("shotCaption").textContent=title||"RuneLite Boss Kills screenshot";
  $("shotModal").classList.add("open");
  $("shotModal").setAttribute("aria-hidden","false");
}
function closeScreenshot(){
  $("shotModal").classList.remove("open");
  $("shotModal").setAttribute("aria-hidden","true");
  $("shotImage").removeAttribute("src");
}


const PURPLE_WEIGHT_CHANGE_DATE = new Date(2026,7,12,0,0,0,0).getTime();

const PURPLE_WEIGHTS = {
  old: {
    total:69,
    items:{
      "Ancestral hat":3,
      "Ancestral robe bottom":3,
      "Ancestral robe top":3,
      "Arcane prayer scroll":20,
      "Dexterous prayer scroll":20,
      "Dinh's bulwark":3,
      "Dragon claws":3,
      "Dragon hunter crossbow":4,
      "Elder maul":2,
      "Kodai insignia":2,
      "Twisted bow":2,
      "Twisted buckler":4
    }
  },
  regular: {
    total:60,
    items:{
      "Ancestral hat":4,
      "Ancestral robe bottom":4,
      "Ancestral robe top":4,
      "Arcane prayer scroll":14,
      "Dexterous prayer scroll":14,
      "Dinh's bulwark":3,
      "Dragon claws":3,
      "Dragon hunter crossbow":4,
      "Elder maul":2,
      "Kodai insignia":2,
      "Twisted bow":2,
      "Twisted buckler":4
    }
  },
  cm: {
    total:56,
    items:{
      "Ancestral hat":4,
      "Ancestral robe bottom":4,
      "Ancestral robe top":4,
      "Arcane prayer scroll":12,
      "Dexterous prayer scroll":12,
      "Dinh's bulwark":3,
      "Dragon claws":3,
      "Dragon hunter crossbow":4,
      "Elder maul":2,
      "Kodai insignia":2,
      "Twisted bow":2,
      "Twisted buckler":4
    }
  }
};

function purpleWeightSetForRaid(r){
  const raidDate=+r.date||0;
  if(raidDate<PURPLE_WEIGHT_CHANGE_DATE) return PURPLE_WEIGHTS.old;
  return r.challengeMode ? PURPLE_WEIGHTS.cm : PURPLE_WEIGHTS.regular;
}

function canonicalPurpleName(name){
  const n=(name||"").trim().toLowerCase();
  const aliases={
    "ancestral hat":"Ancestral hat",
    "ancestral robe bottoms":"Ancestral robe bottom",
    "ancestral robe bottom":"Ancestral robe bottom",
    "ancestral robe top":"Ancestral robe top",
    "arcane prayer scroll":"Arcane prayer scroll",
    "dexterous prayer scroll":"Dexterous prayer scroll",
    "dinh's bulwark":"Dinh's bulwark",
    "dragon claws":"Dragon claws",
    "dragon hunter crossbow":"Dragon hunter crossbow",
    "elder maul":"Elder maul",
    "kodai insignia":"Kodai insignia",
    "twisted bow":"Twisted bow",
    "twisted buckler":"Twisted buckler"
  };
  return aliases[n]||name;
}

function expectedPurpleDistribution(records,receiverFilter="all"){
  const expected=new Map();
  const received=new Map();

  // Start all known uniques at zero so the table is stable even when none dropped.
  for(const item of Object.keys(PURPLE_WEIGHTS.old.items)){
    expected.set(item,0);
    received.set(item,0);
  }

  for(const r of records){
    const purpleEvents=(r.specialLootEntries||[]).filter(x=>{
      if(!isPurpleEntry(x)) return false;
      if(receiverFilter==="all") return true;
      return ((x.receiver||"Unknown").trim()||"Unknown")===receiverFilter;
    });
    if(!purpleEvents.length) continue;

    const weights=purpleWeightSetForRaid(r);

    for(const event of purpleEvents){
      // Every observed purple is one draw from the unique weighting table.
      for(const [item,weight] of Object.entries(weights.items)){
        expected.set(item,(expected.get(item)||0)+(weight/weights.total));
      }

      const item=canonicalPurpleName(event.name);
      if(received.has(item)){
        received.set(item,(received.get(item)||0)+1);
      }
    }
  }

  return [...expected.keys()].map(item=>({
    item,
    received:received.get(item)||0,
    expected:expected.get(item)||0
  }));
}


function purpleReceivers(records){
  const names=new Set();
  for(const r of records){
    for(const x of (r.specialLootEntries||[])){
      if(isPurpleEntry(x)){
        names.add((x.receiver||"Unknown").trim()||"Unknown");
      }
    }
  }
  return [...names].sort((a,b)=>a.localeCompare(b));
}

function renderPurpleReceiverFilter(records){
  const receivers=purpleReceivers(records);

  if(purpleReceiver!=="all" && !receivers.includes(purpleReceiver)){
    purpleReceiver="all";
  }

  const select=$("purpleReceiverSelect");
  select.innerHTML=[
    '<option value="all">All receivers</option>',
    ...receivers.map(name=>`<option value="${esc(name)}">${esc(name)}</option>`)
  ].join("");

  select.value=purpleReceiver;
}


function dryBeforePurpleMap(records){
  const out=new Map();
  let raids=0,points=0;
  for(const r of [...records].sort((a,b)=>(+a.date||0)-(+b.date||0))){
    if(raidHasPersonalPurple(r)){
      out.set(r,{raids,points});
      raids=0;points=0;
    }else{
      raids++;
      points+=(+r.personalPoints||0);
    }
  }
  return out;
}

const ROOM_PB_DEFS=[
  {key:"upperTime",label:"Upper",level:true,glyph:"U"},
  {key:"middleTime",label:"Middle",level:true,glyph:"M"},
  {key:"lowerTime",label:"Lower",level:true,glyph:"L"},
  {key:"tektonTime",label:"Tekton",icon:"Tekton"},
  {key:"crabsTime",label:"Crabs",icon:"Jewelled Crab"},
  {key:"iceDemonTime",label:"Ice Demon",icon:"Ice demon"},
  {key:"shamansTime",label:"Shamans",icon:"Lizardman shaman"},
  {key:"vanguardsTime",label:"Vanguards",icon:"Vanguard"},
  {key:"thievingTime",label:"Thieving",icon:"Cavern grub"},
  {key:"vespulaTime",label:"Vespula",icon:"Vespula"},
  {key:"mysticsTime",label:"Mystics",icon:"Skeletal Mystic"},
  {key:"tightropeTime",label:"Tightrope",icon:"Keystone crystal"},
  {key:"guardiansTime",label:"Guardians",icon:"Guardian (Chambers of Xeric)"},
  {key:"vasaTime",label:"Vasa",icon:"Vasa Nistirio"},
  {key:"muttadilesTime",label:"Muttadiles",icon:"Muttadile"}
];
function roomPbIcon(def){
  if(def.level)return `<span class="room-pb-level-icon" aria-hidden="true">${def.glyph}</span>`;
  return `<span class="room-pb-icon-wrap"><img class="room-pb-icon" data-wiki-icon src="${wikiIconUrl(def.icon)}" alt="" title="${esc(def.label)}" loading="lazy"><span class="room-pb-icon-fallback" aria-hidden="true">${esc(def.label.slice(0,1))}</span></span>`;
}
function renderRoomPbs(baseRows){
  const rows=roomPbTeamSize==="any"?baseRows:baseRows.filter(r=>+r.teamSize===+roomPbTeamSize);
  const modeLabel=statsMode==="cm"?"CM":statsMode==="reg"?"Regular":"All";
  const teamLabel=roomPbTeamSize==="any"?"Any size":`${roomPbTeamSize}-man`;
  $("roomPbContext").textContent=`${modeLabel} · ${teamLabel}`;
  $("roomPbGrid").innerHTML=ROOM_PB_DEFS.map(def=>{
    const valid=rows.filter(r=>Number.isFinite(+r[def.key])&&+r[def.key]>0);
    const best=valid.length?[...valid].sort((a,b)=>+a[def.key]-+b[def.key])[0]:null;
    const detail=best?`KC ${fmtNum(best.kc)} · ${fmtNum(best.teamSize)}-man${statsMode==="all"?` · ${best.challengeMode?"CM":"Reg"}`:""}`:"No recorded time";
    return `<div class="room-pb-item">${roomPbIcon(def)}<div class="room-pb-copy"><div class="room-pb-name">${esc(def.label)}</div><div class="room-pb-time">${best?fmtTime(best[def.key]):"—"}</div><div class="stat-sub">${detail}</div></div></div>`;
  }).join("");
}

function renderStats(){
  const rows=statsRows();

  const timed=rows.filter(r=>+r.raidTime>0);
  const fastest=timed.length?[...timed].sort((a,b)=>+a.raidTime-+b.raidTime)[0]:null;
  const highPts=rows.length?[...rows].sort((a,b)=>(+b.personalPoints||0)-(+a.personalPoints||0))[0]:null;
  const highPph=timed.length?[...timed].sort((a,b)=>personalPointsPerHour(b)-personalPointsPerHour(a))[0]:null;
  const timedCm=timed.filter(r=>!!r.challengeMode);
  const fastestCm=timedCm.length?[...timedCm].sort((a,b)=>+a.raidTime-+b.raidTime)[0]:null;
  const highTeamPts=rows.length?[...rows].sort((a,b)=>(+b.totalPoints||0)-(+a.totalPoints||0))[0]:null;
  const pbDetail=r=>r?`KC ${fmtNum(r.kc)} · ${r.teamSize}-man · ${r.challengeMode?"CM":"Reg"}`:"—";

  $("pbFastest").textContent=fastest?fmtTime(fastest.raidTime):"—";
  $("pbFastestDetail").textContent=pbDetail(fastest);
  $("pbPoints").textContent=highPts?fmtNum(highPts.personalPoints):"—";
  $("pbPointsDetail").textContent=pbDetail(highPts);
  $("pbPph").textContent=highPph?fmtNum(personalPointsPerHour(highPph)):"—";
  $("pbPphDetail").textContent=pbDetail(highPph);
  $("pbFastestCm").textContent=fastestCm?fmtTime(fastestCm.raidTime):"—";
  $("pbFastestCmDetail").textContent=pbDetail(fastestCm);
  $("pbTeamPoints").textContent=highTeamPts?fmtNum(highTeamPts.totalPoints):"—";
  $("pbTeamPointsDetail").textContent=pbDetail(highTeamPts);
  renderRoomPbs(rows);

  const pp=rows.reduce((s,r)=>s+(+r.personalPoints||0),0);
  const tp=rows.reduce((s,r)=>s+(+r.totalPoints||0),0);
  const ap=rows.filter(raidHasPersonalPurple).length;
  const ao=rows.reduce((s,r)=>s+(r.specialLootEntries||[]).filter(isPurpleEntry).length,0);
  const ep=pp/860000,eo=tp/860000;

  const personalDelta=ap-ep,overallDelta=ao-eo;
  $("luckPersonal").textContent=`${ap} purple${ap===1?"":"s"}`;
  $("luckPersonalDetail").innerHTML=`${ep.toFixed(2)} expected · <span class="${personalDelta>=0?"ahead":"behind"}">${personalDelta>=0?"+":""}${personalDelta.toFixed(2)} ${personalDelta>=0?"ahead":"behind"}</span>`;
  $("luckPersonalPoints").textContent=`${fmtNum(pp)} personal points · ${ep?`${(ap/ep*100).toFixed(0)}% expected`:"—"}`;
  $("luckOverall").textContent=`${ao} purple${ao===1?"":"s"}`;
  $("luckOverallDetail").innerHTML=`${eo.toFixed(2)} expected · <span class="${overallDelta>=0?"ahead":"behind"}">${overallDelta>=0?"+":""}${overallDelta.toFixed(2)} ${overallDelta>=0?"ahead":"behind"}</span>`;
  $("luckOverallPoints").textContent=`${fmtNum(tp)} overall points · ${eo?`${(ao/eo*100).toFixed(0)}% expected`:"—"}`;

  const cd=currentDry(rows);
  $("currentDryOverallRaids").textContent=`${fmtNum(cd.raids)} raids`;
  $("currentDryOverallPersonal").textContent=fmtNum(cd.personalPoints);
  $("currentDryOverallTeam").textContent=fmtNum(cd.teamPoints);

  $("currentDryNonSoloRaids").textContent=`${fmtNum(cd.nonSoloRaids)} raids`;
  $("currentDryNonSoloPersonal").textContent=fmtNum(cd.nonSoloPersonalPoints);
  $("currentDryNonSoloTeam").textContent=fmtNum(cd.nonSoloTeamPoints);

  $("currentDrySoloRaids").textContent=`${fmtNum(cd.soloRaids)} raids`;
  $("currentDrySoloPersonal").textContent=fmtNum(cd.soloPersonalPoints);

  const ld=longestPointsDry(rows);
  $("pointsDryOverallRaids").textContent=`${fmtNum(ld.raids)} raids`;
  $("pointsDryOverallPersonal").textContent=fmtNum(ld.personalPoints);
  $("pointsDryOverallTeam").textContent=fmtNum(ld.teamPoints);

  $("pointsDryNonSoloRaids").textContent=`${fmtNum(ld.nonSoloRaids)} raids`;
  $("pointsDryNonSoloPersonal").textContent=fmtNum(ld.nonSoloPersonalPoints);
  $("pointsDryNonSoloTeam").textContent=fmtNum(ld.nonSoloTeamPoints);

  $("pointsDrySoloRaids").textContent=`${fmtNum(ld.soloRaids)} raids`;
  $("pointsDrySoloPersonal").textContent=fmtNum(ld.soloPersonalPoints);

  const teamPerformanceGroups=[
    {label:"Any size",records:rows},
    ...[1,2,3,4,5].map(size=>({label:String(size),records:rows.filter(r=>+r.teamSize===size)}))
  ];
  $("teamPerfBody").innerHTML=teamPerformanceGroups.map(({label,records:s})=>{
    if(!s.length)return `<tr><td>${label}</td><td>0</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>0</td><td>—</td></tr>`;
    const at=s.reduce((x,r)=>x+(+r.raidTime||0),0)/s.length;
    const avgOverall=s.reduce((x,r)=>x+(+r.totalPoints||0),0)/s.length;
    const av=s.reduce((x,r)=>x+(+r.personalPoints||0),0)/s.length;
    const pph=weightedPersonalPointsPerHour(s);
    const avgPct=s.reduce((x,r)=>x+(+r.percentage||0),0)/s.length;
    const p=s.reduce((x,r)=>x+(r.specialLootEntries||[]).filter(isPurpleEntry).length,0);
    const overallPoints=s.reduce((x,r)=>x+(+r.totalPoints||0),0);
    const expected=overallPoints/860000;
    const purpleDelta=p-expected;
    const purpleDeltaText=`${purpleDelta>=0?"+":""}${purpleDelta.toFixed(2)}`;
    return `<tr><td>${label}</td><td>${s.length}</td><td>${fmtTime(at)}</td><td>${fmtNum(avgOverall)}</td><td>${fmtNum(av)}</td><td>${fmtNum(pph)}</td><td>${avgPct.toFixed(1)}%</td><td>${p}</td><td class="${purpleDelta>=0?"ahead":"behind"}">${purpleDeltaText}</td></tr>`;
  }).join("");


  const dm=new Map();
  for(const r of rows)for(const x of(r.specialLootEntries||[]))if(isPurpleEntry(x))dm.set(x.name,(dm.get(x.name)||0)+1);

  renderPurpleReceiverFilter(rows);
  const purpleDist=expectedPurpleDistribution(rows,purpleReceiver);
  $("purpleDistribution").innerHTML=purpleDist.map(v=>{
    const delta=v.received-v.expected;
    return `<tr>
      <td><span class="purple-dist-item"><img class="purple-dist-icon" data-wiki-icon src="${wikiIconUrl(v.item)}" alt="${esc(v.item)}" loading="lazy"><span>${esc(v.item)}</span></span></td>
      <td>${v.received}</td>
      <td>${v.expected.toFixed(2)}</td>
      <td class="${delta>=0?"ahead":"behind"}">${delta>=0?"+":""}${delta.toFixed(2)}</td>
    </tr>`;
  }).join("")||'<tr><td colspan="4" class="muted">No purples for this receiver in the selected period.</td></tr>';

  const dryBefore=dryBeforePurpleMap(rows);
  const hist=[];
  for(const r of rows)for(const x of(r.specialLootEntries||[]))if(isPurpleEntry(x))hist.push({r,x});
  hist.sort((a,b)=>(+b.r.date||0)-(+a.r.date||0));
  $("purpleHistoryBody").innerHTML=hist.length?hist.map(({r,x})=>`<tr>
    <td>${fmtDate(r.date)}</td>
    <td class="history-loot-icon">${lootIconHtml(x.name,false)}</td>
    <td>${r.specialLootInOwnName?`<span class="own-drop-badge">${esc(x.receiver||"Unknown")}</span>`:esc(x.receiver||"Unknown")}</td>
    <td class="num">${fmtNum(r.kc)}</td>
    <td class="num">${fmtNum(r.teamSize)}</td>
    <td>${r.challengeMode?"CM":"Reg"}</td>
    <td class="num">${fmtNum(r.personalPoints)}</td>
    <td>${r.specialLootInOwnName && dryBefore.has(r)?`${fmtNum(dryBefore.get(r).raids)} raids / ${fmtNum(dryBefore.get(r).points)} pts`:"—"}</td>
    <td>${screenshotCell(x)}</td>
  </tr>`).join(""):'<tr><td colspan="9" class="muted">No purples in this period.</td></tr>';

  const pm=new Map();
  for(const r of rows)for(const x of(r.specialLootEntries||[])){
    const p=(x.receiver||"").trim();if(!p)continue;
    if(!pm.has(p))pm.set(p,{player:p,purples:0,kits:0,dust:0,total:0});
    const v=pm.get(p);if(x.kind==="purple")v.purples++;else if(x.kind==="kit")v.kits++;else if(x.kind==="dust")v.dust++;v.total++;
  }
  const pv=[...pm.values()].sort((a,b)=>b.purples-a.purples||a.player.localeCompare(b.player));
  $("playerLootBody").innerHTML=pv.map(v=>`<tr><td>${esc(v.player)}</td><td>${v.purples}</td><td class="kit">${v.kits}</td><td class="dust">${v.dust}</td><td>${v.total}</td></tr>`).join("")||'<tr><td colspan="5" class="muted">No named receivers.</td></tr>';

  renderRegularLoot(rows);
}


function statsRows(){
  let rows=[...DATA].sort((a,b)=>(+a.date||0)-(+b.date||0));

  if(statsMode==="cm") rows=rows.filter(r=>!!r.challengeMode);
  else if(statsMode==="reg") rows=rows.filter(r=>!r.challengeMode);

  if(statsPeriod==="all") return rows;

  if(statsPeriod==="customRaids"){
    const n=Math.max(1,parseInt($("statsRaidCount").value,10)||1);
    return rows.slice(-n);
  }

  if(statsPeriod==="customDates"){
    const from=$("statsDateFrom").value;
    const to=$("statsDateTo").value;
    const fromMs=from?new Date(from+"T00:00:00").getTime():null;
    const toMs=to?new Date(to+"T23:59:59.999").getTime():null;
    return rows.filter(r=>{
      const d=+r.date||0;
      return (fromMs===null||d>=fromMs)&&(toMs===null||d<=toMs);
    });
  }

  const latest=rows.length?Math.max(...rows.map(r=>+r.date||0)):Date.now();
  const d=new Date(latest);
  if(statsPeriod==="1m") d.setMonth(d.getMonth()-1);
  if(statsPeriod==="3m") d.setMonth(d.getMonth()-3);
  if(statsPeriod==="6m") d.setMonth(d.getMonth()-6);
  if(statsPeriod==="12m") d.setMonth(d.getMonth()-12);
  return rows.filter(r=>(+r.date||0)>=d.getTime());
}
function summarizeDryRows(records){
  const nonSolo=records.filter(r=>(+r.teamSize||0)!==1);
  const solo=records.filter(r=>(+r.teamSize||0)===1);
  const sum=(rows,key)=>rows.reduce((s,r)=>s+(+r[key]||0),0);

  return {
    raids:records.length,
    personalPoints:sum(records,"personalPoints"),
    teamPoints:sum(records,"totalPoints"),

    nonSoloRaids:nonSolo.length,
    nonSoloPersonalPoints:sum(nonSolo,"personalPoints"),
    nonSoloTeamPoints:sum(nonSolo,"totalPoints"),

    soloRaids:solo.length,
    soloPersonalPoints:sum(solo,"personalPoints")
  };
}

function currentDry(records){
  const rows=[...records].sort((a,b)=>(+a.date||0)-(+b.date||0));
  const dry=[];

  for(let i=rows.length-1;i>=0;i--){
    if(raidHasPersonalPurple(rows[i])) break;
    dry.unshift(rows[i]);
  }

  return summarizeDryRows(dry);
}

function longestPointsDry(records){
  const rows=[...records].sort((a,b)=>(+a.date||0)-(+b.date||0));
  let current=[];
  let best=[];
  let currentPersonal=0;
  let bestPersonal=-1;

  const considerCurrent=()=>{
    if(currentPersonal>bestPersonal){
      best=[...current];
      bestPersonal=currentPersonal;
    }
  };

  for(const r of rows){
    if(raidHasPersonalPurple(r)){
      considerCurrent();
      current=[];
      currentPersonal=0;
    }else{
      current.push(r);
      currentPersonal+=(+r.personalPoints||0);
    }
  }

  considerCurrent();
  return summarizeDryRows(best);
}
function render(){const rows=filtered();$("body").innerHTML=rows.map(r=>{const e=r.specialLootEntries||[],loot=(r.lootList||[]).length?r.lootList.map(x=>`<div>${esc(x.name)} × ${fmtNum(x.quantity)} <span class="muted">(${fmtGp(x.price)})</span></div>`).join(""):'<span class="muted">—</span>';return `<tr><td class="col-date">${fmtDate(r.date)}</td><td class="col-kc num">${fmtNum(r.kc)}</td><td class="col-teamSize num">${fmtNum(r.teamSize)}</td><td class="col-mode"><span class="pill">${r.challengeMode?"CM":"Reg"}</span></td><td class="col-raidTime num">${fmtTime(r.raidTime)}</td><td class="col-totalPoints num">${fmtNum(r.totalPoints)}</td><td class="col-personalPoints num">${fmtNum(r.personalPoints)}</td><td class="col-pph num hidden-col">${fmtNum(personalPointsPerHour(r))}</td><td class="col-percentage num">${Number.isFinite(+r.percentage)?(+r.percentage).toFixed(1)+"%":"—"}</td><td class="col-specialLoot specials">${specialHtml(e)}</td><td class="col-receiver specials receiver" title="${esc((e||[]).map(x=>x.receiver||'').join('; '))}">${receiverHtml(e)}</td><td class="col-specialValue num">${fmtGp(r.specialLootValue)}</td><td class="col-regularValue num">${fmtGp(r.regularLootValue)}</td><td class="col-loot loot">${loot}</td></tr>`}).join("");
const purples=rows.reduce((s,r)=>s+(r.specialLootEntries||[]).filter(x=>x.kind==="purple").length,0),
kits=rows.reduce((s,r)=>s+(r.specialLootEntries||[]).filter(x=>x.kind==="kit").length,0),
dusts=rows.reduce((s,r)=>s+(r.specialLootEntries||[]).filter(x=>x.kind==="dust").length,0),
purpleLoot=rows.reduce((s,r)=>s+(r.specialLootEntries||[]).filter(x=>x.kind==="purple").reduce((a,x)=>a+(+x.value||0),0),0),
regularLoot=rows.reduce((s,r)=>s+(+r.regularLootValue||0),0),
totalLoot=purpleLoot+regularLoot;
$("mRaids").textContent=rows.length.toLocaleString();
$("mPurples").textContent=purples.toLocaleString();
$("mKits").textContent=kits.toLocaleString();
$("mDust").textContent=dusts.toLocaleString();
$("mTotalLootValue").textContent=fmtGp(totalLoot);
$("status").textContent=`Showing ${rows.length.toLocaleString()} of ${DATA.length.toLocaleString()} raids`}
document.querySelectorAll(".filters input,.filters select").forEach(el=>el.addEventListener("input",render));
document.querySelectorAll("th[data-key]").forEach(th=>th.addEventListener("click",()=>{const k=th.dataset.key;if(state.sortKey===k)state.sortDir*=-1;else{state.sortKey=k;state.sortDir=(k==="date"||k==="kc")?-1:1}render()}));

document.querySelectorAll("[data-player-sort]").forEach(th=>th.addEventListener("click",()=>{
  const key=th.dataset.playerSort;
  if(playerLootState.sortKey===key) playerLootState.sortDir*=-1;
  else{
    playerLootState.sortKey=key;
    playerLootState.sortDir=key==="player"?1:-1;
  }
  renderPlayerLootStats();
}));

document.querySelectorAll("[data-room-pb-team]").forEach(btn=>btn.addEventListener("click",()=>{
  roomPbTeamSize=btn.dataset.roomPbTeam;
  document.querySelectorAll("[data-room-pb-team]").forEach(b=>b.classList.toggle("active",b===btn));
  renderStats();
}));

document.querySelectorAll("[data-stats-mode]").forEach(btn=>btn.addEventListener("click",()=>{
  statsMode=btn.dataset.statsMode;
  document.querySelectorAll("[data-stats-mode]").forEach(b=>b.classList.toggle("active",b===btn));
  renderStats();
}));

function updateStatsPeriodControls(){
  $("customDatesPanel").hidden=statsPeriod!=="customDates";
  $("customRaidsPanel").hidden=statsPeriod!=="customRaids";
}
document.querySelectorAll("[data-period]").forEach(btn=>btn.addEventListener("click",()=>{
  statsPeriod=btn.dataset.period;
  document.querySelectorAll("[data-period]").forEach(b=>b.classList.toggle("active",b===btn));
  updateStatsPeriodControls();
  renderStats();
}));
["statsDateFrom","statsDateTo","statsRaidCount"].forEach(id=>$(id).addEventListener("input",()=>{if(statsPeriod==="customDates"||statsPeriod==="customRaids")renderStats()}));


document.addEventListener("error",e=>{
  const img=e.target;
  if(img instanceof HTMLImageElement && img.hasAttribute("data-wiki-icon")){
    img.classList.add("icon-load-failed");
  }
},true);

document.addEventListener("click",e=>{
  const btn=e.target.closest("[data-shot-path]");
  if(btn){
    openScreenshot(btn.dataset.shotPath,btn.dataset.shotTitle||"").catch(err=>{
      $("error").textContent=err&&err.message?err.message:String(err);$("error").hidden=false;
    });
    return;
  }
  if(e.target===$("shotModal")) closeScreenshot();
});
$("shotClose").onclick=closeScreenshot;
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeScreenshot()});
new MutationObserver(()=>hydrateScreenshotThumbnails().catch(()=>{})).observe($("purpleHistoryBody"),{childList:true,subtree:true});


$("columnsBtn").onclick=e=>{e.stopPropagation();$("columnMenu").classList.toggle("open")};
function applyColumnVisibility(cb){
  document.querySelectorAll(".col-"+cb.dataset.colToggle).forEach(el=>el.classList.toggle("hidden-col",!cb.checked));
}
document.querySelectorAll("[data-col-toggle]").forEach(cb=>{
  applyColumnVisibility(cb);
  cb.addEventListener("change",()=>applyColumnVisibility(cb));
});
document.addEventListener("click",e=>{if(!e.target.closest(".column-toggle"))$("columnMenu").classList.remove("open")});

$("purpleReceiverSelect").addEventListener("change",()=>{
  purpleReceiver=$("purpleReceiverSelect").value;
  renderStats();
});
$("refresh").onclick=async()=>{
  if(!BROWSER_FOLDER_SELECTION && SAVED_DIRECTORY_HANDLE){
    const restored=await activateDirectory(SAVED_DIRECTORY_HANDLE,{requestPermission:true});
    if(restored)return loadData();
  }
  return loadData();
};
$("connectBrowserFolder").onclick=()=>BROWSER_FOLDER_SELECTION?chooseDifferentFolder():connectBrowserFolder();
$("browserSetupChoose").onclick=connectBrowserFolder;
initializeBrowserState();
$("reset").onclick=()=>{document.querySelectorAll(".filters input").forEach(el=>{if(el.type==="checkbox")el.checked=false;else el.value=""});document.querySelectorAll(".filters select").forEach(el=>el.value="");render()};
$("csv").onclick=()=>{const rows=filtered(),head=["Date","KC","Team Size","Mode","Raid Time Seconds","Team Points","Personal Points","Personal Points/Hour","Personal %","Special Loot","Receiver","Special Value","Regular Value","Regular Loot"];const csv=[head,...rows.map(r=>[new Date(r.date).toISOString(),r.kc,r.teamSize,r.challengeMode?"CM":"Reg",r.raidTime,r.totalPoints,r.personalPoints,Math.round(personalPointsPerHour(r)),r.percentage,(r.specialLootEntries||[]).map(x=>x.name).join("; "),(r.specialLootEntries||[]).map(x=>x.receiver).join("; "),r.specialLootValue,r.regularLootValue,(r.lootList||[]).map(x=>`${x.name} x${x.quantity}`).join("; ")])].map(row=>row.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="filtered_cox_raids.csv";a.click();URL.revokeObjectURL(u)}
