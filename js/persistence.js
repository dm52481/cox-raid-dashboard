(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.CoxPersistence=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  const DB_NAME='cox-raid-dashboard';
  const DB_VERSION=1;
  const STORE='state';
  const DIRECTORY_KEY='runeLiteDirectory';
  const CACHE_KEY='raidCache';
  const SCREENSHOT_CACHE_KEY='screenshotCache';
  const CACHE_FORMAT_VERSION=2;
  const SCREENSHOT_CACHE_FORMAT_VERSION=1;

  function supported(){return typeof globalThis.indexedDB!=='undefined';}

  function openDb(){
    if(!supported())return Promise.reject(new Error('IndexedDB is not supported by this browser.'));
    return new Promise((resolve,reject)=>{
      const req=globalThis.indexedDB.open(DB_NAME,DB_VERSION);
      req.onupgradeneeded=()=>{
        const db=req.result;
        if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE);
      };
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error||new Error('Unable to open IndexedDB.'));
    });
  }

  async function withStore(mode,fn){
    const db=await openDb();
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(STORE,mode);
        const store=tx.objectStore(STORE);
        let value;
        try{value=fn(store,resolve,reject);}catch(e){reject(e);return;}
        tx.onerror=()=>reject(tx.error||new Error('IndexedDB transaction failed.'));
        if(value && typeof value.onsuccess==='object'){}
      });
    }finally{db.close();}
  }

  async function get(key){
    if(!supported())return null;
    const db=await openDb();
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(STORE,'readonly');
        const req=tx.objectStore(STORE).get(key);
        req.onsuccess=()=>resolve(req.result??null);
        req.onerror=()=>reject(req.error||new Error('IndexedDB read failed.'));
      });
    }finally{db.close();}
  }

  async function put(key,value){
    if(!supported())return false;
    const db=await openDb();
    try{
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(STORE,'readwrite');
        tx.objectStore(STORE).put(value,key);
        tx.oncomplete=()=>resolve();
        tx.onerror=()=>reject(tx.error||new Error('IndexedDB write failed.'));
        tx.onabort=()=>reject(tx.error||new Error('IndexedDB write aborted.'));
      });
      return true;
    }finally{db.close();}
  }

  async function remove(key){
    if(!supported())return false;
    const db=await openDb();
    try{
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(STORE,'readwrite');
        tx.objectStore(STORE).delete(key);
        tx.oncomplete=()=>resolve();
        tx.onerror=()=>reject(tx.error||new Error('IndexedDB delete failed.'));
      });
      return true;
    }finally{db.close();}
  }

  async function saveDirectoryHandle(handle){return put(DIRECTORY_KEY,handle);}
  async function getDirectoryHandle(){return get(DIRECTORY_KEY);}
  async function clearDirectoryHandle(){return remove(DIRECTORY_KEY);}

  async function saveRaidCache(cache){
    return put(CACHE_KEY,{...cache,cacheFormatVersion:CACHE_FORMAT_VERSION,savedAt:Date.now()});
  }
  async function getRaidCache(){
    const cache=await get(CACHE_KEY);
    return cache && cache.cacheFormatVersion===CACHE_FORMAT_VERSION?cache:null;
  }
  async function clearRaidCache(){return remove(CACHE_KEY);}

  async function saveScreenshotCache(cache){
    return put(SCREENSHOT_CACHE_KEY,{...cache,cacheFormatVersion:SCREENSHOT_CACHE_FORMAT_VERSION,savedAt:Date.now()});
  }
  async function getScreenshotCache(){
    const cache=await get(SCREENSHOT_CACHE_KEY);
    return cache && cache.cacheFormatVersion===SCREENSHOT_CACHE_FORMAT_VERSION?cache:null;
  }
  async function clearScreenshotCache(){return remove(SCREENSHOT_CACHE_KEY);}

  function fingerprintFile(file){
    return {size:Number(file&&file.size)||0,lastModified:Number(file&&file.lastModified)||0};
  }
  function sameFingerprint(a,b){
    return !!a&&!!b&&Number(a.size)===Number(b.size)&&Number(a.lastModified)===Number(b.lastModified);
  }
  function isAppendCandidate(previous,current,trailingNewline,prefixMatches=true){
    return !!previous&&!!current&&!!trailingNewline&&!!prefixMatches&&Number(current.size)>Number(previous.size)&&Number(previous.size)>=0;
  }

  function signatureBytes(bytes){
    let hash=2166136261;
    for(const b of bytes){hash^=b;hash=Math.imul(hash,16777619);}
    return (hash>>>0).toString(16).padStart(8,'0');
  }

  async function filePrefixSignature(file,maxBytes=4096){
    const end=Math.min(Number(file&&file.size)||0,maxBytes);
    const buffer=await file.slice(0,end).arrayBuffer();
    return `${end}:${signatureBytes(new Uint8Array(buffer))}`;
  }

  async function queryReadPermission(handle){
    if(!handle || typeof handle.queryPermission!=='function')return 'prompt';
    try{return await handle.queryPermission({mode:'read'});}catch(_){return 'prompt';}
  }
  async function requestReadPermission(handle){
    if(!handle || typeof handle.requestPermission!=='function')return 'prompt';
    try{return await handle.requestPermission({mode:'read'});}catch(_){return 'denied';}
  }

  return Object.freeze({
    DB_NAME,DB_VERSION,CACHE_FORMAT_VERSION,SCREENSHOT_CACHE_FORMAT_VERSION,supported,
    saveDirectoryHandle,getDirectoryHandle,clearDirectoryHandle,
    saveRaidCache,getRaidCache,clearRaidCache,
    saveScreenshotCache,getScreenshotCache,clearScreenshotCache,
    fingerprintFile,sameFingerprint,isAppendCandidate,signatureBytes,filePrefixSignature,
    queryReadPermission,requestReadPermission
  });
});
