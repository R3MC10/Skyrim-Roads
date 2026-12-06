"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { installDotPilot, gameURL, PANEL_URL } = require("../desktop/dot-pilot.cjs");

const GAME = "app://game/index.html?pc=setup";

function contents(url) {
  const events = new EventEmitter();
  return Object.assign(events, {
    mainFrame: { url },
    getURL: () => events.mainFrame.url,
    isLoadingMainFrame: () => false,
    isDestroyed: () => Boolean(events.destroyed),
    close: () => { events.destroyed = true; events.emit("destroyed"); },
    loadURL: async target => { events.mainFrame.url = target; },
    setWindowOpenHandler() {},
    session: { setPermissionRequestHandler() {}, setPermissionCheckHandler() {}, webRequest: { onBeforeRequest() {} } },
  });
}

function eventFor(sender, senderFrame = sender.mainFrame) {
  return { sender, senderFrame };
}

function fixture(t) {
  const game = contents(GAME);
  const win = Object.assign(new EventEmitter(), {
    webContents: game,
    isDestroyed: () => Boolean(win.destroyed),
    isVisible: () => true,
    isFocused: () => !win.blurred,
    isMinimized: () => false,
    getContentSize: () => [1280, 860],
    contentView: { addChildView() {}, removeChildView() {} },
  });
  const commands = [];
  const ipc = new EventEmitter();
  const emit = ipc.emit.bind(ipc);
  ipc.emit = (name, event, ...args) => {
    if (name === "rotn:pilot-permit") {
      let replied = false;
      let reply;
      Object.defineProperty(event, "returnValue", {
        configurable: true,
        get: () => reply,
        set: value => {
          assert.equal(replied, false, "Electron sends the reply on the first assignment");
          replied = true;
          reply = value;
        },
      });
    }
    return emit(name, event, ...args);
  };
  ipc.handle = (_name, handler) => { ipc.request = handler; };
  ipc.removeHandler = () => { delete ipc.request; };
  game.send = (name, value) => commands.push({ name, value });
  let time = 0, panel;
  const pilot = installDotPilot(win, {
    ipcMain: ipc,
    createPanel: () => ({ webContents: panel = contents(PANEL_URL), setBounds() {} }),
    now: () => time,
  });
  t.after(() => win.emit("closed"));
  const request = (...args) => ipc.request(eventFor(panel), ...args);
  const f9 = () => game.emit("before-input-event", { preventDefault() {} }, { type: "keyDown", key: "F9" });
  return { pilot, win, game, ipc, commands, request, f9, advance: ms => { time += ms; } };
}

const image = {
  isEmpty: () => false,
  getSize: () => ({ width: 1280, height: 860 }),
  resize: function ({ width }) { assert.equal(width, 540); return this; },
  toJPEG: () => Buffer.from([255, 216, 255, 217]),
};

test("only the top-level local game and its own panel can participate", async t => {
  assert.ok(gameURL(GAME));
  assert.ok(!gameURL("https://game/index.html"));
  assert.ok(!gameURL("app://game/elsewhere"));
  const f = fixture(t);
  assert.equal(await f.ipc.request(eventFor(f.game), "start"), false);
  assert.ok(f.pilot.open());
  assert.equal(await f.request("frame"), false);
  assert.equal(await f.request("action", "world"), false);
  assert.equal(await f.ipc.request(eventFor(f.game), "start"), false);
  assert.equal(await f.request("start"), true);
  assert.equal(await f.ipc.request(eventFor(f.game), "frame"), false);
  assert.equal(await f.request("action", { action: "world" }), false);
  assert.equal(await f.request("action", "open-file"), false);
  assert.equal(await f.request("action", "click"), false);
  f.game.capturePage = async () => image;
  assert.match(await f.request("frame"), /^data:image\/jpeg;base64,/);
});

test("actions require a fresh single-use permit from the game frame", async t => {
  const f = fixture(t);
  f.pilot.open();
  await f.request("start");
  const attempt = f.request("action", "journal");
  const { session, request } = f.commands.at(-1).value;
  const child = eventFor(f.game, { url: GAME });
  f.ipc.emit("rotn:pilot-permit", child, session, request, "journal");
  assert.equal(child.returnValue, false);
  const sender = eventFor(f.game);
  f.ipc.emit("rotn:pilot-permit", sender, session, request, "hero");
  assert.equal(sender.returnValue, false);
  f.ipc.emit("rotn:pilot-permit", sender, session, request, "journal");
  assert.equal(sender.returnValue, true);
  f.ipc.emit("rotn:pilot-permit", sender, session, request, "journal");
  assert.equal(sender.returnValue, false);
  f.ipc.emit("rotn:pilot-result", sender, session, request, "journal", true);
  assert.equal(await attempt, true);
  const second = f.request("action", "journal");
  f.ipc.emit("rotn:pilot-permit", sender, session, request, "journal");
  assert.equal(sender.returnValue, false, "an older request cannot act in a newer transaction");
  f.f9();
  assert.equal(await second, false);
});

test("F9 discards an in-flight frame and a fresh panel needs consent", async t => {
  const f = fixture(t);
  f.pilot.open();
  await f.request("start");
  let captured;
  f.game.capturePage = () => new Promise(resolve => { captured = resolve; });
  const preview = f.request("frame");
  f.f9();
  captured(image);
  assert.equal(await preview, null);
  assert.equal(f.pilot.isActive(), false);
  assert.equal(await f.request("action", "world"), false);
  assert.ok(f.pilot.open());
  assert.equal(await f.request("frame"), false);
});

test("the owner path uses the same consent and cannot be invoked by the panel", async t => {
  const f = fixture(t);
  const { owner } = f.pilot;
  const point = { x: 0.25, y: 0.5 };
  assert.equal(await owner.click(null, point), false);
  assert.equal(await owner.capture(null), null);
  assert.ok(f.pilot.open());
  assert.equal(await f.request("start"), true);
  assert.equal(await f.request("action", "owner-click"), false);
  const { id } = owner.status();
  f.game.capturePage = async () => image;
  assert.deepEqual(await owner.capture(id), image.toJPEG());
  const attempt = owner.click(id, point);
  const { session, request, action, point: position } = f.commands.at(-1).value;
  assert.deepEqual({ session, action, position }, { session: id, action: "owner-click", position: point });
  const sender = eventFor(f.game);
  f.ipc.emit("rotn:pilot-permit", sender, session, request, action);
  assert.equal(sender.returnValue, true);
  f.ipc.emit("rotn:pilot-result", sender, session, request, action, true);
  assert.equal(await attempt, true);

  f.f9();
  assert.equal(await owner.click(id, point), false);
  assert.equal(await owner.capture(id), null);
  assert.ok(f.pilot.open());
  assert.equal(await f.request("start"), true);
  assert.notEqual(owner.status().id, id);
  assert.equal(await owner.click(id, point), false);
});

test("MCP actions use the current grant and extend it only when the game accepts them", async t => {
  const f = fixture(t);
  const { owner } = f.pilot;
  assert.equal(await owner.action(null, "journal"), false);
  assert.ok(f.pilot.open());
  assert.equal(await f.request("start"), true);
  const { id } = owner.status();
  assert.equal(await owner.action(id, "owner-click"), false);
  assert.equal(await f.request("action", "travel"), false);
  const sender = eventFor(f.game);

  async function travel(ok) {
    const attempt = owner.action(id, "travel", "Riverwood");
    const { session, request, action, point } = f.commands.at(-1).value;
    assert.deepEqual({ session, action, point }, { session: id, action: "travel", point: "Riverwood" });
    f.ipc.emit("rotn:pilot-permit", sender, session, request, action);
    assert.equal(sender.returnValue, true);
    f.ipc.emit("rotn:pilot-result", sender, session, request, action, ok);
    assert.equal(await attempt, ok);
  }

  f.advance(150_000);
  await travel(true);
  f.advance(150_000);
  await travel(false);
  f.advance(30_000);
  assert.equal(await owner.action(id, "journal"), false);
  assert.equal(owner.status().id, null);
});

test("passive previews never extend the idle consent limit", async t => {
  const f = fixture(t);
  f.pilot.open();
  await f.request("start");
  f.game.capturePage = async () => image;
  f.advance(179_999);
  assert.match(await f.request("frame"), /^data:image\/jpeg;base64,/);
  f.advance(1);
  assert.equal(await f.request("frame"), false);
  assert.equal(f.pilot.isActive(), false);
});

test("an active pilot session continues past fifteen minutes", async t => {
  const f = fixture(t);
  assert.ok(f.pilot.open());
  assert.equal(await f.request("start"), true);
  f.game.capturePage = async () => image;
  for (let i = 0; i < 8; i++) {
    f.advance(120_000);
    assert.equal(f.pilot.isActive(), true, "regular activity keeps the session open");
    const attempt = f.request("action", "world");
    const { session, request } = f.commands.at(-1).value;
    const sender = eventFor(f.game);
    f.ipc.emit("rotn:pilot-permit", sender, session, request, "world");
    f.ipc.emit("rotn:pilot-result", sender, session, request, "world", true);
    assert.equal(await attempt, true);
  }
  assert.match(await f.request("frame"), /^data:image\/jpeg;base64,/);
});

test("blur, minimize, navigation, and close discard consent", async t => {
  const f = fixture(t);
  for (const event of ["blur", "hide", "minimize", "close"]) {
    assert.ok(f.pilot.open());
    await f.request("start");
    f.win.emit(event);
    assert.equal(await f.request("action", "world"), false);
  }
  assert.ok(f.pilot.open());
  await f.request("start");
  f.game.emit("did-start-navigation", {}, GAME, false, true);
  assert.equal(f.pilot.isActive(), false);
  assert.equal(await f.request("frame"), false);
});
