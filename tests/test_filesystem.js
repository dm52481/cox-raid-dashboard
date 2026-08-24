const assert=require('assert');
const fsApi=require('../app/js/filesystem.js');

function file(name,text=''){
  return {kind:'file',name,async getFile(){return {name,async text(){return text;}};}};
}
function dir(name,children={}){
  return {
    kind:'directory',name,
    async getDirectoryHandle(n){const x=children[n];if(!x||x.kind!=='directory')throw new Error('NotFound');return x;},
    async getFileHandle(n){const x=children[n];if(!x||x.kind!=='file')throw new Error('NotFound');return x;}
  };
}

(async()=>{
  const log=file('raid_tracker_data.log','{"date":1}');
  const root=dir('.runelite',{'raid-data-tracker':dir('raid-data-tracker',{cox:dir('cox',{'raid_tracker_data.log':log})})});
  const found=await fsApi.findRaidLog(root);
  assert.equal(found.relativePath,'raid-data-tracker/cox/raid_tracker_data.log');
  assert.strictEqual(found.handle,log);

  const cox=dir('cox',{'raid_tracker_data.log':log});
  const direct=await fsApi.findRaidLog(cox);
  assert.equal(direct.relativePath,'raid_tracker_data.log');

  let failed=false;
  try{await fsApi.findRaidLog(dir('empty',{}));}catch(e){failed=/not found/i.test(e.message);}
  assert.equal(failed,true);
  console.log('filesystem tests passed');
})().catch(err=>{console.error(err);process.exit(1);});
