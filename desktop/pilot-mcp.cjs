"use strict";

const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { CallToolRequestSchema, ListToolsRequestSchema } = require("@modelcontextprotocol/sdk/types.js");

const { MCP_ACTIONS: ACTIONS } = require("./dot-pilot.cjs");
const TARGET_LIMIT = 80;
const FRAME_LIMIT = 16 * 1024 * 1024;
const NO_ARGS = { type: "object", properties: {}, additionalProperties: false };
const TOOLS = [
  {
    name: "game_status",
    description: "Check whether local game pilot consent is active and get the game window size.",
    inputSchema: NO_ARGS,
  },
  {
    name: "game_frame",
    description: "Get a fresh JPEG of the game window while local pilot consent is active.",
    inputSchema: NO_ARGS,
  },
  {
    name: "game_action",
    description: "Use a named game control while local pilot consent is active. Travel requires the exact identifier of an available destination. Omit target for all other actions.",
    inputSchema: {
      type: "object",
      properties: {
        action: { type: "string", enum: ACTIONS },
        target: {
          type: "string",
          minLength: 1,
          maxLength: TARGET_LIMIT,
          pattern: "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?(?![\\s\\S])",
        },
      },
      required: ["action"],
      additionalProperties: false,
    },
  },
];

const object = value => Boolean(value && typeof value === "object" && !Array.isArray(value));
const text = value => ({ content: [{ type: "text", text: value }] });
const failure = message => ({ ...text(message), isError: true });
const success = result => text(JSON.stringify(result));

function actionArgs(args) {
  if (!object(args) || !ACTIONS.includes(args.action) ||
      Object.keys(args).some(key => key !== "action" && key !== "target")) return null;
  if (args.action !== "travel") return Object.hasOwn(args, "target") ? null : { action: args.action };
  const { target } = args;
  if (typeof target !== "string" || !target || target !== target.trim() || target.length > TARGET_LIMIT * 2 ||
      [...target].length > TARGET_LIMIT || /[\u0000-\u001f\u007f]/.test(target)) return null;
  return { action: args.action, target };
}

function isJPEG(image) {
  return Buffer.isBuffer(image) && image.length >= 4 && image.length <= FRAME_LIMIT &&
    image[0] === 0xff && image[1] === 0xd8 &&
    image[image.length - 2] === 0xff && image[image.length - 1] === 0xd9;
}

function installGameMcp({ pilot, onDisconnect = () => {}, input = process.stdin, output = process.stdout }) {
  const server = new Server({ name: "roads-of-the-north", version: "1.0.0" }, { capabilities: { tools: {} } });
  const transport = new StdioServerTransport(input, output);
  let disconnected = false;

  function status() {
    if (disconnected) return null;
    try {
      const value = pilot.status();
      return value ? { id: value.id, grantedAt: value.grantedAt, size: value.size } : null;
    } catch { return null; }
  }

  function active(grant) {
    return Boolean(grant && Number.isSafeInteger(grant.id));
  }

  function current(grant) {
    const latest = status();
    return active(grant) && active(latest) && latest.id === grant.id && latest.grantedAt === grant.grantedAt;
  }

  function close() {
    if (disconnected) return;
    disconnected = true;
    try { onDisconnect(); } catch { /* The transport is already revoked. */ }
    server.close().catch(() => {}).finally(() => {
      input.off("end", close).off("error", close).off("close", close);
      output.off("error", close).off("close", close).off("finish", close);
    });
  }

  // Also check consent immediately before sending a response. Capture and SDK
  // request handling both yield, and a local stop may have landed meanwhile.
  const send = transport.send.bind(transport);
  transport.send = async (message, ...options) => {
    if (disconnected) return;
    const image = message.result?.content?.find(item => item.type === "image");
    if (!image) return send(message, ...options);
    const { _meta, ...result } = message.result;
    // The SDK validates and clones the result before send. The internal grant
    // survives validation in metadata, and is stripped before writing to stdout.
    if (!current(_meta?.["rotn/frame-grant"])) {
      return send({ ...message, result: failure("Game pilot consent has ended.") }, ...options);
    }
    return send({ ...message, result }, ...options);
  };

  server.onclose = close;
  server.onerror = close;
  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools: TOOLS }));
  server.setRequestHandler(CallToolRequestSchema, async request => {
    if (disconnected) return failure("Game pilot is disconnected.");
    const { name, arguments: args, task } = request.params;
    if (task !== undefined) return failure("Background game tasks are unavailable.");
    if (name === "game_status" || name === "game_frame") {
      if (args !== undefined && (!object(args) || Object.keys(args).length)) {
        return failure("This tool takes no arguments.");
      }
      const grant = status();
      if (name === "game_status") {
        return success({ active: active(grant), size: grant?.size ?? [0, 0] });
      }
      if (!active(grant)) return failure("Start the game pilot locally before requesting a frame.");
      try {
        const image = await pilot.capture(grant.id);
        if (!current(grant)) return failure("Game pilot consent has ended.");
        if (!isJPEG(image)) return failure("No fresh game frame is available.");
        const content = { type: "image", mimeType: "image/jpeg", data: image.toString("base64") };
        return { content: [content], _meta: { "rotn/frame-grant": { id: grant.id, grantedAt: grant.grantedAt } } };
      } catch {
        return failure("No fresh game frame is available.");
      }
    }
    if (name !== "game_action") return failure("Unknown game tool.");
    const action = actionArgs(args);
    if (!action) return failure("Invalid game action arguments.");
    const grant = status();
    if (!active(grant)) return failure("Start the game pilot locally before sending an action.");
    try {
      const handled = await pilot.action(grant.id, action.action, action.target);
      if (!current(grant)) return failure("Game pilot consent has ended.");
      return handled === true ? success({ ok: true }) : failure("That game control is unavailable.");
    } catch {
      return failure("That game control is unavailable.");
    }
  });

  input.on("end", close).on("error", close).on("close", close);
  output.on("error", close).on("close", close).on("finish", close);
  const ready = Promise.resolve().then(() => {
    if (input.readableEnded || input.destroyed || output.writableEnded || output.destroyed) close();
    if (!disconnected) return server.connect(transport);
  }).catch(error => {
    close();
    throw error;
  });
  return { ready, close };
}

module.exports = { installGameMcp };
