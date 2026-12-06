"use strict";

const assert = require("node:assert/strict");
const { generateKeyPairSync, sign } = require("node:crypto");
const fsSync = require("node:fs");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");
const { test } = require("node:test");
const { installOwnerPilot } = require("../desktop/pilot-owner.cjs");

const pollMs = 5;

async function readJSON(file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function replaceCommand(source, destination) {
  const end = performance.now() + 1000;
  for (;;) {
    try {
      await fs.rename(source, destination);
      return;
    } catch (error) {
      if (!["EPERM", "EBUSY", "EACCES"].includes(error.code) || performance.now() >= end) throw error;
      await delay(pollMs);
    }
  }
}

async function until(description, check) {
  const end = performance.now() + 2000;
  do {
    const value = await check();
    if (value) return value;
    await delay(pollMs);
  } while (performance.now() < end);
  assert.fail(description);
}

async function fixture(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "roads-owner-pilot-"));
  const owner = generateKeyPairSync("ed25519");
  const ownerKey = owner.publicKey.export({ type: "spki", format: "der" }).toString("base64");
  const file = name => path.join(directory, name);
  const clicks = [];
  const stops = [];
  const jpeg = Buffer.from([255, 216, 42, 255, 217]);
  let time = 1796500000000;
  let consent = null;
  let grantedAt;
  let capture = async () => jpeg;
  let seq = 0;
  const service = installOwnerPilot({
    directory, ownerKey, pollMs, now: () => time,
    pilot: {
      status: () => ({ id: consent, size: [400, 300], grantedAt }),
      capture: id => capture(id),
      async click(id, coords) { clicks.push({ id, coords }); return consent === id; },
      stop(id) { stops.push(id); if (consent === id) consent = null; },
    },
  });
  t.after(async () => {
    await service.close();
    await fs.rm(directory, { recursive: true, force: true });
  });
  await service.ready;
  const { session } = await readJSON(file("session.json"));
  assert.match(session, /^[A-Za-z0-9_-]+$/);

  async function send(action, options = {}) {
    const currentSeq = options.seq ?? ++seq;
    const message = JSON.stringify({ session: options.session ?? session, seq: currentSeq, at: options.at ?? time, action });
    const signature = sign(null, Buffer.from(message), options.key ?? owner.privateKey).toString("base64url");
    await fs.writeFile(file("test-command.tmp"), JSON.stringify({ message, signature }));
    await replaceCommand(file("test-command.tmp"), file("command.json"));
    return currentSeq;
  }
  async function request(action, options) {
    const expected = await send(action, options);
    return until(`no reply to ${action.kind} (${expected})`, async () => {
      const reply = await readJSON(file("reply.json"));
      if (reply?.seq === expected) {
        assert.equal(reply.session, session);
        return reply;
      }
    });
  }

  return { file, service, request, send, clicks, stops, jpeg,
    consent(id) { consent = id; grantedAt = time; },
    now: () => time,
    advance(ms) { time += ms; },
    captureWith(callback) { capture = callback; },
  };
}

test("owner may observe status before consent, then only controls the matching live consent", async t => {
  const f = await fixture(t);
  const status = await f.request({ kind: "status" });
  assert.equal(status.ok, true);
  assert.equal(status.active, false);
  assert.equal(status.armed, false);
  assert.deepEqual(status.size, [400, 300]);
  assert.equal((await f.request({ kind: "start" })).ok, false);
  assert.equal((await f.request({ kind: "frame" })).ok, false);
  f.consent(7);
  assert.equal((await f.request({ kind: "status" })).armed, true);
  assert.equal((await f.request({ kind: "start" })).active, true);
  const click = { kind: "click", x: 0.25, y: 0.75 };
  assert.equal((await f.request(click)).ok, true);
  assert.deepEqual(f.clicks, [{ id: 7, coords: { x: 0.25, y: 0.75 } }]);
  assert.equal((await f.request({ kind: "frame" })).captured, true);
  assert.deepEqual(await fs.readFile(f.file("frame.jpg")), f.jpeg);
  f.consent(8);
  assert.equal((await f.request(click)).ok, false);
  assert.equal(f.clicks.length, 1);
});

test("bad signatures, unsupported commands, wrong sessions, stale timestamps and replays are inert", async t => {
  const f = await fixture(t);
  f.consent(3);
  assert.equal((await f.request({ kind: "start" })).ok, true);
  const click = { kind: "click", x: 0.5, y: 0.5 };
  const accepted = await f.request(click);
  const stranger = generateKeyPairSync("ed25519");
  const rejected = [
    [click, { seq: 1001, key: stranger.privateKey }],
    [click, { seq: 1002, session: "unrelated-session" }],
    [click, { seq: 1003, at: f.now() - 15001 }],
    [click, { seq: 1004, at: f.now() + 15001 }],
    [click, { seq: accepted.seq }],
    [{ kind: "click", x: 1, y: 0.5 }, { seq: 1005 }],
    [{ kind: "exec", command: "unsupported sentinel" }, { seq: 1006 }],
  ];
  for (const [action, options] of rejected) {
    await f.send(action, options);
    await delay(pollMs * 8);
    assert.deepEqual(await readJSON(f.file("reply.json")), accepted);
    assert.equal(f.clicks.length, 1);
  }
  assert.equal((await f.request(click)).ok, true);
  assert.equal(f.clicks.length, 2);
});

test("signed legacy input kinds receive an explicit rejection", async t => {
  const f = await fixture(t);
  f.consent(5);
  assert.equal((await f.request({ kind: "start" })).active, true);
  const oldActions = [
    { kind: "key", key: "a" },
    { kind: "move", x: 0.4, y: 0.6 },
    { kind: "text", text: "Hello" },
    { kind: "scroll", x: 0.4, y: 0.6, dy: 20 },
  ];
  for (const action of oldActions) {
    const reply = await f.request(action);
    assert.equal(reply.ok, false, action.kind);
    assert.equal(typeof reply.error, "string", action.kind);
  }
  assert.deepEqual(f.clicks, []);
  assert.equal((await f.request({ kind: "status" })).active, true);
});

test("reply publication retries transient Windows sharing failures without resending the command", async t => {
  const f = await fixture(t);
  const oldReply = await f.request({ kind: "status" });
  const replyPath = f.file("reply.json");
  const rename = fsSync.renameSync;
  const attempts = [];
  let published = 0;
  t.after(() => { fsSync.renameSync = rename; });
  fsSync.renameSync = function (source, destination) {
    if (destination !== replyPath) return rename(source, destination);
    attempts.push(JSON.parse(fsSync.readFileSync(source, "utf8")));
    assert.deepEqual(JSON.parse(fsSync.readFileSync(destination, "utf8")), oldReply);
    const code = ["EPERM", "EBUSY"][attempts.length - 1];
    if (code) throw Object.assign(new Error("Simulated Windows sharing violation"), { code });
    rename(source, destination);
    published++;
  };

  const reply = await f.request({ kind: "status" });
  assert.equal(reply.seq, oldReply.seq + 1);
  assert.equal(reply.ok, true);
  assert.ok(attempts.length >= 3);
  for (const attempted of attempts) assert.deepEqual(attempted, reply);
  assert.equal(published, 1);
});

test("a fresh command must postdate the current local grant, which can wait for an owner", async t => {
  const f = await fixture(t);
  const beforeGrant = f.now();
  f.advance(1);
  f.consent(6);
  assert.equal((await f.request({ kind: "start" }, { at: beforeGrant })).ok, false);
  f.advance(45001);
  const waiting = await f.request({ kind: "status" });
  assert.equal(waiting.armed, true);
  assert.equal(waiting.active, false);
  assert.deepEqual(f.stops, []);
  assert.equal((await f.request({ kind: "start" })).active, true);
});

test("stop and local revocation discard frames including an in-flight capture", async t => {
  const f = await fixture(t);
  f.consent(11);
  assert.equal((await f.request({ kind: "start" })).active, true);
  assert.equal((await f.request({ kind: "frame" })).captured, true);
  assert.equal((await f.request({ kind: "stop" })).active, false);
  await until("stop did not remove frame.jpg", async () => !(await fs.stat(f.file("frame.jpg")).catch(() => null)));
  assert.deepEqual(f.stops, [11]);

  f.consent(12);
  const restarted = await f.request({ kind: "start" });
  assert.equal(restarted.active, true);
  let resolveCapture;
  let entered = false;
  f.captureWith(id => {
    assert.equal(id, 12);
    entered = true;
    return new Promise(resolve => { resolveCapture = resolve; });
  });
  await f.send({ kind: "frame" });
  await until("frame was not requested", () => entered);
  await f.service.revoke();
  assert.deepEqual(f.stops, [11, 12]);
  resolveCapture(f.jpeg);
  await delay(pollMs * 8);
  assert.deepEqual(await readJSON(f.file("reply.json")), restarted);
  assert.equal((await f.request({ kind: "status" })).active, false);
  assert.equal((await f.request({ kind: "frame" })).ok, false);
  await assert.rejects(fs.stat(f.file("frame.jpg")), { code: "ENOENT" });
});

test("revoking consent while a frame rename is blocked discards the staged frame", async t => {
  const f = await fixture(t);
  f.consent(14);
  const started = await f.request({ kind: "start" });
  assert.equal(started.active, true);
  const framePath = f.file("frame.jpg");
  const rename = fsSync.renameSync;
  let frameAttempts = 0;
  let revoked = false;
  t.after(() => { fsSync.renameSync = rename; });
  fsSync.renameSync = function (source, destination) {
    if (destination === framePath && !revoked) {
      frameAttempts++;
      throw Object.assign(new Error("Simulated Windows sharing violation"), { code: "EPERM" });
    }
    return rename.apply(this, arguments);
  };

  await f.send({ kind: "frame" });
  await until("no frame publication attempt", () => frameAttempts > 0);
  await f.service.revoke();
  revoked = true;
  await delay(pollMs * 20);
  assert.deepEqual(f.stops, [14]);
  assert.deepEqual(await readJSON(f.file("reply.json")), started);
  await assert.rejects(fs.stat(framePath), { code: "ENOENT" });
});

test("authenticated contact preserves consent beyond 15 minutes; silence revokes it", async t => {
  const f = await fixture(t);
  f.consent(18);
  assert.equal((await f.request({ kind: "start" })).active, true);
  for (let i = 0; i < 24; i++) {
    f.advance(40000);
    assert.equal((await f.request({ kind: "status" })).active, true);
  }
  f.advance(45001);
  await until("loss of contact did not stop the local consent", () => f.stops.includes(18));
  assert.equal((await f.request({ kind: "status" })).active, false);
  assert.equal((await f.request({ kind: "start" })).ok, false);
});
