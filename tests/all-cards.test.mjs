import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCards, fakeHass, mount } from "./helpers.mjs";

test("every card registers and renders with its stub config", async () => {
  const w = loadCards();
  const cards = [...w.customCards].map((c) => String(c.type));
  assert.deepEqual([...cards].sort(), [
    "fragrance-inventory-card", "fragrance-loaded-card", "fragrance-picks-card", "fragrance-stash-card",
    "perfume-collection-card", "perfume-stash-card", "pura-mini-card", "room-fragrance-card", "wear-pick-card",
  ]);
  const hass = fakeHass();
  for (const tag of cards) {
    const cls = w.customElements.get(tag);
    assert.ok(cls, `${tag} is defined`);
    const stub = cls.getStubConfig ? cls.getStubConfig(hass) : {};
    const el = await mount(w, tag, stub, hass);
    assert.ok(el.shadowRoot.innerHTML.length > 0, `${tag} rendered`);
    if (cls.getConfigForm) assert.ok(Array.isArray(cls.getConfigForm().schema), `${tag} has an editor form`);
  }
});
