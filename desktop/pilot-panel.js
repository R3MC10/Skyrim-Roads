"use strict";

const { ipcRenderer } = require("electron");

const labels = {
  en: {
    title: "Game pilot",
    consent: "The pilot shows a live preview of this game window and enables the five controls below. F9 stops the session.",
    ownerConsent: "Starting the pilot lets your configured Dot client see this game and use selected controls. F9 stops the session.",
    mcpConsent: "Starting the pilot lets the local MCP client see this game window and use selected game controls. F9 stops the session.",
    start: "Start pilot",
    stop: "Stop pilot (F9)",
    stopFailed: "Could not close the panel. Controls are paused. Try Stop again.",
    preview: "Live game preview",
    active: "Pilot active",
    ownerActive: "Pilot active. Dot can connect.",
    mcpActive: "Pilot active. MCP access is on.",
    pending: "Waiting for a game preview…",
    unavailable: "Game preview unavailable.",
    startFailed: "Could not start the pilot. Try again.",
    actionWarning: "Actions work when available in the game.",
    sent: "Action accepted.",
    rejected: "Action unavailable in the game.",
    world: "World",
    journal: "Journal",
    hero: "Hero",
    attack: "Attack",
    "end-turn": "End turn",
  },
  pl: {
    title: "Pilot gry",
    consent: "Pilot pokazuje na żywo to okno gry i udostępnia pięć przycisków. F9 zatrzymuje sesję.",
    ownerConsent: "Po uruchomieniu pilot pozwoli skonfigurowanemu klientowi Dot oglądać tę grę i używać wybranych przycisków. F9 kończy sesję.",
    mcpConsent: "Po uruchomieniu pilot pozwoli lokalnemu klientowi MCP oglądać to okno gry i używać wybranych przycisków. F9 kończy sesję.",
    start: "Uruchom pilota",
    stop: "Zatrzymaj pilota (F9)",
    stopFailed: "Nie udało się zamknąć panelu. Sterowanie jest wstrzymane. Spróbuj zatrzymać pilota ponownie.",
    preview: "Podgląd gry na żywo",
    active: "Pilot działa",
    ownerActive: "Pilot działa. Dot może się połączyć.",
    mcpActive: "Pilot działa. Dostęp MCP jest włączony.",
    pending: "Oczekiwanie na podgląd gry…",
    unavailable: "Podgląd gry jest niedostępny.",
    startFailed: "Nie udało się uruchomić pilota. Spróbuj ponownie.",
    actionWarning: "Polecenia działają, gdy są dostępne w grze.",
    sent: "Gra przyjęła polecenie.",
    rejected: "Polecenie jest niedostępne w grze.",
    world: "Świat",
    journal: "Dziennik",
    hero: "Bohater",
    attack: "Atakuj",
    "end-turn": "Zakończ turę",
  },
};

const actions = ["world", "journal", "hero", "attack", "end-turn"];

function mount() {
  const language = navigator.language.toLowerCase().split("-")[0] === "pl" ? "pl" : "en";
  const t = labels[language];
  const ownerMode = process.argv.includes("--rotn-owner-pilot");
  const mcpMode = process.argv.includes("--rotn-mcp-pilot");
  document.documentElement.lang = language;
  document.title = t.title;

  const style = document.createElement("style");
  style.textContent = `
    :root { color-scheme: dark; font: 15px/1.45 system-ui, sans-serif; background: #171d23; color: #eef1f4; }
    body { margin: 0; }
    main { padding: 18px; }
    h1 { font-size: 1.25rem; margin: 0 0 12px; }
    p { margin: 0 0 12px; }
    .preview { margin: 14px 0; }
    img { display: block; width: 100%; max-height: 45vh; object-fit: contain; background: #11161a; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
    button { font: inherit; color: inherit; padding: 8px 12px; border: 1px solid #788894;
      border-radius: 6px; background: #30404c; cursor: pointer; }
    button:focus-visible { outline: 2px solid #b7ddf5; outline-offset: 3px; }
    button:disabled { opacity: .55; cursor: default; }
    .stop { background: #5a3138; border-color: #b88388; }
    .status { font-weight: 600; margin-top: 12px; }
    .feedback { margin-top: 10px; }
    [hidden] { display: none; }
  `;
  document.head.append(style);

  const main = document.createElement("main");
  const heading = document.createElement("h1");
  heading.textContent = t.title;
  const consent = document.createElement("p");
  consent.textContent = mcpMode ? t.mcpConsent : ownerMode ? t.ownerConsent : t.consent;

  function makeButton(text, handler) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", event => {
      if (event.isTrusted) void handler();
    });
    return button;
  }

  const start = makeButton(t.start, startPilot);
  start.id = "pilot-start";
  const stop = makeButton(t.stop, stopPilot);
  stop.id = "pilot-stop";
  stop.className = "stop";
  stop.hidden = true;

  const status = document.createElement("p");
  status.className = "status";
  status.setAttribute("role", "status");

  const preview = document.createElement("div");
  preview.className = "preview";
  preview.hidden = true;
  const frame = document.createElement("img");
  frame.id = "pilot-frame";
  frame.alt = t.preview;
  frame.hidden = true;
  const previewStatus = document.createElement("p");
  previewStatus.textContent = t.pending;
  preview.append(frame, previewStatus);

  const controls = document.createElement("section");
  controls.hidden = true;
  const warning = document.createElement("p");
  warning.textContent = t.actionWarning;
  const actionList = document.createElement("div");
  actionList.className = "actions";
  const buttons = actions.map(action => {
    const button = makeButton(t[action], () => runAction(action));
    button.dataset.pilotAction = action;
    return button;
  });
  actionList.append(...buttons);
  const feedback = document.createElement("p");
  feedback.className = "feedback";
  feedback.setAttribute("role", "status");
  controls.append(warning, actionList, feedback);
  main.append(heading, consent, start, stop, status, preview, controls);
  document.body.replaceChildren(main);

  let running = false;
  let starting = false;
  let stopping = false;
  let refresh;

  function invoke(command, action) {
    return ipcRenderer.invoke("rotn:pilot", command, action);
  }

  async function updatePreview() {
    if (!running) return;
    let next;
    try {
      next = await invoke("frame");
    } catch {
      next = null;
    }
    if (!running) return;
    const available = typeof next === "string" && next.startsWith("data:image/jpeg;base64,");
    if (available) frame.src = next;
    else frame.removeAttribute("src");
    frame.hidden = !available;
    previewStatus.hidden = available;
    previewStatus.textContent = t.unavailable;
    refresh = setTimeout(updatePreview, 1000);
  }

  async function startPilot() {
    if (running || starting || stopping) return;
    starting = true;
    start.disabled = true;
    status.textContent = "";
    let allowed;
    try {
      allowed = await invoke("start");
    } catch {
      allowed = false;
    }
    starting = false;
    if (stopping) return;
    if (allowed !== true) {
      status.textContent = t.startFailed;
      start.disabled = false;
      return;
    }
    running = true;
    consent.hidden = true;
    start.hidden = true;
    stop.hidden = false;
    status.textContent = mcpMode ? t.mcpActive : ownerMode ? t.ownerActive : t.active;
    preview.hidden = false;
    controls.hidden = false;
    stop.focus();
    void updatePreview();
  }

  async function stopPilot() {
    if (stop.disabled) return;
    stopping = true;
    running = false;
    clearTimeout(refresh);
    frame.removeAttribute("src");
    preview.hidden = true;
    controls.hidden = true;
    stop.hidden = false;
    stop.disabled = true;
    status.textContent = "";
    try {
      await invoke("stop");
    } catch {
      status.textContent = t.stopFailed;
      stop.disabled = false;
    }
  }

  async function runAction(action) {
    if (!running || buttons[0].disabled) return;
    buttons.forEach(button => { button.disabled = true; });
    let accepted;
    try {
      accepted = await invoke("action", action);
    } catch {
      accepted = false;
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
    if (running) feedback.textContent = accepted === true ? t.sent : t.rejected;
  }

  window.addEventListener("keydown", event => {
    if (!event.isTrusted || event.key !== "F9") return;
    event.preventDefault();
    void stopPilot();
  });
}

window.addEventListener("DOMContentLoaded", mount, { once: true });
