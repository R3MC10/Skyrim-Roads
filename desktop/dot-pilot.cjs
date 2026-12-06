"use strict";

const CHANNEL = "rotn:pilot";
const ACTIONS = new Set(["world", "journal", "hero", "attack", "end-turn"]);
const MCP_ACTIONS = Object.freeze([...ACTIONS, "area", "places", "travel"]);
const OWNER_CLICK = "owner-click";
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

function installDotPilot(win, { ipcMain, createPanel, onStop = () => {}, now = () => performance.now() }) {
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
    if (wasActive) onStop();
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
    if (!foreground() || now() - active.activity >= IDLE_LIMIT) {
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

  async function capture(session) {
    try {
      session.capture ??= game.capturePage();
      const screenshot = await session.capture;
      return current() === session && !screenshot.isEmpty() ? screenshot : null;
    } catch {
      return null;
    } finally {
      session.capture = null;
    }
  }

  async function frame(session) {
    const screenshot = await capture(session);
    if (!screenshot || current() !== session) return null;
    const image = screenshot.resize({ width: Math.min(540, screenshot.getSize().width) });
    return "data:image/jpeg;base64," + image.toJPEG(72).toString("base64");
  }

  function perform(session, action, point, local = false) {
    if (pending) return false;
    if (local) session.activity = now();
    return new Promise(resolve => {
      pending = { id: ++requestId, session, action, local, resolve, allowed: false, timeout: setTimeout(() => finishAction(false), 1000) };
      game.send("rotn:pilot-action", { session: session.id, request: pending.id, action, point });
    });
  }

  ipcMain.handle(CHANNEL, async (event, operation, action) => {
    if (!panel || !ownFrame(event, panel.webContents, PANEL_URL)) return false;
    if (operation === "stop") { stop(); return true; }
    if (!foreground()) return false;
    if (operation === "start") {
      if (active) return false;
      active = { id: ++sessionId, activity: now(), grantedAt: Date.now() };
      timer = setInterval(current, 250);
      game.send("rotn:pilot-state", active.id);
      return true;
    }
    const session = current();
    if (!session) return false;
    if (operation === "frame") return frame(session);
    return operation === "action" && ACTIONS.has(action) && perform(session, action, undefined, true);
  });

  // Check again in the main process just before the game invokes a real control.
  function permit(event, id, request, action) {
    const session = ownFrame(event, game, game.getURL()) && inGame() ? current() : null;
    const allowed = Boolean(session && pending && pending.session === session && !pending.allowed &&
      id === session.id && request === pending.id && action === pending.action);
    if (allowed) pending.allowed = true;
    event.returnValue = allowed;
  }

  function result(event, id, request, action, ok) {
    if (!ownFrame(event, game, game.getURL()) || !inGame()) return;
    if (pending?.allowed && pending.session === current() &&
        id === active?.id && request === pending?.id && action === pending?.action) {
      if (ok === true && !pending.local) active.activity = now();
      finishAction(ok === true);
    }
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
  const owner = {
    status() {
      const session = current();
      return { id: session?.id ?? null, grantedAt: session?.grantedAt, size: win.isDestroyed() ? [0, 0] : win.getContentSize() };
    },
    async capture(id) {
      const session = current();
      if (!session || session.id !== id) return null;
      const screenshot = await capture(session);
      return screenshot && current() === session ? screenshot.toJPEG(68) : null;
    },
    async click(id, point) {
      const session = current();
      return Boolean(session && session.id === id && await perform(session, OWNER_CLICK, point));
    },
    async action(id, action, target) {
      const session = current();
      if (!session || session.id !== id || !MCP_ACTIONS.includes(action)) return false;
      return Boolean(await perform(session, action, target));
    },
    stop(id) { if (active?.id === id) stop(); },
  };
  return { open, stop, isActive: () => Boolean(current()), owner };
}

module.exports = { installDotPilot, gameURL, PANEL_URL, MCP_ACTIONS };
