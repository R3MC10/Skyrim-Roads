"use strict";

// This fixture is launched with --dot-mcp by the real MCP stdio client. Its
// separate temp-file channel represents the owner operating the native panel.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain, nativeImage, session } = require("electron");

assert.equal(process.platform, "win32");
assert.ok(process.argv.includes("--dot-mcp"));
assert.ok(process.env.ROTN_USER_DATA && process.env.ROTN_MCP_E2E_CONTROL);
const control = process.env.ROTN_MCP_E2E_CONTROL;
assert.equal(path.dirname(control), path.dirname(process.env.ROTN_USER_DATA));

const menus = new WeakMap();
const setMenu = BrowserWindow.prototype.setMenu;
BrowserWindow.prototype.setMenu = function (menu) {
  const result = setMenu.call(this, menu);
  menus.set(this, menu);
  return result;
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(description, check, timeout = 20_000) {
  const deadline = Date.now() + timeout;
  do {
    const value = await check();
    if (value) return value;
    await sleep(50);
  } while (Date.now() < deadline);
  throw new Error(`Timed out waiting for ${description}`);
}

function write(name, data) {
  const file = path.join(control, name);
  fs.writeFileSync(file + ".tmp", JSON.stringify(data), { flag: "wx" });
  fs.renameSync(file + ".tmp", file);
}

const stdio = () => ({
  stdin: { type: process.stdin.constructor.name, ended: process.stdin.readableEnded, destroyed: process.stdin.destroyed },
  stdout: { type: process.stdout.constructor.name, ended: process.stdout.writableEnded, destroyed: process.stdout.destroyed },
});
write("fixture-launch.json", { mcp: process.argv.includes("--dot-mcp"), stdio: stdio() });
app.once("before-quit", () => write("fixture-quitting.json", { stdio: stdio() }));
process.stdin.once("end", () => write("fixture-stdin-end.json", { stdio: stdio() }));
process.stdin.once("error", error => write("fixture-stdin-error.json", { error: error.message }));
process.stdout.once("error", error => write("fixture-stdout-error.json", { error: error.message }));

const inside = (contents, fn, ...args) => contents.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);
const badge = game => inside(game, () => document.querySelector("#rotn-pilot-active")?.textContent.trim() || "");
const selected = game => inside(game, () => document.querySelector('#tabs [data-tab][aria-selected="true"]')?.dataset.tab || "");
const panelOf = win => win.contentView.children.find(view =>
  view.webContents && view.webContents !== win.webContents && !view.webContents.isDestroyed());

async function click(win, contents, selector) {
  const point = await waitFor(`clickable ${selector}`, () => inside(contents, selector => {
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

async function openPanel(win) {
  const label = item => item.label.replaceAll("&", "");
  const menu = await waitFor("native pilot menu", () => menus.get(win)?.items.find(item =>
    ["Game pilot", "Pilot gry"].includes(label(item))));
  const entry = menu.submenu?.items.find(item => ["Open panel", "Otwórz panel"].includes(label(item)));
  assert.ok(entry?.enabled);
  win.focus();
  const game = win.webContents;
  const state = () => ({ visible: win.isVisible(), focused: win.isFocused(), minimized: win.isMinimized(),
    loading: game.isLoadingMainFrame(), url: game.getURL() });
  const view = await waitFor("attached pilot panel", () => {
    const { visible, focused, minimized, loading, url } = state();
    if (!panelOf(win) && visible && focused && !minimized && !loading && url.startsWith("app://game/index.html")) {
      entry.click({}, win, game);
    }
    return panelOf(win);
  }).catch(error => { throw new Error(`${error.message} (${JSON.stringify(state())})`, { cause: error }); });
  const consent = await waitFor("visible native consent", () => inside(view.webContents, () => {
    const start = document.querySelector("#pilot-start");
    return start && !start.hidden && start.getClientRects().length &&
      document.querySelector("main > h1 + p")?.textContent;
  }));
  return { view, consent };
}

async function makeHero(win) {
  const game = win.webContents;
  await waitFor("production game title", () => inside(game, () =>
    Boolean(document.querySelector(".press[data-t=menu]"))), 35_000);
  assert.match(game.getURL(), /^app:\/\/game\/index\.html\?/);
  await inside(game, () => {
    PATCHNOTES.markSeen();
    Store.save(G.newSave(Store.uid, "MCP Tester", "nord"));
  });
  await win.loadURL(game.getURL());
  await click(win, game, ".press[data-t=menu]");
  await click(win, game, '.mi[data-t="continue"]');
  await waitFor("loaded game without blocking dialog", () => inside(game, () =>
    !!document.querySelector('#tabs [data-tab][aria-selected="true"]') && !PATCHNOTES.unseen() &&
    !document.querySelector('#modal, #nickbox, #title, #tw, #twin, #sky, #pausemenu, [aria-modal="true"]')));
  return game;
}

const mark = (contents, x, y, color) => inside(contents, async (x, y, color) => {
  const id = "mcp-capture-test-marker";
  document.getElementById(id)?.remove();
  const marker = document.createElement("span");
  marker.id = id;
  Object.assign(marker.style, {
    position: "fixed", left: `${x}px`, top: `${y}px`, width: "40px", height: "40px",
    background: color, pointerEvents: "none", zIndex: "2147483647",
  });
  document.documentElement.append(marker);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}, x, y, color);
const removeMark = contents => inside(contents, () => document.getElementById("mcp-capture-test-marker")?.remove());

async function verifyFrame(game, data, position) {
  const jpeg = Buffer.from(data, "base64");
  assert.deepEqual([...jpeg.subarray(0, 2), ...jpeg.subarray(-2)], [0xff, 0xd8, 0xff, 0xd9]);
  const frame = nativeImage.createFromBuffer(jpeg);
  assert.equal(frame.isEmpty(), false);
  const full = nativeImage.createFromBuffer((await game.capturePage()).toJPEG(68));
  assert.deepEqual(frame.getSize(), full.getSize(), "The MCP JPEG uses the full game capture dimensions");
  assert.equal(await inside(game, async (uri, { x, y }) => {
    const image = new Image();
    image.src = uri;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const pixel = context.getImageData(Math.round(x * canvas.width / innerWidth),
      Math.round(y * canvas.height / innerHeight), 1, 1).data;
    return pixel[0] < 50 && pixel[1] > 215 && pixel[2] < 65;
  }, `data:image/jpeg;base64,${data}`, position), true,
  "The captured JPEG contains the real green game marker underneath the magenta panel marker");
}

async function run() {
  const win = await waitFor("production main window", () => BrowserWindow.getAllWindows()[0]);
  await waitFor("visible production main window", () => win.isVisible() && !win.isMinimized());
  const game = await makeHero(win);
  const journalEvents = [];
  ipcMain.on("rotn:pilot-permit", (event, _session, request, action) => {
    if (event.sender === game && action === "journal") journalEvents.push({ permit: request, at: Date.now() });
  });
  ipcMain.on("rotn:pilot-result", (event, _session, request, action, result) => {
    if (event.sender === game && action === "journal") journalEvents.push({ request, result, at: Date.now() });
  });
  async function journalState() {
    const native = { visible: win.isVisible(), focused: win.isFocused(), minimized: win.isMinimized(), loading: game.isLoadingMainFrame() };
    const renderer = await inside(game, () => {
      const describe = el => el && { tag: el.tagName, id: el.id, classes: el.getAttribute("class") };
      const blockers = [...document.querySelectorAll('#modal, #nickbox, #title, #tw, #twin, #sky, #pausemenu, [aria-modal="true"], #tbf, #tbwatch')].map(describe);
      const controls = [...document.querySelectorAll('#pcbar button[data-pc="log"], #tabs button[data-tab="log"]')].map(button => {
        const { x, y, width, height } = button.getBoundingClientRect();
        const hit = document.elementFromPoint(x + width / 2, y + height / 2);
        const visible = button.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true });
        const disabled = button.disabled || !!button.closest("[hidden], [inert]");
        return { parent: button.closest("#pcbar, #tabs").id, rect: [x, y, width, height],
          disabled, visible, hit: describe(hit), ready: !disabled && visible && button.contains(hit) };
      });
      return { hidden: document.hidden, blockers, controls };
    });
    const ready = native.visible && native.focused && !native.minimized && !native.loading &&
      !renderer.hidden && !renderer.blockers.length && renderer.controls.some(control => control.ready);
    return { native, renderer, ready };
  }
  write("ready.json", { tab: await selected(game), size: win.getContentSize() });
  let panel, marker;
  async function processCommand(command) {
    switch (command.kind) {
      case "open": {
        const { view, consent } = await openPanel(win);
        panel = view.webContents;
        return { consent, panelId: panel.id };
      }
      case "allow":
        await click(win, panel, "#pilot-start");
        return { badge: await waitFor("active game badge", () => badge(game)), tab: await selected(game) };
      case "markFrame": {
        const bounds = panelOf(win).getBounds();
        await mark(game, bounds.x + 18, bounds.y + 48, "rgb(11,253,29)");
        await mark(panel, 18, 48, "rgb(247,0,254)");
        marker = { x: bounds.x + 38, y: bounds.y + 68 };
        return true;
      }
      case "verifyFrame":
        assert.ok(marker);
        await verifyFrame(game, command.data, marker);
        await removeMark(game);
        await removeMark(panel);
        return true;
      case "journal":
        return waitFor("real game Journal", async () => await selected(game) === "log");
      case "journalReady": {
        const initial = await journalState();
        let current = initial;
        await waitFor("available Journal button", async () => {
          current = await journalState();
          return current.ready;
        }).catch(error => { throw new Error(`${error.message}: ${JSON.stringify(current)}`, { cause: error }); });
        return { initial, current };
      }
      case "journalTrace":
        return { state: await journalState(), events: journalEvents };
      case "inspect":
        return { tab: await selected(game), badge: await badge(game) };
      case "f9":
        win.focus();
        game.focus();
        game.sendInputEvent({ type: "keyDown", keyCode: "F9" });
        game.sendInputEvent({ type: "keyUp", keyCode: "F9" });
        await waitFor("F9 destroys panel and clears game badge", async () =>
          panel.isDestroyed() && !panelOf(win) && !(await badge(game)));
        return true;
      case "watchDisconnect": {
        // Reply before the SDK closes STDIN. Only observe production's normal
        // app quit here, so a client-side forced kill cannot pass the test.
        const tab = await selected(game);
        assert.ok(!win.isDestroyed() && !panel.isDestroyed() && await badge(game));
        app.once("quit", (_event, exitCode) => {
          write("disconnected.json", {
            exitCode, windowClosed: win.isDestroyed(), panelClosed: panel.isDestroyed(), tab,
          });
        });
        return true;
      }
      default:
        throw new Error(`Unknown fixture command ${command.kind}`);
    }
  }

  for (let seq = 1; ; seq++) {
    const file = path.join(control, `request-${seq}.json`);
    const command = await waitFor(`fixture command ${seq}`, () =>
      fs.existsSync(file) && JSON.parse(fs.readFileSync(file, "utf8")), 75_000);
    const result = await processCommand(command);
    write(`response-${seq}.json`, result);
  }
}

function fail(error) {
  try { write("fixture-error.json", { error: error.stack || String(error) }); } catch { /* report on stderr */ }
  console.error(error);
  app.exit(1);
}

app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest({ urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"] },
    (_details, respond) => respond({ cancel: true }));
});
require("../desktop/main.js");
const watchdog = setTimeout(() => fail(new Error("Native MCP fixture watchdog elapsed")), 160_000);
watchdog.unref();
app.whenReady().then(run).catch(fail);
