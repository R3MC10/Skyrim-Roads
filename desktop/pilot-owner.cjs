"use strict";

const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const { setTimeout: delay } = require("node:timers/promises");

const OWNER_KEY = "MCowBQYDK2VwAyEATT6KtkbdDMKD+VpHIphMtlKT0f5Um2F2ymt7HV62FcI=";
const FRESH_MS = 15_000;
const CONTACT_MS = 45_000;
const COMMAND_BYTES = 4096;
const SHARING_ERRORS = new Set(["EBUSY", "EPERM", "EACCES"]);
const FRAME_BYTES = 16 * 1024 * 1024;
const SIMPLE = new Set(["status", "start", "stop", "frame"]);
const LEGACY_KEYS = new Set([
  ..."abcdefghijklmnopqrstuvwxyz0123456789",
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "Escape", "Tab", "Backspace", "Space",
]);
const nonce = () => crypto.randomBytes(24).toString("base64url");
const object = value => Boolean(value && typeof value === "object" && !Array.isArray(value));
const unit = value => Number.isFinite(value) && value >= 0 && value < 1;
const identity = (a, b) => a.dev === b.dev && a.ino === b.ino;
const sameSnapshot = (a, b) => a && b && identity(a, b) &&
  a.mtimeMs === b.mtimeMs && a.ctimeMs === b.ctimeMs && a.size === b.size;

function legacyAction(action) {
  switch (action.kind) {
    case "move": return unit(action.x) && unit(action.y);
    case "scroll": return unit(action.x) && unit(action.y) && Number.isInteger(action.dy) && Math.abs(action.dy) <= 750;
    case "key": return LEGACY_KEYS.has(action.key);
    case "text": return typeof action.text === "string" && /^[\p{L}\p{N} .,'!-]{1,48}$/u.test(action.text);
    default: return false;
  }
}

function decode(text, publicKey) {
  const box = JSON.parse(text);
  if (!object(box) || typeof box.message !== "string" || box.message.length > 2000 ||
      typeof box.signature !== "string" || !/^[A-Za-z0-9_-]{86}$/.test(box.signature) ||
      !crypto.verify(null, Buffer.from(box.message), publicKey, Buffer.from(box.signature, "base64url"))) return null;
  const msg = JSON.parse(box.message);
  if (!object(msg) || typeof msg.session !== "string" ||
      !Number.isSafeInteger(msg.seq) || msg.seq <= 0 ||
      !Number.isSafeInteger(msg.at) || !object(msg.action)) return null;
  const { kind, x, y } = msg.action;
  return SIMPLE.has(kind) || (kind === "click" && unit(x) && unit(y)) || legacyAction(msg.action) ? msg : null;
}

function installOwnerPilot({ directory, pilot, ownerKey = OWNER_KEY, now = Date.now, pollMs = 120 }) {
  const publicKey = crypto.createPublicKey({ key: Buffer.from(ownerKey, "base64"), type: "spki", format: "der" });
  if (publicKey.asymmetricKeyType !== "ed25519") throw Error("Invalid pilot owner key");
  const session = nonce();
  const root = path.resolve(directory);
  const discovery = path.join(root, "session.json");
  const command = path.join(root, "command.json");
  const reply = path.join(root, "reply.json");
  const frame = path.join(root, "frame.jpg");
  let directoryInfo, timer, closed = false, reading = false, pending = null;
  let generation = 0, revokedAt = -Infinity, revokedCommand = null, consent = null, blocked = null;
  let lastRead = null;
  let started = false, contact = 0, last = 0, replied = 0, frameVersion = 0;

  function localDirectory() {
    try {
      const current = fs.lstatSync(root);
      return Boolean(directoryInfo && current.isDirectory() && identity(directoryInfo, current));
    } catch { return false; }
  }

  function remove(file) {
    if (!localDirectory()) return;
    try { fs.unlinkSync(file); } catch { /* Missing or inaccessible. */ }
  }

  async function replace(temporary, file, valid, committed = () => {}) {
    for (let attempt = 0; ; attempt++) {
      if (!valid()) return false;
      if (!localDirectory()) throw Error("Pilot directory unavailable");
      try { fs.renameSync(temporary, file); }
      catch (error) {
        if (attempt === 6 || !SHARING_ERRORS.has(error.code)) throw error;
        await delay(25 + 13 * attempt);
        continue;
      }
      committed();
      return true;
    }
  }

  async function publishJSON(file, value, valid, committed) {
    if (!valid()) return;
    if (!localDirectory()) throw Error("Pilot directory unavailable");
    const temporary = file + "." + nonce() + ".tmp";
    try {
      fs.writeFileSync(temporary, JSON.stringify(value), { mode: 0o600, flag: "wx" });
      await replace(temporary, file, valid, committed);
    } finally { remove(temporary); }
  }

  function clearFrame() {
    const version = ++frameVersion;
    function cleanup(retries) {
      if (frameVersion !== version || !localDirectory()) return;
      try { fs.unlinkSync(frame); }
      catch (error) {
        if (retries && SHARING_ERRORS.has(error.code)) {
          setTimeout(() => cleanup(retries - 1), 100).unref();
        }
      }
    }
    cleanup(5);
  }

  function invalidate() {
    ++generation;
    if (pending?.temporary) remove(pending.temporary);
    pending = null;
    started = false;
    consent = null;
    contact = 0;
    clearFrame();
  }

  function revoke() {
    revokedAt = now();
    revokedCommand = null;
    if (localDirectory()) {
      try { revokedCommand = fs.lstatSync(command); } catch { /* No command to invalidate. */ }
    }
    let id = consent;
    invalidate();
    try { id = pilot.status().id; } catch { /* The game window may have closed. */ }
    if (id === null || id === blocked) return;
    blocked = id;
    try { pilot.stop(id); } catch { /* Transport is already invalidated. */ }
  }

  function current() {
    const status = pilot.status();
    if (consent !== null && consent !== status.id) invalidate();
    if (status.id === null) {
      blocked = null;
      return status;
    }
    if (status.id === blocked) return { ...status, id: null };
    if (consent === null) consent = status.id;
    if (started && now() - contact >= CONTACT_MS) {
      revoke();
      return { ...status, id: null };
    }
    return status;
  }

  async function readCommand() {
    let file, snapshot, data;
    try {
      if (!localDirectory()) return null;
      const before = await fsp.lstat(command);
      if (!before.isFile() || before.size > COMMAND_BYTES ||
          sameSnapshot(before, lastRead) || sameSnapshot(before, revokedCommand)) return null;
      const { O_RDONLY, O_NOFOLLOW = 0, O_NONBLOCK = 0 } = fs.constants;
      file = await fsp.open(command, O_RDONLY | O_NOFOLLOW | O_NONBLOCK);
      const info = await file.stat();
      if (!info.isFile() || !sameSnapshot(before, info)) return null;
      const buffer = Buffer.alloc(COMMAND_BYTES + 1);
      const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
      if (bytesRead !== info.size) return null;
      snapshot = info;
      data = buffer.subarray(0, bytesRead);
    } catch { return null; }
    finally { if (file) await file.close().catch(() => {}); }

    // Release the handle before parsing or verifying to let Windows replace
    // command.json. Cache only a completed read of the file still at that path.
    try {
      if (!localDirectory()) return null;
      const landed = await fsp.lstat(command);
      if (!landed.isFile() || !sameSnapshot(snapshot, landed)) return null;
    } catch { return null; }
    let msg = null;
    try { msg = decode(data.toString("utf8"), publicKey); } catch { /* Invalid signed box. */ }
    return { snapshot, msg };
  }

  async function respond(seq, values) {
    const epoch = generation;
    const valid = () => !closed && epoch === generation && seq > replied;
    try {
      await publishJSON(reply, { seq, session, ...values }, valid, () => { replied = seq; });
    } catch (error) {
      if (!valid()) return;
      console.warn("Owner pilot could not publish reply:", error.code || "I/O error");
      revoke();
    }
  }

  function fail(seq, error) {
    return respond(seq, { ok: false, error });
  }

  async function perform(msg, id) {
    if (pending) {
      await fail(msg.seq, "Pilot is busy");
      return;
    }
    const job = { generation, id };
    pending = job;
    const valid = () => !closed && pending === job && generation === job.generation &&
      current().id === job.id && started;
    try {
      if (msg.action.kind === "frame") {
        const image = await pilot.capture(id);
        if (!valid()) return;
        if (!Buffer.isBuffer(image) || image.length < 4 || image.length > FRAME_BYTES ||
            image[0] !== 0xff || image[1] !== 0xd8 ||
            image[image.length - 2] !== 0xff || image[image.length - 1] !== 0xd9) {
          await fail(msg.seq, "No game frame");
          return;
        }
        if (msg.seq <= replied || !localDirectory()) return;
        job.temporary = frame + "." + nonce() + ".tmp";
        await fsp.writeFile(job.temporary, image, { mode: 0o600, flag: "wx" });
        const published = await replace(job.temporary, frame, () => valid() && msg.seq > replied,
          () => { ++frameVersion; });
        if (published && valid()) await respond(msg.seq, { ok: true, captured: true });
      } else {
        const { x, y } = msg.action;
        const clicked = await pilot.click(id, { x, y });
        if (!valid()) return;
        if (clicked) await respond(msg.seq, { ok: true, active: true });
        else await fail(msg.seq, "Pilot click unavailable");
      }
    } catch {
      if (valid()) await fail(msg.seq, msg.action.kind === "frame" ? "No game frame" : "Pilot click unavailable");
    } finally {
      if (job.temporary) remove(job.temporary);
      if (pending === job) pending = null;
    }
  }

  async function poll() {
    if (closed) return;
    current();
    if (reading) return;
    reading = true;
    const epoch = generation;
    try {
      const read = await readCommand();
      if (closed || !read || generation !== epoch) return;
      const { msg, snapshot } = read;
      const status = current();
      if (generation !== epoch) return;
      lastRead = snapshot;
      if (!msg || msg.session !== session || msg.seq <= last ||
          Math.abs(now() - msg.at) > FRESH_MS || msg.at < revokedAt) return;
      last = msg.seq;
      if (status.id !== null) contact = now();
      // Return the reply promise without awaiting it under the read lock.
      // A newer signed stop must run even while the old reply is being retried.
      switch (msg.action.kind) {
        case "status":
          return respond(msg.seq, { ok: true, active: started, armed: status.id !== null && !started, size: status.size });
        case "stop":
          revoke();
          return respond(msg.seq, { ok: true, active: false });
        case "start":
          if (status.id === null || started || msg.at < status.grantedAt) {
            return fail(msg.seq, "Click Start pilot locally before connecting");
          }
          started = true;
          return respond(msg.seq, { ok: true, active: true });
        case "move":
        case "scroll":
        case "key":
        case "text":
          return fail(msg.seq, "Pilot command is no longer supported");
        default:
          if (!started || status.id === null) return fail(msg.seq, "Pilot has stopped");
          return perform(msg, status.id);
      }
    } finally { reading = false; }
  }

  function close() {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    revoke();
    remove(discovery);
  }

  const ready = fsp.mkdir(root, { recursive: true, mode: 0o700 }).then(async () => {
    if (closed) return;
    directoryInfo = await fsp.lstat(root);
    if (!directoryInfo.isDirectory()) throw Error("Invalid pilot directory");
    if (closed) return;
    clearFrame();
    await publishJSON(discovery, { session }, () => !closed);
    if (closed) return;
    timer = setInterval(() => poll().catch(revoke), pollMs);
    timer.unref();
  });
  return { ready, revoke, close };
}

module.exports = { installOwnerPilot };
