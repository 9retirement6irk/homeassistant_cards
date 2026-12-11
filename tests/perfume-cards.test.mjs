import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCards, fakeHass, mount, text, today } from "./helpers.mjs";

const items = () => [
  { uid: "1", summary: "Dossier Woody Sandalwood", status: "needs_action", description: [
    "Brand: Dossier", "Type: Eau de parfum", "Inspired by: Le Labo Santal 33",
    "Parfumo: https://www.parfumo.com/Perfumes/dossier/woody-sandalwood", "Image: /local/parfumo/woody.jpg",
    "Accords: Woody, Green, Earthy", "Notes: Cardamom, Violet leaf", "Parfumo score: 7/10", "Longevity: 6.9/10", "Sillage: 6.6/10",
    "Season votes: Fall 35%, Spring 30%, Winter 17%, Summer 17%", "Occasion votes: Evening 28%, Daily 22%", "Stars: 4/5", "Last used: 2026-01-02", "Liked: 2",
  ].join("\n") },
  { uid: "2", summary: "Lush Karma", status: "needs_action", description: "Type: Body spray\nStars: unrated\nLast used: unknown" },
  { uid: "3", summary: "Mystery oil", status: "needs_action", description: "Type: Roll-on\nParfumo: not found - paste the link" },
  { uid: "4", summary: "Old One", status: "completed", description: "Accords: Fresh" },
];
const pickStates = {
  "input_text.wear_suggestion_day": "Dossier Woody Sandalwood (64) — creamy sandalwood for a cool day 🌿",
  "input_text.wear_suggestion_evening": "",
  "input_text.wear_scores": "Dossier Woody Sandalwood 64 · Lush Karma 50",
};

test("What to Wear shows the pick, its picture, what it's a dupe of and acts on taps", async () => {
  const w = loadCards();
  const hass = fakeHass({ states: pickStates, lists: { "todo.fragrances": items() } });
  const el = await mount(w, "wear-pick-card", {}, hass);
  const root = el.shadowRoot;
  assert.match(text(el), /Dossier Woody Sandalwood/);
  assert.match(text(el), /Dupe of Le Labo Santal 33/);
  assert.match(text(el), /lasts 6\.9\/10/);
  assert.equal(root.querySelector(".bottle img").getAttribute("src"), "/local/parfumo/woody.jpg?width=240&aspect_ratio=1:1");
  assert.match(text(el), /Also good:.*Lush Karma 50/);
  root.querySelector('[data-a="wear"]').click();
  root.querySelector('[data-a="vote"][data-v="up"]').click();
  assert.deepEqual(hass.calls.map((c) => [c.service, c.data.variables?.vote, c.data.variables?.scent]), [
    ["turn_on", "wear", "Dossier Woody Sandalwood"], ["turn_on", "up", "Dossier Woody Sandalwood"],
  ]);
});

test("Switching to a bottle already worn today shows it as the one on", async () => {
  const w = loadCards();
  const list = items().map((i) => (i.uid === "1" || i.uid === "2") ? { ...i, description: i.description.replace(/Last used: [^\n]*/, `Last used: ${today()}`) } : i);
  const hass = fakeHass({ states: { ...pickStates, "input_text.wearing_now": "Dossier Woody Sandalwood" }, lists: { "todo.fragrances": list } });
  const el = await mount(w, "wear-pick-card", {}, hass);
  const root = el.shadowRoot;
  assert.match(text(el), /Wearing Dossier Woody Sandalwood/);
  assert.match(text(el), /Wearing now/);
  const karma = root.querySelector('[data-a="wear"][data-uid="2"]');
  assert.ok(karma, "Lush Karma offers a switch");
  karma.click();
  assert.match(text(el), /Wearing Lush Karma/);
  assert.match(text(el), /Switch to this/);
  assert.equal(hass.calls.at(-1).data.variables.scent, "Lush Karma");
});

test("What to Wear hides the dupe line when show_dupe is off", async () => {
  const w = loadCards();
  const el = await mount(w, "wear-pick-card", { show_dupe: false }, fakeHass({ states: pickStates, lists: { "todo.fragrances": items() } }));
  assert.doesNotMatch(text(el), /Dupe of/);
});

test("Perfume Collection: tiles, dupe under the name, detail, rating, finish, add, link box", async () => {
  const w = loadCards();
  const hass = fakeHass({ lists: { "todo.fragrances": items() } });
  const el = await mount(w, "perfume-collection-card", {}, hass);
  const root = el.shadowRoot;
  assert.match(text(el), /3 bottles · looking up 1/);
  assert.equal(root.querySelector('[data-uid="1"] .dupe').textContent.trim(), "Le Labo Santal 33");
  root.querySelector('[data-a="open"][data-uid="1"]').click();
  const detail = root.querySelector(".detail").textContent.replace(/\s+/g, " ");
  assert.match(detail, /Dupe of Le Labo Santal 33/);
  assert.match(detail, /Longevity\s*6\.9/);
  assert.match(detail, /Fall\s*35%/);
  root.querySelector('.detail [data-a="rate"][data-n="5"]').click();
  root.querySelector('.detail [data-a="finish"]').click();
  root.querySelector('.detail [data-a="finish"]').click();
  root.querySelector('[data-a="open"][data-uid="3"]').click();
  assert.ok(root.querySelector('[data-live="url"]'), "not-found bottle offers the link box");
  root.querySelector('[data-a="add"]').click();
  const input = root.querySelector('[data-live="add-name"]');
  input.value = "Demeter Dirt";
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  root.querySelector('[data-a="add-save"]').click();
  const done = hass.calls.map((c) => [c.service, c.data.item, c.data.status || "", (c.data.description || "").match(/Stars: [^\n]+/)?.[0] || ""]);
  assert.deepEqual(done, [
    ["update_item", "1", "", "Stars: 5/5"],
    ["update_item", "1", "completed", "Stars: 4/5"],
    ["add_item", "Demeter Dirt", "", ""],
  ]);
});

test("Perfume Stash counts by type and lists bottles waiting to be worn", async () => {
  const w = loadCards();
  const list = items();
  list[1].description = `Type: Body spray\nStars: 5/5\nLast used: ${today()}`;
  const el = await mount(w, "perfume-stash-card", {}, fakeHass({ lists: { "todo.fragrances": list } }));
  const all = text(el);
  assert.match(all, /3 bottles · 1 worn this month · 1 unrated/);
  assert.match(all, /Eau de parfum ?1 ?bottle/);
  assert.match(all, /Sprays & mists ?1 ?bottle/);
  assert.match(all, /Oils & solids ?1 ?bottle/);
  assert.match(all, /Waiting to be worn/);
  assert.match(all, /Dupe of Le Labo Santal 33/);
  assert.doesNotMatch(all.split("Waiting to be worn")[1], /Lush Karma/, "worn today is not waiting");
});

test("What to Wear: settings gear, layering line and exploration marker", async () => {
  const w = loadCards();
  const states = {
    ...pickStates,
    "input_text.wear_suggestion_day": "🆕Lush Karma (71) — something new for a quiet day 🌿",
    "input_text.wear_layer_day": "Dossier Woody Sandalwood — spray the sandalwood first, then Karma over it",
    "input_number.wear_exploration": { state: "30", attributes: { min: 0, max: 100, step: 5, unit_of_measurement: "%" } },
    "input_boolean.wear_layering": "on",
  };
  const hass = fakeHass({ states, lists: { "todo.fragrances": items() } });
  const el = await mount(w, "wear-pick-card", {}, hass);
  const root = el.shadowRoot;
  assert.match(text(el), /Lush Karma/);
  assert.doesNotMatch(root.querySelector(".pick").textContent, /🆕/);
  assert.match(text(el), /Something new/);
  assert.match(root.querySelector(".layer").textContent.replace(/\s+/g, " "), /Layer with ?Dossier Woody Sandalwood spray the sandalwood first/);
  root.querySelector('.layer [data-a="wear"]').click();
  root.querySelector('[data-a="tuning"]').click();
  const panel = root.querySelector(".body > .well").textContent.replace(/\s+/g, " ");
  assert.match(panel, /Exploration ?30%/);
  assert.match(panel, /Layering suggestions On/);
  assert.doesNotMatch(panel, /Use it up|not found/, "rows for missing entities are left out");
  root.querySelector('[data-a="toggle"][data-entity="input_boolean.wear_layering"]').click();
  const slider = root.querySelector('[data-a="tune-set"]');
  slider.value = "60";
  slider.dispatchEvent(new w.Event("change", { bubbles: true }));
  const calls = hass.calls.map((c) => `${c.domain}.${c.service}:${c.data.variables?.scent || c.data.entity_id || ""}`);
  assert.ok(calls.includes("script.turn_on:Dossier Woody Sandalwood"), calls.join(" "));
  assert.ok(calls.some((c) => c.startsWith("input_boolean.") && c.endsWith("wear_layering")), calls.join(" "));
  assert.ok(calls.includes("input_number.set_value:input_number.wear_exploration"), calls.join(" "));
});

test("What to Wear: no gear without settings entities, no layer line when empty", async () => {
  const w = loadCards();
  const el = await mount(w, "wear-pick-card", {}, fakeHass({ states: { ...pickStates, "input_text.wear_layer_day": "" }, lists: { "todo.fragrances": items() } }));
  assert.equal(el.shadowRoot.querySelector('[data-a="tuning"]'), null);
  assert.equal(el.shadowRoot.querySelector(".layer"), null);
});
