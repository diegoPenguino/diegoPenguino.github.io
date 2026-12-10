// Tests for the Secret Santa draw in secret-santa/assets/ (no emulator needed).

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "node:test";
import { drawCircle, emailId, forbiddenPairs } from "../../secret-santa/assets/draw.js";
import { HISTORY, PEOPLE, YEAR } from "../../secret-santa/assets/people.js";

const NAMES = PEOPLE.map((p) => p.name);

describe("Secret Santa draw", () => {
  test("the fixed participants are 12 different people with valid ids", () => {
    assert.equal(PEOPLE.length, 12);
    assert.equal(new Set(NAMES).size, 12);
    assert.equal(new Set(PEOPLE.map((p) => p.id)).size, 12);
    for (const p of PEOPLE) assert.match(p.id, /^[0-9a-f]{64}$/);
    for (const y of Object.keys(HISTORY)) {
      for (const [g, r] of Object.entries(HISTORY[y])) {
        assert.ok(NAMES.includes(g) && NAMES.includes(r), `${y}: ${g} -> ${r}`);
      }
    }
  });

  test("is one circle through everyone that never repeats the last two years", () => {
    const forbidden = forbiddenPairs({ year: YEAR, history: HISTORY });
    for (let run = 0; run < 500; run++) {
      const pairs = drawCircle(NAMES, forbidden);
      assert.equal(pairs.length, NAMES.length);
      assert.deepEqual(new Set(pairs.map((p) => p.recipient)), new Set(NAMES));
      const to = Object.fromEntries(pairs.map((p) => [p.giver, p.recipient]));
      // Following the arrows from anyone visits everyone before coming back.
      let at = NAMES[0];
      for (let i = 1; i < NAMES.length; i++) {
        at = to[at];
        assert.notEqual(at, NAMES[0]);
      }
      assert.equal(to[at], NAMES[0]);
      for (const y of [YEAR - 2, YEAR - 1]) {
        for (const [g, r] of Object.entries(HISTORY[y])) assert.notEqual(to[g], r, `${g} got ${r} again`);
      }
    }
  });

  test("respects avoid in both directions and only looks back two years", () => {
    const forbidden = forbiddenPairs({ year: YEAR, history: HISTORY, avoid: [["Jen", "Mar"]] });
    assert.ok(forbidden.has("Jen\u2192Mar") && forbidden.has("Mar\u2192Jen"));
    const later = forbiddenPairs({ year: YEAR + 1, history: HISTORY });
    assert.ok(later.has("Vieja\u2192Jorge"));
    assert.ok(!later.has("Vieja\u2192Alba"));
  });

  test("every valid circle can come out", () => {
    const seen = new Set();
    for (let run = 0; run < 400; run++) {
      seen.add(drawCircle(["A", "B", "C", "D"], new Set()).map((p) => p.giver + p.recipient).sort().join());
    }
    assert.equal(seen.size, 6); // (4 - 1)! circles
  });

  test("says so when no draw is possible", () => {
    const forbidden = new Set(["A\u2192B", "A\u2192C"]);
    assert.throws(() => drawCircle(["A", "B", "C"], forbidden, { maxTries: 200 }), /No encontré/);
  });

  test("emailId is the hex SHA-256 of the lowercase, trimmed email", async () => {
    const expected = createHash("sha256").update("ana@example.com").digest("hex");
    assert.equal(await emailId("  Ana@Example.com "), expected);
  });
});
