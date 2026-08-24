const assert=require('assert');
const fsApi=require('../js/filesystem.js');

function file(name,text='',opts={}){
  return {kind:'file',name,async getFile(){return {name,size:opts.size??text.length,lastModified:opts.lastModified??1000,async text(){return text;}};}};
}
function dir(name,children={}){
  return {
    kind:'directory',name,
    async getDirectoryHandle(n){const x=children[n];if(!x||x.kind!=='directory')throw new Error('NotFound');return x;},
    async getFileHandle(n){const x=children[n];if(!x||x.kind!=='file')throw new Error('NotFound');return x;},
    async *entries(){for(const e of Object.entries(children))yield e;}
  };
}

(async()=>{
  const log=file('raid_tracker_data.log','{"date":1}');
  const boss=dir('Boss Kills',{'CoX KC 17 2026-08-24_10-00-00.png':file('CoX KC 17 2026-08-24_10-00-00.png','x')});
  const root=dir('.runelite',{
    'raid-data-tracker':dir('raid-data-tracker',{cox:dir('cox',{'raid_tracker_data.log':log})}),
    screenshots:dir('screenshots',{YaDoons:dir('YaDoons',{'Boss Kills':boss})})
  });
  const found=await fsApi.findRaidLog(root);
  assert.equal(found.relativePath,'raid-data-tracker/cox/raid_tracker_data.log');
  assert.strictEqual(found.handle,log);

  const legacyRoot=dir('.runelite',{'raid-data tracker':dir('raid-data tracker',{cox:dir('cox',{'raid_tracker_data.log':log})})});
  assert.equal((await fsApi.findRaidLog(legacyRoot)).relativePath,'raid-data tracker/cox/raid_tracker_data.log');

  const nestedRoot=dir('.runelite',{plugins:dir('plugins',{data:dir('data',{'raid_tracker_data.log':log})})});
  assert.equal((await fsApi.findRaidLog(nestedRoot)).relativePath,'plugins/data/raid_tracker_data.log');

  const shots=await fsApi.discoverBossKillFolders(root);
  assert.equal(shots.available,true);
  assert.equal(shots.folders.length,1);
  assert.equal(shots.folders[0].account,'YaDoons');
  assert.equal(shots.folders[0].relativePath,'screenshots/YaDoons/Boss Kills');

  const raidOnly=await fsApi.discoverBossKillFolders(dir('raid-data-tracker',{cox:dir('cox',{'raid_tracker_data.log':log})}));
  assert.equal(raidOnly.available,false);
  assert.match(raidOnly.reason,/main \.runelite/i);

  const cox=dir('cox',{'raid_tracker_data.log':log});
  assert.equal((await fsApi.findRaidLog(cox)).relativePath,'raid_tracker_data.log');

  let failed=false;
  try{await fsApi.findRaidLog(dir('empty',{}));}catch(e){failed=/not found/i.test(e.message);}
  assert.equal(failed,true);
  console.log('filesystem tests passed');
})().catch(err=>{console.error(err);process.exit(1);});
