(function(root, factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  if(root) root.CoxRaidParser=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  const PURPLE_ITEMS=new Set([
    'Dexterous prayer scroll','Arcane prayer scroll','Dragon sword',"Dinh's bulwark",
    'Dragon hunter crossbow','Twisted buckler','Ancestral hat','Ancestral robe top',
    'Ancestral robe bottom','Dragon claws','Elder maul','Kodai insignia','Twisted bow'
  ]);
  const KIT_NAME='Twisted ancestral colour kit';
  const DUST_NAME='Metamorphic Dust';

  function cleanReceiver(value){
    return String(value??'').replace(/\uFFFD/g,' ').replace(/  /g,' ').trim();
  }

  function positiveNumber(value){
    return typeof value==='number' && Number.isFinite(value) && value>0 ? value : 0;
  }

  function parseRaidRecord(raw={}){
    const specialEntries=[];
    const regularLoot=[];
    let regularValue=0;

    const specialField=String(raw.specialLoot??'').trim();
    const specialReceiver=cleanReceiver(raw.specialLootReceiver);
    const kitReceiver=cleanReceiver(raw.kitReceiver);
    const dustReceiver=cleanReceiver(raw.dustReceiver);
    const specialValueField=positiveNumber(raw.specialLootValue);
    const foundSpecialNames=new Set();

    for(const item of (Array.isArray(raw.lootList)?raw.lootList:[])){
      const name=String(item?.name??'');
      const quantity=item?.quantity??0;
      const price=positiveNumber(item?.price);

      if(PURPLE_ITEMS.has(name)){
        specialEntries.push({
          name,
          receiver:specialReceiver,
          value:(specialField===name && specialValueField)?specialValueField:price,
          kind:'purple'
        });
        foundSpecialNames.add(name);
        continue;
      }

      if(name===KIT_NAME){
        specialEntries.push({name:KIT_NAME,receiver:kitReceiver,value:price,kind:'kit'});
        foundSpecialNames.add(name);
        continue;
      }

      if(name.toLowerCase()===DUST_NAME.toLowerCase()){
        specialEntries.push({name:DUST_NAME,receiver:dustReceiver,value:price,kind:'dust'});
        foundSpecialNames.add(name);
        continue;
      }

      regularLoot.push({name,quantity,price});
      regularValue+=price;
    }

    if(specialField && !foundSpecialNames.has(specialField)){
      specialEntries.unshift({
        name:specialField,
        receiver:specialReceiver,
        value:specialValueField,
        kind:'purple'
      });
    }

    if(kitReceiver && !specialEntries.some(x=>x.kind==='kit')){
      specialEntries.push({name:KIT_NAME,receiver:kitReceiver,value:0,kind:'kit'});
    }

    if(dustReceiver && !specialEntries.some(x=>x.kind==='dust')){
      specialEntries.push({name:DUST_NAME,receiver:dustReceiver,value:0,kind:'dust'});
    }

    return {
      date:raw.date??null,
      kc:raw.completionCount??null,
      teamSize:raw.teamSize??null,
      challengeMode:!!raw.challengeMode,
      raidTime:raw.raidTime??null,
      upperTime:raw.upperTime??null,
      middleTime:raw.middleTime??null,
      lowerTime:raw.lowerTime??null,
      shamansTime:raw.shamansTime??null,
      vasaTime:raw.vasaTime??null,
      vanguardsTime:raw.vanguardsTime??null,
      mysticsTime:raw.mysticsTime??null,
      tektonTime:raw.tektonTime??null,
      muttadilesTime:raw.muttadilesTime??null,
      guardiansTime:raw.guardiansTime??null,
      vespulaTime:raw.vespulaTime??null,
      iceDemonTime:raw.iceDemonTime??null,
      thievingTime:raw.thievingTime??null,
      tightropeTime:raw.tightropeTime??null,
      crabsTime:raw.crabsTime??null,
      totalPoints:raw.totalPoints??null,
      personalPoints:raw.personalPoints??null,
      percentage:raw.percentage??null,
      personalDeaths:raw.personalDeathCount??null,
      specialLootInOwnName:!!raw.specialLootInOwnName,
      specialLootEntries:specialEntries,
      specialLootValue:specialEntries.reduce((sum,x)=>sum+(x.value||0),0),
      regularLootValue:regularValue,
      lootList:regularLoot,
      uniqueID:raw.uniqueID||''
    };
  }

  function parseRaidLogText(text){
    const records=[];
    let skippedLines=0;
    const lines=String(text??'').split(/\r?\n/);
    for(const sourceLine of lines){
      const line=sourceLine.trim();
      if(!line) continue;
      let raw;
      try{ raw=JSON.parse(line); }
      catch(_err){ skippedLines++; continue; }
      records.push(parseRaidRecord(raw));
    }
    return {records,recordCount:records.length,skippedLines};
  }

  async function parseRaidLogFile(file){
    if(!file || typeof file.text!=='function') throw new TypeError('Expected a File-like object with text().');
    return parseRaidLogText(await file.text());
  }

  return Object.freeze({
    PURPLE_ITEMS,
    KIT_NAME,
    DUST_NAME,
    cleanReceiver,
    parseRaidRecord,
    parseRaidLogText,
    parseRaidLogFile
  });
});
