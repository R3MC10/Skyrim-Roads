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

// These are the game's existing controls. The web page has no pilot IPC bridge.
const pilotActions = new Map([
  ["world", '#pcbar button[data-pc="world"], #tabs button[data-tab="world"], #tabs button[data-tab="map"]'],
  ["journal", '#pcbar button[data-pc="log"], #tabs button[data-tab="log"]'],
  ["hero", '#pcbar button[data-pc="hero"], #tabs button[data-tab="hero"]'],
  ["attack", '#tbf button[data-tba="attack"]'],
  ["end-turn", '#tbf button[data-tba="end"]'],
  ["area", '#pcbar button[data-pc="town"], #tabs button[data-tab="town"]'],
  ["places", '#side .mn-sub button[data-act="tabgo"][data-id="places"], #side[data-tab="map"] .t5-where button[data-act="tabgo"][data-id="places"]'],
]);
const travelSelector = '#side[data-tab="places"] .list > .item > button[data-act="go"][data-place]:not([data-place=""]):not([data-place^="__"])';
let pilotSession = null;
let pilotBadge = null;

ipcRenderer.on("rotn:pilot-state", (_event, session) => {
  pilotSession = session;
  pilotBadge?.remove();
  pilotBadge = null;
  if (!session) return;
  const badge = document.createElement("span");
  badge.id = "rotn-pilot-active";
  badge.setAttribute("role", "status");
  badge.textContent = navigator.language.startsWith("pl") ? "Pilot aktywny · F9: stop" : "Pilot active · F9: stop";
  badge.style.cssText = "position:fixed;top:.7rem;left:.7rem;z-index:2147483647;pointer-events:none;background:#172b2a;color:#e0fff8;border:1px solid #65dcc5;border-radius:4px;padding:.35rem .65rem;font:600 13px system-ui";
  document.documentElement.append(badge);
  pilotBadge = badge;
});

function gameControlAllowed(action) {
  if (document.hidden || document.querySelector('#modal, #nickbox, #title, #tw, #twin, #sky, #pausemenu, [aria-modal="true"]')) return false;
  const combat = action === "attack" || action === "end-turn";
  return combat || !document.querySelector("#tbf, #tbwatch");
}

function visibleControl(button) {
  return !button.disabled && !button.closest("[hidden], [inert]") &&
    button.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true });
}

function accessibleControl(button) {
  return !button.matches(":disabled") && !button.closest('[aria-disabled="true"]');
}

function clickGameControl(button) {
  button.animate([{ outline: "3px solid #7dffe4", outlineOffset: "2px" }, { outline: "0 solid transparent" }], 500);
  button.click();
  return true;
}

function invokeGameControl(action, target) {
  const travel = action === "travel";
  if (travel && (typeof target !== "string" || !target || target.startsWith("__"))) return false;
  const selector = travel ? travelSelector : pilotActions.get(action);
  if (!selector || !gameControlAllowed(action)) return false;
  const navigation = travel || action === "area" || action === "places";
  const button = [...document.querySelectorAll(selector)].find(el => {
    if (travel && el.dataset.place !== target) return false;
    if (navigation && !accessibleControl(el)) return false;
    if (!visibleControl(el)) return false;
    const rect = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
  });
  return !!button && clickGameControl(button);
}

function invokeOwnerClick(point) {
  const { x, y } = point || {};
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x >= 1 || y >= 1) return false;
  const button = document.elementFromPoint(x * window.innerWidth, y * window.innerHeight)?.closest("button");
  if (!button || !visibleControl(button) || !accessibleControl(button)) return false;
  for (const [action, selector] of pilotActions) {
    if (button.matches(selector)) return gameControlAllowed(action) && clickGameControl(button);
  }
  return button.matches(travelSelector) && gameControlAllowed("owner-click") && clickGameControl(button);
}

ipcRenderer.on("rotn:pilot-action", (_event, { session, request, action, point }) => {
  if (!session || session !== pilotSession || (action !== "owner-click" && action !== "travel" && !pilotActions.has(action))) return;
  if (!ipcRenderer.sendSync("rotn:pilot-permit", session, request, action)) return;
  const accepted = action === "owner-click" ? invokeOwnerClick(point) : invokeGameControl(action, point);
  ipcRenderer.send("rotn:pilot-result", session, request, action, accepted);
});
