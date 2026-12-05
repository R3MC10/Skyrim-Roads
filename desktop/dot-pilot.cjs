"use strict";

const CHANNEL = "rotn:pilot";
const ACTIONS = new Set(["world", "journal", "hero", "attack", "end-turn"]);
const SESSION_LIMIT = 15 * 60 * 1000;
const IDLE_LIMIT = 3 * 60 * 1000;
const PANEL_URL = "data:text/html;charset=utf-8," + encodeURIComponent(
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'"><body></body>'
);

function gameURL(url) {
  try {
    const page = new URL(url);
    return page.protocol === "app:" && page.host === "game" && page.pathname === "/index.html";
  } catch {
    return false;
  }
}

function installDotPilot(win, { ipcMain, createPanel, now = () => performance.now() }) {
  const game = win.webContents;
  let panel = null;
  let active = null;
  let sessionId = 0;
  let pending = null;
  let requestId = 0;
  let timer = null;
  let closed = false;

  function inGame() {
    return !closed && !win.isDestroyed() && !game.isDestroyed() && !game.isLoadingMainFrame() && gameURL(game.getURL());
  }

  function foreground() {
    return inGame() && win.isVisible() && win.isFocused() && !win.isMinimized();
  }

  function stop() {
    const view = panel;
    const wasActive = active !== null;
    panel = active = null;
    clearInterval(timer);
    timer = null;
    finishAction(false);
    if (wasActive && !game.isDestroyed()) game.send("rotn:pilot-state", null);
    if (view) {
      if (!win.isDestroyed()) win.contentView.removeChildView(view);
      if (!view.webContents.isDestroyed()) view.webContents.close();
    }
  }

  function finishAction(ok) {
    if (!pending) return;
    const { resolve, timeout } = pending;
    pending = null;
    clearTimeout(timeout);
    resolve(ok);
  }

  function current() {
    if (!active) return null;
    const time = now();
    if (!foreground() || time - active.started >= SESSION_LIMIT || time - active.activity >= IDLE_LIMIT) {
      stop();
    }
    return active;
  }

  function layout() {
    if (!panel) return;
    const [width, height] = win.getContentSize();
    const panelWidth = Math.min(width, 340, Math.max(212, Math.floor(width * 0.38)));
    panel.setBounds({ x: width - panelWidth, y: 0, width: panelWidth, height: Math.min(height, 520) });
  }

  function ownFrame(event, contents, url) {
    return event.sender === contents && event.senderFrame === contents.mainFrame && event.senderFrame?.url === url;
  }

  function onF9(event, input) {
    if (panel && input.type === "keyDown" && input.key === "F9") {
      event.preventDefault();
      stop();
    }
  }

  function open() {
    if (panel || !foreground()) return false;
    const view = createPanel();
    const contents = view.webContents;
    panel = view;
    contents.setWindowOpenHandler(() => ({ action: "deny" }));
    contents.session.setPermissionRequestHandler((_contents, _permission, finish) => finish(false));
    contents.session.setPermissionCheckHandler(() => false);
    contents.session.webRequest.onBeforeRequest((details, finish) => {
      finish({ cancel: details.url !== PANEL_URL && !details.url.startsWith("data:image/jpeg;base64,") });
    });
    const deny = event => event.preventDefault();
    contents.on("will-frame-navigate", deny);
    contents.on("will-attach-webview", deny);
    contents.on("before-input-event", onF9);
    const panelGone = () => { if (panel === view) stop(); };
    contents.once("render-process-gone", panelGone);
    contents.once("destroyed", panelGone);
    win.contentView.addChildView(view);
    layout();
    contents.loadURL(PANEL_URL).catch(panelGone);
    return true;
  }

  async function frame(session) {
    if (session.capturing) return null;
    session.capturing = true;
    try {
      const screenshot = await game.capturePage();
      if (current() !== session || screenshot.isEmpty()) return null;
      const image = screenshot.resize({ width: Math.min(540, screenshot.getSize().width) });
      return "data:image/jpeg;base64," + image.toJPEG(72).toString("base64");
    } catch {
      return null;
    } finally {
      session.capturing = false;
    }
  }

  ipcMain.handle(CHANNEL, async (event, operation, action) => {
    if (!panel || !ownFrame(event, panel.webContents, PANEL_URL)) return false;
    if (operation === "stop") { stop(); return true; }
    if (!foreground()) return false;
    if (operation === "start") {
      if (active) return false;
      const time = now();
      active = { id: ++sessionId, started: time, activity: time };
      timer = setInterval(current, 250);
      game.send("rotn:pilot-state", active.id);
      return true;
    }
    const session = current();
    if (!session) return false;
    if (operation === "frame") return frame(session);
    if (operation !== "action" || !ACTIONS.has(action) || pending) return false;
    session.activity = now();
    return new Promise(resolve => {
      pending = { id: ++requestId, session, action, resolve, allowed: false, timeout: setTimeout(() => finishAction(false), 1000) };
      game.send("rotn:pilot-action", { session: session.id, request: pending.id, action });
    });
  });

  // Check again in the main process just before the game invokes a real control.
  function permit(event, id, request, action) {
    event.returnValue = false;
    if (!ownFrame(event, game, game.getURL()) || !inGame()) return;
    const session = current();
    if (!session || !pending || pending.session !== session || pending.allowed ||
        id !== session.id || request !== pending.id || action !== pending.action) return;
    pending.allowed = true;
    event.returnValue = true;
  }

  function result(event, id, request, action, ok) {
    if (!ownFrame(event, game, game.getURL()) || !inGame()) return;
    if (pending?.allowed && pending.session === current() &&
        id === active?.id && request === pending?.id && action === pending?.action) finishAction(ok === true);
  }

  ipcMain.on("rotn:pilot-permit", permit);
  ipcMain.on("rotn:pilot-result", result);
  game.on("before-input-event", onF9);
  game.on("did-start-navigation", (_event, _url, isSameDocument, isMainFrame) => {
    if (isMainFrame && !isSameDocument) stop();
  });
  game.on("render-process-gone", stop);
  for (const event of ["blur", "hide", "minimize", "close"]) win.on(event, stop);
  win.on("resize", layout);
  win.once("closed", () => {
    closed = true;
    stop();
    ipcMain.removeHandler(CHANNEL);
    ipcMain.removeListener("rotn:pilot-permit", permit);
    ipcMain.removeListener("rotn:pilot-result", result);
  });
  return { open, stop, isActive: () => Boolean(current()) };
}

module.exports = { installDotPilot, gameURL, PANEL_URL };
