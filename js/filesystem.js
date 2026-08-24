(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.CoxFileSystem=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  const RAID_FILE='raid_tracker_data.log';
  const KNOWN_PATHS=[
    ['raid-data-tracker','cox',RAID_FILE],
    ['cox',RAID_FILE],
    [RAID_FILE]
  ];

  function supported(){
    return typeof globalThis.showDirectoryPicker==='function';
  }

  async function childDirectory(dir,name){
    try{return await dir.getDirectoryHandle(name,{create:false});}
    catch(_){return null;}
  }

  async function childFile(dir,name){
    try{return await dir.getFileHandle(name,{create:false});}
    catch(_){return null;}
  }

  async function fileAtPath(rootHandle,parts){
    let dir=rootHandle;
    for(let i=0;i<parts.length-1;i++){
      dir=await childDirectory(dir,parts[i]);
      if(!dir)return null;
    }
    return childFile(dir,parts[parts.length-1]);
  }

  async function findRaidLog(rootHandle){
    if(!rootHandle || rootHandle.kind!=='directory'){
      throw new TypeError('Expected a directory handle.');
    }
    for(const parts of KNOWN_PATHS){
      const handle=await fileAtPath(rootHandle,parts);
      if(handle)return {handle,relativePath:parts.join('/')};
    }
    throw new Error(
      'raid_tracker_data.log was not found. Select your .runelite folder, raid-data-tracker folder, or cox folder.'
    );
  }

  async function chooseRaidFolder(){
    if(!supported()){
      throw new Error('Browser folder access is not supported here. Use a current Chromium-based browser such as Chrome or Edge.');
    }
    const directory=await globalThis.showDirectoryPicker({mode:'read'});
    const found=await findRaidLog(directory);
    return {
      directory,
      fileHandle:found.handle,
      relativePath:found.relativePath,
      directoryName:directory.name||'Selected folder'
    };
  }

  async function selectionFromDirectory(directory){
    const found=await findRaidLog(directory);
    return {
      directory,
      fileHandle:found.handle,
      relativePath:found.relativePath,
      directoryName:directory.name||'Selected folder'
    };
  }

  async function readRaidLog(selection){
    if(!selection || !selection.fileHandle)throw new Error('No RuneLite folder is connected.');
    const file=await selection.fileHandle.getFile();
    return file;
  }

  return Object.freeze({RAID_FILE,KNOWN_PATHS,supported,fileAtPath,findRaidLog,chooseRaidFolder,selectionFromDirectory,readRaidLog});
});
