"use strict";

const { setMaxListeners } = require("node:events");

// A minimal browser global for synchronous VM tests; keep any per-test doubles.
module.exports = function prepareBrowserVM(c) {
  function eventMethods(target) {
    const hub = new EventTarget();
    setMaxListeners(0, hub);
    for (const name of ["addEventListener", "removeEventListener", "dispatchEvent"]) {
      if (typeof target[name] !== "function") target[name] = hub[name].bind(hub);
    }
  }

  eventMethods(c);
  if (c.document) {
    eventMethods(c.document);
    c.document.querySelector ??= () => null;
    c.document.querySelectorAll ??= () => [];
    const styles = new Map(), classes = new Set();
    c.document.documentElement ??= {
      dataset: {},
      style: {
        setProperty: (name, value) => styles.set(name, String(value)),
        getPropertyValue: (name) => styles.get(name) ?? "",
      },
      classList: {
        toggle(name, force = !classes.has(name)) {
          if (force) classes.add(name);
          else classes.delete(name);
          return force;
        },
        contains: (name) => classes.has(name),
      },
    };
  }
  c.Event ??= Event;
  c.URLSearchParams ??= URLSearchParams;
  c.navigator ??= { userAgent: "Roads VM fixture", webdriver: true };
  c.location ??= new URL("http://localhost/");
  // Synchronous suites don't advance these timers or leave real async work behind.
  const scheduled = new Map();
  let timerId = 0;
  const schedule = (fn, delay, ...args) => {
    const id = ++timerId;
    scheduled.set(id, { fn, delay, args });
    return id;
  };
  c.setTimeout ??= schedule;
  c.clearTimeout ??= (id) => scheduled.delete(id);
  c.setInterval ??= schedule;
  c.clearInterval ??= (id) => scheduled.delete(id);
  c.window = c;
  return c;
};
