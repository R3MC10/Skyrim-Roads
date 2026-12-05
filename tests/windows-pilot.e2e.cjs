"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { app, BrowserWindow, session } = require("electron");

assert.equal(process.platform, "win32", "Run this test with Electron on Windows");
const userData = fs.mkdtempSync(path.join(os.tmpdir(), "roads-windows-pilot-"));
process.env.ROTN_USER_DATA = userData;
delete process.env.ROTN_UPDATE_TEST;

// Electron 33 has a native setMenu API, but no matching per-window getter.
const windowMenus = new WeakMap();
const setMenu = BrowserWindow.prototype.setMenu;
BrowserWindow.prototype.setMenu = function (menu) {
  const result = setMenu.call(this, menu);
  windowMenus.set(this, menu);
  return result;
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(description, check, timeout = 20_000) {
  const end = Date.now() + timeout;
  let lastError;
  do {
    try {
      const result = await check();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await sleep(100);
  } while (Date.now() < end);
  throw new Error(`Timed out waiting for ${description}`, { cause: lastError });
}

const inside = (contents, fn, ...args) => contents.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);

async function click(win, contents, selector) {
  const point = await until(`clickable ${selector}`, () => inside(contents, selector => {
    const target = document.querySelector(selector);
    if (!target || target.disabled || target.closest("[hidden]")) return null;
    target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const bounds = target.getBoundingClientRect();
    const x = Math.floor(bounds.x + bounds.width / 2);
    const y = Math.floor(bounds.y + bounds.height / 2);
    return target.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  }, selector));
  win.focus();
  contents.focus();
  contents.sendInputEvent({ type: "mouseMove", ...point });
  contents.sendInputEvent({ type: "mouseDown", button: "left", clickCount: 1, ...point });
  contents.sendInputEvent({ type: "mouseUp", button: "left", clickCount: 1, ...point });
}

function sendF9(win, contents) {
  win.focus();
  contents.focus();
  contents.sendInputEvent({ type: "keyDown", keyCode: "F9" });
  if (!contents.isDestroyed()) contents.sendInputEvent({ type: "keyUp", keyCode: "F9" });
}

const panelView = win => win.contentView.children.find(view =>
  view.webContents && view.webContents !== win.webContents && !view.webContents.isDestroyed());

async function openPanel(win) {
  const label = item => item.label.replaceAll("&", "");
  const menu = await until("native Game pilot menu", () => windowMenus.get(win)?.items.find(item =>
    ["Game pilot", "Pilot gry"].includes(label(item))));
  const open = menu.submenu?.items.find(item => ["Open panel", "Otwórz panel"].includes(label(item)));
  assert.ok(open?.enabled, "Native menu must offer Open panel");
  win.focus();
  await until("foreground game window", () => win.isFocused());
  // Invoke the same MenuItem callback that Windows would dispatch from the menu.
  open.click({}, win, win.webContents);
  const view = await until("attached pilot view", () => panelView(win));
  await until("panel consent button", () => inside(view.webContents, () => {
    const start = document.querySelector("#pilot-start");
    return !!start && !start.hidden && !!start.getClientRects().length;
  }));
  return view;
}

const hasFrame = contents => inside(contents, () => {
  const img = document.querySelector("#pilot-frame");
  return !!img && img.src.startsWith("data:image/jpeg;base64,") && img.complete &&
    img.naturalWidth > 0 && !img.closest("[hidden]") && !!img.getClientRects().length;
});
const selectedTab = game => inside(game, () => document.querySelector('#tabs [data-tab][aria-selected="true"]')?.dataset.tab);
const activeBadge = game => inside(game, () => !!document.getElementById("rotn-pilot-active"));
const blockingOverlays = '#modal, #nickbox, #title, #tw, #twin, #sky, #pausemenu, [aria-modal="true"]';
const panelFeedback = panel => inside(panel, () => document.querySelector(".feedback")?.textContent);

async function openGameTab(win, game, panel, action, tab) {
  await click(win, panel, `[data-pilot-action="${action}"]`);
  try {
    await until(`${action} opens through the pilot`, async () => await selectedTab(game) === tab);
  } catch (error) {
    const state = await inside(game, (tab, blockers) => {
      const target = document.querySelector(`#pcbar [data-pc="${tab}"]`) || document.querySelector(`#tabs [data-tab="${tab}"]`);
      const bounds = target?.getBoundingClientRect();
      const hit = bounds && document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      return {
        selected: document.querySelector('#tabs [aria-selected="true"]')?.dataset.tab,
        blockers: [...document.querySelectorAll(blockers)].map(el => el.id || el.className),
        hit: hit && { id: hit.id, tag: hit.tagName, control: hit.closest("button")?.outerHTML.slice(0, 130) },
      };
    }, tab, blockingOverlays);
    throw new Error(`${error.message}: game ${JSON.stringify(state)}, panel feedback ${JSON.stringify(await panelFeedback(panel))}`, { cause: error });
  }
}

const mark = (contents, x, y, color) => inside(contents, (x, y, color) => {
  const marker = document.createElement("span");
  marker.id = "pilot-capture-test-marker";
  Object.assign(marker.style, {
    position: "fixed", left: `${x}px`, top: `${y}px`, width: "40px", height: "40px",
    background: color, pointerEvents: "none", zIndex: "2147483647",
  });
  document.documentElement.append(marker);
}, x, y, color);

async function checkCapture(win, view, game) {
  const panel = view.webContents;
  const bounds = view.getBounds();
  const x = bounds.x + 18, y = bounds.y + 48;
  const viewport = await inside(game, () => ({ width: innerWidth, height: innerHeight }));
  // Both markers occupy the same window coordinates. A window-wide capture would show magenta.
  await mark(game, x, y, "rgb(11,253,29)");
  await mark(panel, 18, 48, "rgb(247,0,254)");
  try {
    await click(win, panel, "#pilot-start");
    await until("decoded, visible game frame", () => hasFrame(panel));
    await until("actual game marker and no panel marker in the live frame", () => inside(panel, (x, y, viewport) => {
      const frame = document.querySelector("#pilot-frame");
      if (!frame?.naturalWidth || !frame.complete) return false;
      const canvas = document.createElement("canvas");
      canvas.width = frame.naturalWidth;
      canvas.height = frame.naturalHeight;
      const context = canvas.getContext("2d");
      context.drawImage(frame, 0, 0);
      const pixel = context.getImageData(Math.round(x * canvas.width / viewport.width),
        Math.round(y * canvas.height / viewport.height), 1, 1).data;
      return pixel[0] < 50 && pixel[1] > 215 && pixel[2] < 65;
    }, x + 20, y + 20, viewport));
  } finally {
    for (const contents of [game, panel]) {
      if (!contents.isDestroyed()) await inside(contents, () => document.getElementById("pilot-capture-test-marker")?.remove());
    }
  }
}

async function activate(win, game, view) {
  await click(win, view.webContents, "#pilot-start");
  await until("fresh consent produces a new frame", () => hasFrame(view.webContents));
  await until("visible running badge in the game", () => activeBadge(game));
}

async function expectStopped(win, game, panel, reason) {
  await until(`${reason} closes and disposes the pilot`, () => panel.isDestroyed() && !panelView(win));
  await until(`${reason} clears the badge`, async () => !(await activeBadge(game)));
}

async function gameFixture(win) {
  const game = win.webContents;
  await until("real game title", () => inside(game, () => !!document.querySelector(".press[data-t=menu]")), 35_000);
  assert.match(game.getURL(), /^app:\/\/game\/index\.html\?/);
  // Use one isolated save created by the actual game, then load it via Continue.
  await inside(game, () => {
    PATCHNOTES.markSeen(); // Character creation does this before saving a new hero.
    Store.save(G.newSave(Store.uid, "Pilot Tester", "nord"));
    const prefs = JSON.parse(localStorage.getItem("rotn_prefs") || "{}");
    localStorage.setItem("rotn_prefs", JSON.stringify({ ...prefs, tbGames: false }));
  });
  await win.loadURL(game.getURL());
  await click(win, game, ".press[data-t=menu]");
  await click(win, game, ".mi[data-t=continue]");
  await until("game screen after Continue", () => selectedTab(game));
  await until("ready game without a blocking overlay", () => inside(game, blockers =>
    !PATCHNOTES.unseen() && !document.querySelector(blockers), blockingOverlays));
  return game;
}

async function checkFightControls(win, game, panel) {
  await inside(game, () => {
    const hero = window.__dbg.save();
    const foe = D.ENCOUNTERS.find(encounter => encounter.name === "Skeever");
    const fight = new G.Fight(hero, { ...foe, health: 500, damage: 0, noGroup: true });
    const combat = new TB.Session(fight, { trySneak: false });
    TB.play(combat, {}, () => {});
  });
  const ready = action => inside(game, action => [...document.querySelectorAll(`#tbf button[data-tba="${action}"]`)]
    .some(button => !button.disabled && button.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })), action);
  try {
    await until("ready Attack control in the actual game", () => ready("attack"));
    await click(win, panel, '[data-pilot-action="attack"]');
    await until("the fight engine records the player attack", () => inside(game, () => TB.session.ev.some(event =>
      event.kind === "me" && event.a === "attack")));
    await until("ready End turn control in the actual game", () => ready("end"));
    const before = await inside(game, () => TB.session.round);
    await click(win, panel, '[data-pilot-action="end-turn"]');
    await until("the fight engine advances to another round", () => inside(game, before => TB.session.round > before, before));
  } finally {
    await inside(game, () => TB.close());
  }
}

async function foreignRenderer() {
  const preload = path.join(userData, "foreign-preload.cjs");
  fs.writeFileSync(preload, `const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("probePilot", (command, action) => ipcRenderer.invoke("rotn:pilot", command, action));`);
  const win = new BrowserWindow({ show: false, webPreferences: { preload, contextIsolation: true, sandbox: true } });
  await win.loadURL("data:text/html,<title>Unrelated test renderer</title>");
  assert.equal(await inside(win.webContents, () => typeof window.probePilot), "function");
  return win;
}

const foreignRequest = (contents, command, action = null) => inside(contents, async (command, action) => {
  try { return await window.probePilot(command, action); }
  catch { return false; }
}, command, action);

async function run() {
  const win = await until("production game window", () => BrowserWindow.getAllWindows()[0]);
  const game = await gameFixture(win);
  const foreign = await foreignRenderer();
  try {
    const view = await openPanel(win);
    const panel = view.webContents;
    const panelId = panel.id;
    assert.equal(await inside(panel, () => typeof window.require), "undefined");
    assert.equal(await inside(panel, () => typeof window.ipcRenderer), "undefined");
    assert.notEqual(await foreignRequest(foreign.webContents, "start"), true, "Unrelated renderer cannot grant consent");
    await inside(panel, () => document.querySelector("#pilot-start").click());
    await sleep(350);
    assert.equal(await hasFrame(panel), false, "Synthetic click or wrong IPC sender must not start the pilot");
    assert.equal(await inside(panel, () => document.querySelector("#pilot-start").hidden), false);
    assert.equal(await activeBadge(game), false, "Synthetic click or wrong IPC sender must not mark the game active");

    await checkCapture(win, view, game);
    await until("visible running badge in the game", () => activeBadge(game));
    assert.ok(!(await foreignRequest(foreign.webContents, "frame")), "Unrelated renderer cannot read the active game frame");
    const initialTab = await selectedTab(game);
    assert.notEqual(initialTab, "log", "Fixture must begin outside the Journal");
    assert.notEqual(await foreignRequest(foreign.webContents, "action", "journal"), true, "Unrelated renderer cannot issue a game action");
    assert.equal(await selectedTab(game), initialTab, "Denied action must not change the game");

    await inside(game, () => window.__dbg.message("Pilot test dialog", "Close this dialog to continue."));
    await until("blocking game dialog", () => inside(game, () => !!document.querySelector("#modal [aria-modal=true]")));
    await click(win, panel, '[data-pilot-action="journal"]');
    await until("pilot reports the blocked action", async () => ["Action unavailable in the game.", "Polecenie jest niedostępne w grze."]
      .includes(await panelFeedback(panel)));
    assert.equal(await selectedTab(game), initialTab, "Pilot cannot click through a game dialog");
    await click(win, game, "#modal [data-act=close]");
    await until("game dialog is closed", () => inside(game, () => !document.getElementById("modal")));

    await openGameTab(win, game, panel, "journal", "log");
    await openGameTab(win, game, panel, "hero", "hero");
    await openGameTab(win, game, panel, "world", "world");
    await checkFightControls(win, game, panel);
    console.log("Windows pilot: native menu, trusted opt-in, isolated live frame, five game controls, and wrong sender rejection passed");

    sendF9(win, panel);
    await expectStopped(win, game, panel, "F9 in the panel");
    const reopened = await openPanel(win);
    assert.notEqual(reopened.webContents.id, panelId, "A new panel must require fresh consent");
    await sleep(1100);
    assert.equal(await hasFrame(reopened.webContents), false, "Panel must not resume after F9");
    assert.equal(await inside(reopened.webContents, () => document.querySelector("#pilot-stop").hidden), true);
    await activate(win, game, reopened);
    const reopenedPanel = reopened.webContents;
    sendF9(win, game);
    await expectStopped(win, game, reopenedPanel, "F9 in the game");

    const blurred = await openPanel(win);
    await activate(win, game, blurred);
    const blurredPanel = blurred.webContents;
    foreign.show();
    foreign.focus();
    await expectStopped(win, game, blurredPanel, "Loss of game-window focus");
    foreign.hide();

    const minimized = await openPanel(win);
    await activate(win, game, minimized);
    const minimizedPanel = minimized.webContents;
    win.minimize();
    await expectStopped(win, game, minimizedPanel, "Minimizing the game window");
    win.restore();

    const reloaded = await openPanel(win);
    await activate(win, game, reloaded);
    const reloadedPanel = reloaded.webContents;
    game.reload();
    await expectStopped(win, game, reloadedPanel, "Reloading the game");
    await until("title reappears after reload", () => inside(game, () => !!document.querySelector(".press[data-t=menu]")));
    const afterReload = await openPanel(win);
    assert.equal(await hasFrame(afterReload.webContents), false, "Reload must leave consent off");
    console.log("Windows pilot: F9, blur, minimize, and reload all stop the pilot; no resume without fresh consent");
  } finally {
    if (!foreign.isDestroyed()) foreign.destroy();
  }
}

app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest({ urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"] },
    (_details, reply) => reply({ cancel: true }));
});
require("../desktop/main.js");
const watchdog = setTimeout(() => {
  console.error("Windows pilot end-to-end test exceeded its time limit");
  app.exit(1);
}, 180_000);
app.whenReady().then(run).then(() => {
  clearTimeout(watchdog);
  app.exit(0);
}, error => {
  clearTimeout(watchdog);
  console.error(error);
  app.exit(1);
});
