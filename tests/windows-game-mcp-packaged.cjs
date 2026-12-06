"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { createRequire } = require("node:module");
const os = require("node:os");
const path = require("node:path");

assert.equal(process.platform, "win32", "Run the packaged game MCP smoke test on Windows");
const desktop = path.join(__dirname, "..", "desktop");
const desktopRequire = createRequire(path.join(desktop, "package.json"));
const { Client } = desktopRequire("@modelcontextprotocol/sdk/client/index.js");
const { StdioClientTransport } = desktopRequire("@modelcontextprotocol/sdk/client/stdio.js");

async function run() {
  const command = path.join(desktop, "dist", "win-unpacked", "Roads of the North.exe");
  await fs.access(command);
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), "roads-packaged-mcp-"));
  const userData = path.join(profile, "game-data");
  const appData = path.join(profile, "AppData", "Roaming");
  const localAppData = path.join(profile, "AppData", "Local");
  const client = new Client({ name: "roads-packaged-mcp-smoke", version: "1.0.0" });
  const protocolErrors = [];
  let connecting = true;
  let startupBlank = false;
  client.onerror = error => {
    // Electron on Windows writes one blank line at startup. Codex ignores it.
    if (connecting && !startupBlank && error instanceof SyntaxError && /Unexpected end of JSON input/.test(error.message)) {
      startupBlank = true;
    } else protocolErrors.push(error);
  };
  let stderr = "";
  try {
    await Promise.all([userData, appData, localAppData].map(folder => fs.mkdir(folder, { recursive: true })));
    const transport = new StdioClientTransport({
      command,
      args: ["--dot-mcp"],
      env: {
        ELECTRON_NO_ATTACH_CONSOLE: "1",
        USERPROFILE: profile,
        APPDATA: appData,
        LOCALAPPDATA: localAppData,
        ROTN_USER_DATA: userData,
        ROTN_MANIFEST: "http://127.0.0.1:1/latest.json",
      },
      stderr: "pipe",
    });
    transport.stderr?.on("data", chunk => { stderr = (stderr + chunk.toString()).slice(-8000); });
    await client.connect(transport, { timeout: 30_000 });
    connecting = false;
    assert.equal(client.getServerVersion()?.name, "roads-of-the-north");
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name).sort(), ["game_action", "game_frame", "game_status"]);
    const status = await client.callTool({ name: "game_status" });
    assert.notEqual(status.isError, true);
    assert.equal(status.content.length, 1);
    assert.equal(status.content[0].type, "text");
    const { active, size } = JSON.parse(status.content[0].text);
    assert.equal(active, false);
    assert.ok(Array.isArray(size) && size.length === 2 && size.every(n => Number.isInteger(n) && n > 0));
    for (const request of [{ name: "game_frame" }, { name: "game_action", arguments: { action: "journal" } }]) {
      const reply = await client.callTool(request);
      assert.equal(reply.isError, true, request.name);
      assert.equal(reply.content.length, 1);
      assert.equal(reply.content[0].type, "text");
      assert.match(reply.content[0].text, /locally|consent/i);
    }
  } catch (error) {
    if (stderr) console.error(stderr);
    throw error;
  } finally {
    try { await client.close(); }
    finally { await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
  }
  assert.deepEqual(protocolErrors, [], stderr || "Unexpected MCP protocol errors");
  console.log("Packaged Windows game MCP: handshake, exact tool list and pre-consent denial passed");
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
