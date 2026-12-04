"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {EventEmitter} = require("node:events");
const {generateKeyPairSync,sign} = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os"), path=require("node:path");
const {installDotPilot, valid, gameURL} = require("../desktop/dot-pilot.cjs");
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function fixture() {
  const commands=[], hud=[];
  const wc = new EventEmitter(), dbg = new EventEmitter();
  let isAttached=false;
  dbg.attach=()=>{isAttached=true};
  dbg.isAttached=()=>isAttached;
  dbg.detach=()=>{isAttached=false; dbg.emit("detach");};
  dbg.sendCommand=async(method,params)=>{ commands.push({method,params}); };
  Object.assign(wc,{debugger:dbg,isDestroyed:()=>false,getURL:()=>"app://game/index.html?pc=setup",send:(_channel,value)=>hud.push(value),capturePage:async()=>({isEmpty:()=>false,toJPEG:()=>Buffer.from([255,216,255,217])})});
  const win={webContents:wc,isDestroyed:()=>false,getContentSize:()=>[1000,800]};
  const f9=()=>wc.emit("before-input-event",{preventDefault(){}},{type:"keyDown",key:"F9"});
  return {wc,win,commands,hud,f9};
}
test("permits only bounded inputs to the game's exact top-level URL",()=>{
  assert.equal(gameURL("app://game/index.html?pc=setup"),true);
  assert.equal(gameURL("https://game/index.html"),false);
  assert.equal(gameURL("app://game/elsewhere"),false);
  assert.equal(valid({kind:"click",x:0.6,y:0.7}),true);
  assert.equal(valid({kind:"click",x:1,y:0}),false);
  assert.equal(valid({kind:"exec",command:"whatever"}),false);
  assert.equal(valid({kind:"key",key:"Control_L"}),false);
});
test("needs owner signature, physical arm, freshness, and stops without replay",async(t)=>{
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),"dot-pilot-test-"));
  const owner=generateKeyPairSync("ed25519"), stranger=generateKeyPairSync("ed25519");
  const f=fixture();
  const pilot=installDotPilot(f.win,{directory,ownerKey:owner.publicKey.export({type:"spki",format:"der"}).toString("base64")});
  t.after(async()=>{pilot.close();await pause(25);await fs.rm(directory,{recursive:true,force:true});});
  await pilot.ready;
  const {session}=JSON.parse(await fs.readFile(path.join(directory,"session.json"),"utf8"));
  let seq=0;
  async function send(action, {key=owner.privateKey,at=Date.now(),overrideSeq,ownerSession=session,ignore=false}={}){
    const id=overrideSeq ?? ++seq;
    const message=JSON.stringify({session:ownerSession,seq:id,at,action});
    const signature=sign(null,Buffer.from(message),key).toString("base64url");
    await fs.writeFile(path.join(directory,"command.json"),JSON.stringify({message,signature}));
    if(ignore){await pause(220);return;}
    for(let i=0;i<30;i++){
      await pause(40);
      try {
        const response=JSON.parse(await fs.readFile(path.join(directory,"reply.json"),"utf8"));
        if(response.seq===id)return response;
      } catch {}
    }
    throw Error("No reply");
  }
  assert.equal((await send({kind:"start"})).ok,false);
  f.f9();
  await send({kind:"start"},{key:stranger.privateKey,ignore:true});
  assert.equal(pilot.isActive(),false);
  assert.equal((await send({kind:"start"})).ok,true);
  assert.equal((await send({kind:"frame"})).ok,true);
  assert.equal((await send({kind:"click",x:.5,y:.25})).ok,true);
  assert.deepEqual(f.commands.map(v=>v.params.type),["mouseMoved","mousePressed","mouseReleased"]);
  assert.deepEqual([f.commands[2].params.x,f.commands[2].params.y],[500,200]);
  await send({kind:"click",x:.5,y:.25},{overrideSeq:seq,ignore:true});
  await send({kind:"click",x:.5,y:.25},{at:Date.now()-40000,ignore:true});
  await send({kind:"click",x:.5,y:.25},{ownerSession:"old",ignore:true});
  assert.equal(f.commands.length,3);
  assert.equal((await send({kind:"key",key:"a"})).ok,true);
  assert.equal(f.commands.at(-1).params.code,"KeyA");
  f.f9();
  assert.equal(pilot.isActive(),false);
  assert.equal((await send({kind:"click",x:.5,y:.25})).ok,false);
  assert.equal(f.commands.length,5);
});
