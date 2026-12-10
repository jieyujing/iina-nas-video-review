"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createDebugLogger,createIINAStateRecorder}=require("../src/debug-log.cjs");
test("bounded logger preserves order and stable session-prefixed IDs",()=>{
 const logger=createDebugLogger({limit:3,now:()=>new Date("2026-11-03T05:00:00Z")});
 for(let i=0;i<5;i++)logger.log("review.start",{count:i});
 const rows=logger.snapshot();
 assert.equal(rows.length,3);
 assert.deepEqual(rows.map(x=>x.data.count),[2,3,4]);
 assert.equal(new Set(rows.map(x=>x.id)).size,3);
 assert.equal(rows[0].at,"2026-11-03T05:00:00.000Z");
});
test("log data never exposes media paths, secrets or arbitrary error messages",()=>{
 const logger=createDebugLogger();
 logger.log("review.test",{
  root:"/Volumes/Family/secret.mov",user:"link@example.com",
  token:"abc123",code:"OK",count:2,allowed:true,
  error:"permission denied /Volumes/NAS/private.mkv",
  detail:"some long freeform text with /tmp/home video"
 });
 const serialized=JSON.stringify(logger.snapshot());
 for(const secret of ["/Volumes","private.mkv","secret.mov","link@example.com","abc123","/tmp/home"])
  assert.equal(serialized.includes(secret),false,secret);
 assert.match(serialized,/"count":2/);
 assert.match(serialized,/"allowed":true/);
});
test("log event streaming, bounded snapshot and clearing operate without file IO",()=>{
 const published=[];
 const logger=createDebugLogger({sink:entry=>published.push(entry)});
 logger.log("input.k.registered",{enabled:true});
 assert.equal(published.length,1);
 assert.equal(logger.snapshot().length,1);
 logger.clear();
 assert.equal(logger.snapshot().length,0);
 logger.log("input.k.received",{source:"player"});
 assert.equal(logger.snapshot().length,1);
});
test("IINA diagnostics capture playback and volume without media paths",()=>{
 const logger=createDebugLogger();
 const core={status:{url:"/Volumes/private/secret.mkv",position:33,duration:90,paused:false,volume:55,muted:false,speed:1.25}};
 const recorder=createIINAStateRecorder({core,mpv:{getNumber:()=>undefined},log:logger.log});
 recorder.capture("file_loaded");
 const entry=logger.snapshot()[0];
 assert.equal(entry.event,"iina.state.snapshot");
 assert.equal(entry.data.status,"playing");
 assert.equal(entry.data.positionSeconds,33);
 assert.equal(entry.data.volume,55);
 assert.equal(entry.data.paused,false);
 assert.equal(entry.data.scope,"bound_window");
 assert.equal(JSON.stringify(entry).includes("secret.mkv"),false);
});
test("IINA diagnostics survive missing or throwing APIs and throttle samples",()=>{
 const logger=createDebugLogger();
 let tick=100000;
 const mpv={getNumber(){throw Error("bad /private/secret.mov")},getFlag(){throw Error("bad")},getString(){throw Error("bad")}};
 const recorder=createIINAStateRecorder({core:{get status(){throw Error("unavailable")}},mpv,log:logger.log,clock:()=>tick});
 assert.doesNotThrow(()=>recorder.capture("debug_ready","warn"));
 assert.equal(logger.snapshot()[0].data.positionSeconds,"unavailable");
 assert.equal(logger.snapshot()[0].level,"warn");
 recorder.sample();tick+=1000;recorder.sample();tick+=15000;recorder.sample();
 assert.equal(logger.snapshot().length,3);
 assert.equal(JSON.stringify(logger.snapshot()).includes("secret.mov"),false);
});
test("logging survives a failing UI bridge sink without throwing to IINA",()=>{
 const logger=createDebugLogger({sink(){throw new Error("bridge unavailable")}});
 assert.doesNotThrow(()=>logger.log("plugin.start"));
 assert.equal(logger.snapshot().length,1);
});
