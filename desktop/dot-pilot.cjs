"use strict";

// Private, opt-in Windows play session. No network. App-owned input goes only
// to this window's game renderer, never through the OS mouse or keyboard.
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const OWNER_KEY = "MCowBQYDK2VwAyEATT6KtkbdDMKD+VpHIphMtlKT0f5Um2F2ymt7HV62FcI=";
const TTL = 15 * 60 * 1000, IDLE = 3 * 60 * 1000, FRESH = 15 * 1000;
const allowedKeys = new Set("abcdefghijklmnopqrstuvwxyz0123456789".split("").concat([
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "Escape", "Tab", "Backspace", "Space",
]));
const keyCodes = {ArrowLeft:37,ArrowRight:39,ArrowUp:38,ArrowDown:40,Enter:13,Escape:27,Tab:9,Backspace:8,Space:32};
const nonce = () => crypto.randomBytes(24).toString("base64url");
const gameURL = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "app:" && u.hostname === "game" && u.pathname === "/index.html";
  } catch { return false; }
};
function valid(a) {
  if (!a || typeof a !== "object" || Array.isArray(a)) return false;
  if (["start","stop","status","frame"].includes(a.kind)) return true;
  if (a.kind === "text") return typeof a.text === "string" && /^[\p{L}\p{N} .,'!-]{1,48}$/u.test(a.text);
  if (a.kind === "key") return allowedKeys.has(a.key);
  if (["move","click","scroll"].includes(a.kind)) {
    if (![a.x,a.y].every(n => Number.isFinite(n) && n >= 0 && n < 1)) return false;
    return a.kind !== "scroll" || (Number.isInteger(a.dy) && Math.abs(a.dy) <= 750);
  }
  return false;
}
function decode(s, publicKey) {
  const box = JSON.parse(s);
  if (!box || typeof box.message !== "string" || box.message.length > 2000 ||
      typeof box.signature !== "string" || !/^[A-Za-z0-9_-]{86}$/.test(box.signature) ||
      !crypto.verify(null, Buffer.from(box.message), publicKey, Buffer.from(box.signature, "base64url"))) return null;
  const msg = JSON.parse(box.message);
  return msg && typeof msg === "object" &&
    Number.isSafeInteger(msg.seq) && msg.seq > 0 &&
    typeof msg.session === "string" && Number.isSafeInteger(msg.at) && valid(msg.action) ? msg : null;
}

function installDotPilot(win, {directory, ownerKey = OWNER_KEY, now = Date.now} = {}) {
  const wc = win.webContents;
  const pub = crypto.createPublicKey({key: Buffer.from(ownerKey, "base64"), type: "spki", format: "der"});
  if (pub.asymmetricKeyType !== "ed25519") throw Error("Invalid pilot owner key");
  const session = nonce();
  const cmdPath = path.join(directory, "command.json");
  const replyPath = path.join(directory, "reply.json");
  const discovery = path.join(directory, "session.json");
  const framePath = path.join(directory, "frame.jpg");
  let active = false, armed = false, armedAt = 0, last = 0, started = 0, lastActive = 0, closed = false, running = false, timer;
  let attached = false;
  const isGame = () => !win.isDestroyed() && !wc.isDestroyed() && gameURL(wc.getURL());
  function hud(state, coords) {
    if (isGame()) wc.send("rotn:pilot-hud", {state, ...coords});
  }
  function stop() {
    active = false; armed = false;
    if (attached && !wc.isDestroyed() && wc.debugger.isAttached()) wc.debugger.detach();
    attached = false;
    hud("off");
    fs.unlink(framePath).catch(()=>{});
  }
  async function publishJSON(file, value) {
    const tmp = file + "." + session + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(value), {mode:0o600});
    await fs.rename(tmp, file);
  }
  async function execute(a) {
    if (!isGame()) throw Error("Game window unavailable");
    if (a.kind === "status") return {active, armed, size: win.getContentSize()};
    if (a.kind === "stop") { stop(); return {active:false}; }
    if (a.kind === "start") {
      if (!armed || active || wc.debugger.isAttached()) throw Error("Owner must enable with F9 first");
      wc.debugger.attach("1.3"); attached = true;
      active = true; armed = false; started = lastActive = now();
      hud("active"); return {active:true};
    }
    if (!active || !attached || now() - started > TTL || now() - lastActive > IDLE) {
      stop(); throw Error("Pilot has stopped");
    }
    lastActive = now();
    if (a.kind === "frame") {
      const screenshot = await wc.capturePage();
      if (!active || !isGame() || screenshot.isEmpty()) throw Error("No game frame");
      await fs.writeFile(framePath, screenshot.toJPEG(68), {mode:0o600});
      return {captured:true};
    }
    const send = (method, params) => {
      if (!active || !attached || !isGame()) throw Error("Pilot has stopped");
      return wc.debugger.sendCommand(method, params);
    };
    if (a.kind === "text") await send("Input.insertText", {text:a.text});
    else if (a.kind === "key") {
      const k = a.key, letter = /^[a-z]$/.test(k), digit = /^[0-9]$/.test(k);
      const key = k === "Space" ? " " : k;
      const code = letter ? "Key"+k.toUpperCase() : digit ? "Digit"+k : k;
      const vk = letter || digit ? k.toUpperCase().charCodeAt(0) : keyCodes[k];
      const printable = letter || digit || k === "Space";
      await send("Input.dispatchKeyEvent", {type:printable?"keyDown":"rawKeyDown",key,code,windowsVirtualKeyCode:vk,...(printable?{text:key}:{})});
      await send("Input.dispatchKeyEvent", {type:"keyUp",key,code,windowsVirtualKeyCode:vk});
    } else {
      const [width,height] = win.getContentSize();
      const p = {x:Math.floor(a.x*width),y:Math.floor(a.y*height)};
      hud("active",{x:a.x,y:a.y,clicked:a.kind==="click"});
      if (a.kind === "move") await send("Input.dispatchMouseEvent",{type:"mouseMoved",...p});
      if (a.kind === "scroll") await send("Input.dispatchMouseEvent",{type:"mouseWheel",...p,deltaX:0,deltaY:a.dy});
      if (a.kind === "click") {
        await send("Input.dispatchMouseEvent",{type:"mouseMoved",...p});
        await send("Input.dispatchMouseEvent",{type:"mousePressed",...p,button:"left",buttons:1,clickCount:1});
        await send("Input.dispatchMouseEvent",{type:"mouseReleased",...p,button:"left",buttons:0,clickCount:1});
      }
    }
    return {active:true};
  }
  async function readCommand() {
    let file;
    try {
      const before = await fs.lstat(cmdPath);
      if (!before.isFile() || before.size > 4096) return null;
      file = await fs.open(cmdPath, "r");
      const info = await file.stat();
      if (!info.isFile() || info.size > 4096) return null;
      const b = Buffer.alloc(4097);
      const {bytesRead:n} = await file.read(b, 0, b.length, 0);
      if (n > 4096) return null;
      return decode(b.subarray(0,n).toString("utf8"),pub);
    } catch { return null; }
    finally { if (file) await file.close().catch(()=>{}); }
  }
  async function tick() {
    if (closed || running) return;
    if ((armed && now()-armedAt > 60000) || (active && (now()-started > TTL || now()-lastActive > IDLE))) stop();
    running = true;
    try {
      const m = await readCommand();
      if (closed || !m || m.session !== session || m.seq <= last || Math.abs(now()-m.at) > FRESH) return;
      last = m.seq;
      let reply;
      try { reply = {seq:m.seq,session,ok:true,...await execute(m.action)}; }
      catch (e) { reply = {seq:m.seq,session,ok:false,error:String(e.message).slice(0,140)}; }
      if (!closed) await publishJSON(replyPath,reply);
    } finally { running = false; }
  }
  function close() {
    closed = true; clearInterval(timer); stop();
    Promise.all([discovery,framePath].map(file=>fs.unlink(file).catch(()=>{}))).catch(()=>{});
  }
  wc.on("before-input-event",(event,input)=>{
    if (input.type !== "keyDown" || input.key !== "F9" || input.isAutoRepeat || !isGame()) return;
    event.preventDefault();
    if (active || armed) stop();
    else { armed = true; armedAt = now(); hud("armed"); }
  });
  wc.on("did-start-navigation",(_event,_url,inPlace,mainFrame)=>{ if (mainFrame && !inPlace) stop(); });
  wc.debugger.on("detach",()=>{attached=false;active=false;armed=false;hud("off");});
  wc.once("destroyed",close);
  const ready = fs.mkdir(directory,{recursive:true,mode:0o700}).then(async()=>{
    if (closed) return;
    await publishJSON(discovery,{session});
    if (closed) { await fs.unlink(discovery).catch(()=>{}); return; }
    timer=setInterval(()=>tick().catch(()=>stop()),120);
    timer.unref();
  });
  return {ready,isActive:()=>active,close};
}
module.exports = {installDotPilot, valid, decode, gameURL};
