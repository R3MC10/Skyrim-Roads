"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { createRequire } = require("node:module");
const os = require("node:os");
const path = require("node:path");

assert.equal(process.platform, "win32", "Run the native game MCP test on Windows");
const desktop = createRequire(path.join(__dirname, "..", "desktop", "package.json"));
const electron = desktop("electron");
const { Client } = desktop("@modelcontextprotocol/sdk/client/index.js");
const { StdioClientTransport } = desktop("@modelcontextprotocol/sdk/client/stdio.js");
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const action = { action: "journal" };

function textReply(reply) {
  assert.notEqual(reply.isError, true, JSON.stringify(reply));
  assert.equal(reply.content.length, 1);
  assert.equal(reply.content[0].type, "text");
  return JSON.parse(reply.content[0].text);
}

function consentDenied(reply) {
  assert.equal(reply.isError, true, "Without local consent the MCP tool must return an explicit error");
  assert.equal(reply.content.length, 1);
  assert.equal(reply.content[0].type, "text");
  assert.match(reply.content[0].text, /locally|consent/i);
}

async function run() {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "roads-windows-game-mcp-"));
  const control = path.join(temp, "fixture");
  const userData = path.join(temp, "game-data");
  const profile = path.join(temp, "profile");
  const appData = path.join(profile, "AppData", "Roaming");
  const localAppData = path.join(profile, "AppData", "Local");
  await Promise.all([control, userData, appData, localAppData].map(folder => fs.mkdir(folder, { recursive: true })));

  const transport = new StdioClientTransport({
    command: electron,
    args: [path.join(__dirname, "windows-game-mcp-fixture.cjs"), "--dot-mcp"],
    // The SDK inherits its own narrow system environment (including PATH).
    // Only the fixture profile and documented Electron console guard are added.
    env: {
      ELECTRON_NO_ATTACH_CONSOLE: "1",
      USERPROFILE: profile,
      APPDATA: appData,
      LOCALAPPDATA: localAppData,
      ROTN_USER_DATA: userData,
      ROTN_MCP_E2E_CONTROL: control,
    },
    stderr: "pipe",
  });
  const client = new Client({ name: "roads-windows-native-test", version: "1.0.0" });
  const protocolErrors = [];
  client.onerror = error => protocolErrors.push(error);
  let stderr = "";
  transport.stderr?.on("data", chunk => { stderr = (stderr + chunk.toString()).slice(-8000); });

  async function read(name) {
    try { return JSON.parse(await fs.readFile(path.join(control, name), "utf8")); }
    catch (error) {
      if (error.code !== "ENOENT") throw error;
      return undefined;
    }
  }

  async function waitFor(name, timeout = 45_000) {
    const deadline = Date.now() + timeout;
    do {
      const error = await read("fixture-error.json");
      if (error) throw new Error(error.error);
      const value = await read(name);
      if (value !== undefined) return value;
      await sleep(50);
    } while (Date.now() < deadline);
    throw new Error(`Timed out waiting for ${name}`);
  }

  let sequence = 0;
  async function owner(kind, payload = {}) {
    const seq = ++sequence;
    const file = path.join(control, `request-${seq}.json`);
    await fs.writeFile(file + ".tmp", JSON.stringify({ ...payload, kind }), { flag: "wx" });
    await fs.rename(file + ".tmp", file);
    return waitFor(`response-${seq}.json`);
  }

  const call = (name, args) => client.callTool({ name, ...(args === undefined ? {} : { arguments: args }) });
  let closed = false;
  try {
    await client.connect(transport);
    // Electron writes one blank line from its Windows startup code before JS.
    // Codex skips empty lines; the JS SDK reports them and continues reading.
    assert.ok(protocolErrors.length <= 1 && protocolErrors.every(error =>
      error instanceof SyntaxError && /Unexpected end of JSON input/.test(error.message)),
    "No unexpected stdout during the MCP handshake");
    protocolErrors.length = 0;
    const ready = await waitFor("ready.json");
    assert.ok(ready.tab && ready.tab !== "log", "The actual game starts outside the Journal");
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name).sort(), ["game_action", "game_frame", "game_status"]);
    assert.deepEqual(textReply(await call("game_status")), { active: false, size: ready.size });
    consentDenied(await call("game_frame"));
    consentDenied(await call("game_action", action));
    assert.deepEqual(await owner("inspect"), { tab: ready.tab, badge: "" });

    const panel = await owner("open");
    assert.match(panel.consent, /local MCP client|lokalnemu klientowi MCP/u);
    assert.deepEqual(textReply(await call("game_status")), { active: false, size: ready.size },
      "Opening the native panel does not grant consent");
    consentDenied(await call("game_action", action));

    const allowed = await owner("allow");
    assert.ok(allowed.badge && allowed.tab === ready.tab);
    assert.deepEqual(textReply(await call("game_status")), { active: true, size: ready.size });
    assert.equal(await owner("markFrame"), true);
    const result = await call("game_frame");
    assert.notEqual(result.isError, true);
    assert.equal(result.content.length, 1);
    const [image] = result.content;
    assert.equal(image.type, "image");
    assert.equal(image.mimeType, "image/jpeg");
    assert.ok(image.data.length > 1000, "The image contains a real game frame");
    assert.equal(await owner("verifyFrame", { data: image.data }), true);

    const readiness = await owner("journalReady");
    if (!readiness.initial.ready) console.log("Windows MCP waited for Journal readiness", JSON.stringify(readiness.initial));
    const started = Date.now();
    const journalReply = await call("game_action", action);
    if (journalReply.isError) {
      const elapsedMs = Date.now() - started;
      console.error("Windows MCP Journal was rejected", JSON.stringify({ elapsedMs, readiness, trace: await owner("journalTrace") }));
    }
    assert.deepEqual(textReply(journalReply), { ok: true });
    assert.equal(await owner("journal"), true);

    assert.equal(await owner("f9"), true);
    assert.deepEqual(textReply(await call("game_status")), { active: false, size: ready.size });
    consentDenied(await call("game_frame"));
    consentDenied(await call("game_action", action));
    assert.deepEqual(await owner("inspect"), { tab: "log", badge: "" });

    const fresh = await owner("open");
    assert.notEqual(fresh.panelId, panel.panelId);
    assert.match(fresh.consent, /local MCP client|lokalnemu klientowi MCP/u);
    assert.equal(textReply(await call("game_status")).active, false);
    await owner("allow");
    assert.equal(textReply(await call("game_status")).active, true);

    assert.equal(await owner("watchDisconnect"), true);
    assert.deepEqual(protocolErrors, [], "The game writes only MCP messages after initialization");
    await client.close();
    closed = true;
    assert.deepEqual(await waitFor("disconnected.json", 10_000),
      { exitCode: 0, windowClosed: true, panelClosed: true, tab: "log" });
    console.log("Windows game MCP: native consent, fresh full game JPEG, real Journal action, F9, and disconnect passed");
  } catch (error) {
    const fixture = await read("fixture-error.json").catch(() => undefined);
    if (fixture) console.error(fixture.error);
    if (stderr) console.error(stderr);
    for (const name of ["fixture-launch.json", "fixture-quitting.json", "fixture-stdin-end.json", "fixture-stdin-error.json", "fixture-stdout-error.json"]) {
      const state = await read(name).catch(() => undefined);
      if (state) console.error(name, state);
    }
    if (protocolErrors.length) console.error(protocolErrors);
    throw error;
  } finally {
    try {
      if (!closed) await client.close();
    } finally {
      await fs.rm(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
