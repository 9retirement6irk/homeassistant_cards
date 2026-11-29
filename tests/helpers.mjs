// Loads dist/fragrance-cards.js into a jsdom window and gives each test a fake `hass`.
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SRC = readFileSync(fileURLToPath(new URL("../dist/fragrance-cards.js", import.meta.url)), "utf8").replace(/export \{[^}]+\};?\s*$/, "");

export function loadCards() {
  const dom = new JSDOM("<!doctype html><body></body>", { runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window;
  w.console.info = () => {};
  w.eval(SRC);
  return w;
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function fakeHass({ states = {}, lists = {} } = {}) {
  const calls = [];
  const now = new Date().toISOString();
  const st = {};
  for (const [id, v] of Object.entries(states)) st[id] = typeof v === "string" ? { state: v, last_changed: now, last_updated: now, attributes: {} } : { last_changed: now, last_updated: now, attributes: {}, ...v };
  return {
    calls,
    states: st,
    entities: {},
    devices: {},
    callService: (domain, service, data, target) => { calls.push({ domain, service, data, target }); return Promise.resolve(); },
    connection: {
      subscribeMessage: (cb, msg) => { setTimeout(() => cb({ items: lists[msg.entity_id] || [] }), 0); return Promise.resolve(() => {}); },
    },
  };
}

export async function mount(w, tag, config, hass) {
  const el = w.document.createElement(tag);
  w.document.body.appendChild(el);
  el.setConfig(config);
  el.hass = hass;
  await new Promise((r) => setTimeout(r, 15));
  return el;
}

/** The card's visible text, without its stylesheet. */
export const text = (el) =>
  [...el.shadowRoot.children].filter((n) => n.tagName !== "STYLE").map((n) => n.textContent).join(" ").replace(/\s+/g, " ").trim();
