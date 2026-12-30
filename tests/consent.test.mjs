import assert from "node:assert/strict";
import test from "node:test";
import { ADS, DURATION, parseChoice, VERSION } from "../lib/consent.ts";

test("publicité : jamais d'accord supposé", () => {
  const now = 1_800_000_000_000, c = (o) => parseChoice(JSON.stringify({ v: VERSION, ok: true, at: now - 1000, ...o }), now);
  assert.equal(c({}), "yes");
  assert.equal(c({ ok: false }), "no");
  for (const o of [{ ok: "true" }, { ok: 1 }, { v: VERSION + 1 }, { at: now - DURATION }, { at: now + 5000 }, { at: null }]) assert.equal(c(o), "none", JSON.stringify(o));
  for (const s of [null, "", "yes", "{", "null", "[]"]) assert.equal(parseChoice(s, now), "none", String(s));
  assert.equal(ADS, false, "éteinte sans réglage");
});
