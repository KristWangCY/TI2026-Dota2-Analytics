import assert from "node:assert/strict";
import test from "node:test";
import { auditMatches } from "../../scripts/public/quality-audit.mjs";

function validMatch(overrides = {}) {
  return {
    match_id: 1,
    start_time: "2026-06-01T12:00:00.000Z",
    duration_seconds: 2400,
    radiant_team: "Example Radiant",
    dire_team: "Example Dire",
    winner: "radiant",
    player_rows: 10,
    bp_actions: Array.from({ length: 24 }, (_, order) => ({
      order,
      action: order % 3 === 0 ? "pick" : "ban",
      side: order % 2 === 0 ? "radiant" : "dire",
      hero_id: order + 1,
    })),
    ...overrides,
  };
}

test("a valid offline match passes", () => {
  const report = auditMatches([validMatch()], { nowSeconds: Date.parse("2026-08-23T00:00:00Z") / 1000 });
  assert.equal(report.status, "pass");
  assert.deepEqual(report.errors, []);
});

test("duplicate match IDs fail closed", () => {
  const report = auditMatches([validMatch(), validMatch()]);
  assert.equal(report.status, "fail");
  assert.match(report.errors.join("\n"), /duplicate match_id/);
});

test("future rows fail and incomplete BP is quarantined", () => {
  const report = auditMatches([
    validMatch({ start_time: "2027-01-01T00:00:00Z", bp_actions: [] }),
  ], { nowSeconds: Date.parse("2026-08-23T00:00:00Z") / 1000 });
  assert.equal(report.status, "fail");
  assert.match(report.errors.join("\n"), /future start_time/);
  assert.match(report.warnings.join("\n"), /incomplete BP quarantined/);
});

test("registered UTC window is enforced", () => {
  const report = auditMatches([validMatch()], {
    startSeconds: Date.parse("2026-06-02T00:00:00Z") / 1000,
    endExclusiveSeconds: Date.parse("2026-08-15T00:00:00Z") / 1000,
  });
  assert.equal(report.status, "fail");
  assert.match(report.errors.join("\n"), /before registered window/);
});

