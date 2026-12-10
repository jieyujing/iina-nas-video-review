"use strict";

// Explicit allowlist: logging must never record media paths, filenames,
// credential material, raw exception messages, or user-entered values.
const ALLOWED_KEYS=new Set([
  "count","total","cursor","kept","active","allowed","enabled",
  "accepted","matched","focused","repeat","next","source","reason",
  "stage","status","outcome","errorName","hasBinding","success",
  "targetSeconds","actualSeconds","paused","attempt","nearEnd",
  "progressClass","sequence","loadedIndex","loadedStatus","awaitingLoad","canAttach",
  "scope","hasMedia","positionSeconds","durationSeconds","volume","muted",
  "speed","idle","playlistPosition","playlistCount","fullscreen","errorCount"]);
const EVENT_CODE=/^[a-z][a-z0-9_.-]{0,63}$/;
const SAFE_STRING=/^[a-zA-Z0-9_. -]{1,64}$/;
function safeData(data){
  const result={};
  if(!data || typeof data!=="object" || Array.isArray(data))return result;
  for(const key of Object.keys(data).slice(0,24)){
    if(!ALLOWED_KEYS.has(key))continue;
    const value=data[key];
    if(typeof value==="boolean")result[key]=value;
    else if(typeof value==="number" && Number.isFinite(value))result[key]=value;
    else if(typeof value==="string" && SAFE_STRING.test(value) &&
      !value.includes("..") && !value.includes("  "))result[key]=value;
  }
  return result;
}
function createDebugLogger({limit=200,now=()=>new Date(),sink=null}={}){
  const max=Math.max(1,Math.min(200,Number.isInteger(limit)?limit:200));
  const entries=[];
  let sequence=0;
  const session=Math.floor(Date.now()).toString(36)+"-"+Math.random().toString(36).slice(2,9);
  function log(event,data={},level="info"){
    const name=typeof event==="string"&&EVENT_CODE.test(event)?event:"unknown.event";
    const normalizedLevel=["info","warn","error"].includes(level)?level:"info";
    let timestamp;
    try{timestamp=now().toISOString();}catch(_){timestamp=new Date().toISOString();}
    const entry={
      id:"backend-"+session+"-"+(++sequence),
      at:timestamp,source:"backend",level:normalizedLevel,event:name,
      data:safeData(data)
    };
    entries.push(entry);
    if(entries.length>max)entries.splice(0,entries.length-max);
    try{if(typeof sink==="function")sink(entry);}catch(_){/* never break player */}
    return entry;
  }
  return {
    log,
    snapshot:()=>entries.map(entry=>({...entry,data:{...entry.data}})),
    clear:()=>{entries.length=0;},
    setSink(next){sink=typeof next==="function"?next:null;}
  };
}
function createIINAStateRecorder({core,mpv,log,clock=()=>Date.now()}) {
  let lastSample=-Infinity;
  function collect() {
    let errors=0;
    function read(get) {try{return get();}catch(_){errors++;return undefined;}}
    function fallback(key,method,property) {
      const current=read(()=>core?.status?.[key]);
      if(typeof current===(method==="getFlag"?"boolean":"number") && (typeof current!=="number"||Number.isFinite(current)))return current;
      const mpvValue=read(()=>typeof mpv?.[method]==="function"?mpv[method](property):undefined);
      return typeof mpvValue===(method==="getFlag"?"boolean":"number") &&
        (typeof mpvValue!=="number"||Number.isFinite(mpvValue))?mpvValue:"unavailable";
    }
    const paused=fallback("paused","getFlag","pause");
    const hasMedia=!!read(()=>core?.status?.url)||!!read(()=>typeof mpv?.getString==="function"?mpv.getString("path"):null);
    const data={
      scope:"bound_window",status:paused===true?"paused":paused===false?(hasMedia?"playing":"idle"):"unknown",
      hasMedia,paused,positionSeconds:fallback("position","getNumber","time-pos"),
      durationSeconds:fallback("duration","getNumber","duration"),
      volume:fallback("volume","getNumber","volume"),muted:fallback("muted","getFlag","mute"),
      speed:fallback("speed","getNumber","speed"),idle:fallback("idle","getFlag","idle-active"),
      playlistPosition:fallback("playlistPosition","getNumber","playlist-pos"),
      playlistCount:fallback("playlistCount","getNumber","playlist-count"),
      fullscreen:read(()=>typeof core?.status?.fullscreen==="boolean"?core.status.fullscreen:"unavailable"),
      errorCount:errors
    };
    return data;
  }
  function capture(reason="manual",level="info") {
    try {
      const data={...collect(),reason};
      if(typeof log==="function")log("iina.state.snapshot",data,
        data.errorCount>0&&level==="info"?"warn":level);
      return data;
    } catch(_) {
      try {if(typeof log==="function")log("iina.state.failed",{scope:"bound_window",reason,errorName:"StateReadError"},"error");}catch(__){}
      return null;
    }
  }
  function sample() {
    let now;
    try{now=clock();}catch(_){return;}
    if(!Number.isFinite(now)||now-lastSample<15000)return;
    lastSample=now;
    capture("time_sample");
  }
  return {capture,sample,collect};
}

module.exports={createDebugLogger,createIINAStateRecorder,safeData};
