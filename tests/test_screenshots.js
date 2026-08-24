const assert=require('assert');
const shots=require('../js/screenshots.js');

function image(name,size,lastModified){return {kind:'file',name,async getFile(){return {name,size,lastModified};}};}
function dir(name,children={}){return {kind:'directory',name,async *entries(){for(const e of Object.entries(children))yield e;}};}

(async()=>{
  const parsed=shots.parseFilename('Chambers of Xeric KC 321 2026-08-24_10-30-00.png',Date.UTC(2026,7,24,14,30));
  assert.equal(parsed.raidType,'cox');
  assert.equal(parsed.kc,321);
  assert.equal(parsed.dateKey,'2026-08-24');
  assert.ok(parsed.timestamp);

  const boss=dir('Boss Kills',{
    'Chambers of Xeric KC 321 2026-08-24_10-30-00.png':image('Chambers of Xeric KC 321 2026-08-24_10-30-00.png',100,12345),
    'notes.txt':image('notes.txt',10,12345)
  });
  const folders=[{account:'Player One',handle:boss,relativePath:'screenshots/Player One/Boss Kills'}];
  const first=await shots.buildIndex(folders,[]);
  assert.equal(first.index.length,1);assert.equal(first.reindexed,1);assert.equal(first.reused,0);
  const second=await shots.buildIndex(folders,first.index);
  assert.equal(second.index.length,1);assert.equal(second.reindexed,0);assert.equal(second.reused,1);

  const raidDate=new Date(2026,7,24,10,30,20).getTime();
  const raids=[{
    uniqueID:'raid-321',date:raidDate,kc:321,teamSize:1,specialLootInOwnName:true,
    specialLootEntries:[{kind:'purple',name:'Twisted bow',receiver:'Player One'}]
  }];
  const attached=shots.attach(raids,first.index);
  assert.equal(attached.info.screenshotsMatched,1);
  assert.equal(attached.info.personalPurples,1);
  assert.equal(attached.info.inferredAccount,'Player One');
  assert.match(raids[0].specialLootEntries[0].screenshotPath,/Boss Kills/);
  assert.deepEqual(raids[0].specialLootEntries[0].screenshotVerifiedBy.includes('KC'),true);

  const cached=JSON.parse(JSON.stringify(attached.associations));
  raids[0].specialLootEntries[0].screenshotPath='';
  shots.applyAssociations(raids,cached);
  assert.match(raids[0].specialLootEntries[0].screenshotPath,/Boss Kills/);
  console.log('screenshot tests passed');
})().catch(err=>{console.error(err);process.exit(1);});
