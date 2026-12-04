/* preload.js: the few things the game (pcupdate.js) may ask the Windows app about updates. Nothing else gets through. */
const { contextBridge, ipcRenderer } = require("electron");
const on = (ch) => (cb) => { const f = (e, v) => { try { cb(v); } catch (x) { /* the game's problem */ } }; ipcRenderer.on(ch, f); return () => ipcRenderer.removeListener(ch, f); };
contextBridge.exposeInMainWorld("rotnPC", {
  info: () => ipcRenderer.invoke("rotn:info"),
  check: () => ipcRenderer.invoke("rotn:check"),
  download: () => ipcRenderer.invoke("rotn:download"),
  apply: () => ipcRenderer.invoke("rotn:apply"),
  ready: () => ipcRenderer.invoke("rotn:ready"),
  openPage: () => ipcRenderer.invoke("rotn:page"),
  installApp: () => ipcRenderer.invoke("rotn:installApp"),
  onProgress: on("rotn:progress"),
  onApp: on("rotn:app"),
});


// Only the desktop main process can show this noninteractive game-local cursor.
let pilotHud, pilotCursor;
ipcRenderer.on("rotn:pilot-hud", (_event, m) => {
  if (!m || !["off", "armed", "active"].includes(m.state)) return;
  if (m.state === "off") {
    pilotHud?.remove(); pilotCursor?.remove(); pilotHud = pilotCursor = null;
    return;
  }
  if (!pilotHud) {
    pilotHud = document.createElement("span");
    pilotHud.setAttribute("aria-live","polite");
    pilotHud.style.cssText="position:fixed;top:.7rem;right:.7rem;z-index:2147483647;pointer-events:none;background:#172b2a;color:#e0fff8;border:1px solid #65dcc5;border-radius:4px;padding:.35rem .65rem;font:600 13px system-ui";
    document.documentElement.append(pilotHud);
  }
  pilotHud.textContent = m.state === "active" ? "DOT GRA · F9: STOP" : "DOT GOTOWY · F9: ANULUJ";
  if (m.state === "active" && [m.x,m.y].every(n=>Number.isFinite(n)&&n>=0&&n<1)) {
    if (!pilotCursor) {
      pilotCursor = document.createElement("span");
      pilotCursor.setAttribute("aria-hidden","true");
      pilotCursor.style.cssText="position:fixed;z-index:2147483647;pointer-events:none;transform:translate(-50%,-50%);width:18px;height:18px;border:2px solid #7dffe4;border-radius:100%;box-shadow:0 0 2px 2px #12362f";
      document.documentElement.append(pilotCursor);
    }
    pilotCursor.style.left = (100*m.x)+"%";
    pilotCursor.style.top = (100*m.y)+"%";
    pilotCursor.style.background = m.clicked ? "#7dffe488" : "transparent";
  }
});
