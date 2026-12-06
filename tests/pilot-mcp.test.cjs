"use strict";

const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const path = require("node:path");
const { PassThrough } = require("node:stream");
const { test } = require("node:test");
const { setImmediate: nextTurn } = require("node:timers/promises");
const fromDesktop = createRequire(path.join(__dirname, "../desktop/package.json"));
const { Client } = fromDesktop("@modelcontextprotocol/sdk/client/index.js");
const { StdioServerTransport } = fromDesktop("@modelcontextprotocol/sdk/server/stdio.js");
const { installGameMcp } = require("../desktop/pilot-mcp.cjs");

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
const actions = ["world", "journal", "hero", "attack", "end-turn", "area", "places", "travel"];
const tool = (client, name, args = {}) => client.callTool({ name, arguments: args }, undefined, { timeout: 2000 });

function json(result) {
  assert.notEqual(result.isError, true);
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, "text");
  return JSON.parse(result.content[0].text);
}

function denied(result) {
  assert.equal(result.isError, true);
  assert.ok(result.content.every(block => block.type === "text"));
}

async function fixture(t) {
  const commands = new PassThrough();
  const replies = new PassThrough();
  const captures = [];
  const moves = [];
  const disconnected = Promise.withResolvers();
  let disconnectCount = 0;
  let id = null;
  let grantedAt = 0;
  let capture = async () => jpeg;
  const server = installGameMcp({
    input: commands,
    output: replies,
    onDisconnect() {
      disconnectCount++;
      id = null;
      disconnected.resolve();
    },
    pilot: {
      status: () => ({ id, grantedAt: id === null ? null : grantedAt, size: [800, 600] }),
      capture(id) { captures.push(id); return capture(); },
      async action(id, action, target) { moves.push({ id, action, target }); return true; },
    },
  });
  const client = new Client({ name: "roads-integration-test", version: "1.0.0" });
  // Both ends use the SDK's newline-delimited stdio transport over paired streams.
  const transport = new StdioServerTransport(replies, commands);
  t.after(async () => {
    await client.close();
    await server.close();
    commands.destroy();
    replies.destroy();
  });
  await Promise.all([server.ready, client.connect(transport)]);
  return {
    client, commands, replies, captures, moves, server,
    grant(idValue) { id = idValue; grantedAt++; },
    captureWith(callback) { capture = callback; },
    disconnected: disconnected.promise,
    get disconnectCount() { return disconnectCount; },
  };
}

test("SDK advertises only game tools and only current consent unlocks frames and game actions", { timeout: 5000 }, async t => {
  const f = await fixture(t);
  const { tools } = await f.client.listTools();
  assert.deepEqual(tools.map(item => item.name).sort(), ["game_action", "game_frame", "game_status"]);
  assert.deepEqual(new Set(tools.find(item => item.name === "game_action").inputSchema.properties.action.enum), new Set(actions));
  assert.deepEqual(json(await tool(f.client, "game_status")), { active: false, size: [800, 600] });
  denied(await tool(f.client, "game_frame"));
  denied(await tool(f.client, "game_action", { action: "attack" }));
  assert.deepEqual(f.captures, []);
  assert.deepEqual(f.moves, []);

  f.grant(11);
  assert.deepEqual(json(await tool(f.client, "game_status")), { active: true, size: [800, 600] });
  const frame = await tool(f.client, "game_frame");
  assert.notEqual(frame.isError, true);
  assert.deepEqual(frame.content, [{ type: "image", mimeType: "image/jpeg", data: jpeg.toString("base64") }]);
  assert.deepEqual(json(await tool(f.client, "game_action", { action: "world" })), { ok: true });
  assert.deepEqual(json(await tool(f.client, "game_action", { action: "travel", target: "Whiterun" })), { ok: true });
  assert.deepEqual(f.captures, [11]);
  assert.deepEqual(f.moves, [{ id: 11, action: "world", target: undefined }, { id: 11, action: "travel", target: "Whiterun" }]);
});

test("SDK rejects additional fields, unsupported actions and a target outside travel", { timeout: 5000 }, async t => {
  const f = await fixture(t);
  f.grant(12);
  for (const [name, args] of [
    ["game_status", { id: 12 }],
    ["game_frame", { source: "desktop" }],
    ["game_action", { action: "unknown" }],
    ["game_action", { action: "attack", target: "Whiterun" }],
    ["game_action", { action: "travel" }],
    ["game_action", { action: "travel", target: " Whiterun " }],
    ["game_action", { action: "world", x: 0.2, y: 0.4 }],
  ]) {
    denied(await tool(f.client, name, args));
  }
  assert.deepEqual(f.captures, []);
  assert.deepEqual(f.moves, []);
});

test("a capture cannot return a frame after consent changes", { timeout: 5000 }, async t => {
  const f = await fixture(t);
  f.grant(21);
  const capture = Promise.withResolvers();
  const entered = Promise.withResolvers();
  f.captureWith(() => { entered.resolve(); return capture.promise; });
  const pending = tool(f.client, "game_frame");
  await entered.promise;
  f.grant(22);
  capture.resolve(jpeg);
  denied(await pending);
  assert.deepEqual(f.captures, [21]);
});

test("closing the input revokes once and suppresses an in-flight image reply", { timeout: 5000 }, async t => {
  const f = await fixture(t);
  f.grant(31);
  const capture = Promise.withResolvers();
  const entered = Promise.withResolvers();
  f.captureWith(() => { entered.resolve(); return capture.promise; });
  const pending = tool(f.client, "game_frame").then(result => ({ result }), error => ({ error }));
  await entered.promise;

  let traffic = "";
  f.replies.on("data", chunk => { traffic += chunk.toString(); });
  f.commands.end();
  await f.disconnected;
  capture.resolve(jpeg);
  await nextTurn();
  await f.server.close();
  await f.client.close();
  const response = await pending;
  if (response.result) denied(response.result);
  else assert.ok(response.error);
  assert.doesNotMatch(traffic, /image\/jpeg/);
  assert.equal(f.disconnectCount, 1);
  assert.deepEqual(f.captures, [31]);
});
