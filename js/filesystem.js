(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.CoxFileSystem=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  const RAID_FILE='raid_tracker_data.log';
  const KNOWN_PATHS=[
    ['raid-data-tracker','cox',RAID_FILE],
    ['raid-data tracker','cox',RAID_FILE],
    ['raid-data-tracker',RAID_FILE],
    ['raid-data tracker',RAID_FILE],
    ['cox',RAID_FILE],
    [RAID_FILE]
  ];

  function supported(){return typeof globalThis.showDirectoryPicker==='function';}

  async function childDirectory(dir,name){
    try{return await dir.getDirectoryHandle(name,{create:false});}
    catch(_){return null;}
  }
  async function childFile(dir,name){
    try{return await dir.getFileHandle(name,{create:false});}
    catch(_){return null;}
  }
  async function caseInsensitiveDirectory(dir,name){
    const direct=await childDirectory(dir,name);if(direct)return direct;
    if(!dir||typeof dir.entries!=='function')return null;
    const target=String(name).toLowerCase();
    for await(const [childName,handle] of dir.entries())if(handle.kind==='directory'&&childName.toLowerCase()===target)return handle;
    return null;
  }

  async function fileAtPath(rootHandle,parts){
    let dir=rootHandle;
    for(let i=0;i<parts.length-1;i++){
      dir=await childDirectory(dir,parts[i]);
      if(!dir)return null;
    }
    return childFile(dir,parts[parts.length-1]);
  }

  async function findNamedFileRecursive(dir,target,maxDepth=4,prefix=[]){
    if(!dir||typeof dir.entries!=='function'||maxDepth<0)return null;
    for await(const [name,handle] of dir.entries()){
      if(handle.kind==='file'&&name.toLowerCase()===target.toLowerCase())return {handle,relativePath:[...prefix,name].join('/')};
    }
    if(maxDepth===0)return null;
    for await(const [name,handle] of dir.entries()){
      if(handle.kind!=='directory')continue;
      const found=await findNamedFileRecursive(handle,target,maxDepth-1,[...prefix,name]);
      if(found)return found;
    }
    return null;
  }

  async function findRaidLog(rootHandle){
    if(!rootHandle || rootHandle.kind!=='directory')throw new TypeError('Expected a directory handle.');
    for(const parts of KNOWN_PATHS){
      const handle=await fileAtPath(rootHandle,parts);
      if(handle)return {handle,relativePath:parts.join('/')};
    }
    const recursive=await findNamedFileRecursive(rootHandle,RAID_FILE,5,[]);
    if(recursive)return recursive;
    throw new Error('raid_tracker_data.log was not found. Prefer selecting your main .runelite folder; raid-data-tracker or cox also work for raid data only.');
  }

  async function discoverBossKillFolders(rootHandle){
    if(!rootHandle||rootHandle.kind!=='directory')return {available:false,reason:'No folder connected.',folders:[]};
    const screenshots=await caseInsensitiveDirectory(rootHandle,'screenshots');
    if(!screenshots){
      return {available:false,reason:'Screenshots are unavailable because the selected folder does not contain the RuneLite screenshots directory. Select the main .runelite folder to enable screenshots.',folders:[]};
    }
    const folders=[];
    if(typeof screenshots.entries==='function'){
      for await(const [account,accountHandle] of screenshots.entries()){
        if(accountHandle.kind!=='directory')continue;
        const bossKills=await caseInsensitiveDirectory(accountHandle,'Boss Kills');
        if(bossKills)folders.push({account,handle:bossKills,relativePath:`screenshots/${account}/${bossKills.name||'Boss Kills'}`});
      }
    }
    const direct=await caseInsensitiveDirectory(screenshots,'Boss Kills');
    if(direct)folders.push({account:'',handle:direct,relativePath:`screenshots/${direct.name||'Boss Kills'}`});
    if(!folders.length)return {available:true,reason:'No Boss Kills screenshot folders were found under .runelite/screenshots.',folders:[]};
    return {available:true,reason:'',folders};
  }

  async function chooseRaidFolder(){
    if(!supported())throw new Error('Browser folder access is not supported here. Use a current Chromium-based browser such as Chrome or Edge.');
    const directory=await globalThis.showDirectoryPicker({mode:'read'});
    return selectionFromDirectory(directory);
  }

  async function selectionFromDirectory(directory){
    const found=await findRaidLog(directory);
    const screenshotDiscovery=await discoverBossKillFolders(directory);
    return {
      directory,fileHandle:found.handle,relativePath:found.relativePath,
      directoryName:directory.name||'Selected folder',
      screenshotDiscovery
    };
  }

  async function readRaidLog(selection){
    if(!selection || !selection.fileHandle)throw new Error('No RuneLite folder is connected.');
    return selection.fileHandle.getFile();
  }

  async function getFileByRelativePath(directory,relativePath){
    if(!directory||!relativePath)throw new Error('Screenshot file is not available.');
    const parts=String(relativePath).split('/').filter(Boolean);
    const handle=await fileAtPath(directory,parts);
    if(!handle)throw new Error(`Screenshot not found: ${relativePath}`);
    return handle.getFile();
  }

  return Object.freeze({
    RAID_FILE,KNOWN_PATHS,supported,childDirectory,childFile,caseInsensitiveDirectory,fileAtPath,
    findNamedFileRecursive,findRaidLog,discoverBossKillFolders,chooseRaidFolder,selectionFromDirectory,readRaidLog,getFileByRelativePath
  });
});
