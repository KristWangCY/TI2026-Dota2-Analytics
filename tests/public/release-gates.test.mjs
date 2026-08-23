import assert from "node:assert/strict";
import test from "node:test";
import { evaluateRelease } from "../../scripts/public/release-gates.mjs";

test("failed baseline, calibration, and draft controls remain research-only", () => {
  const result = evaluateRelease({
    release_state: "research_only",
    release_controls: {
      data_quality: "pass",
      temporal_integrity: "pass",
      baseline_value: "reject",
      calibration: "reject",
      draft_incremental_value: "reject",
    },
  });
  assert.equal(result.status, "pass");
  assert.equal(result.required_state, "research_only");
  assert.deepEqual(result.failed_technical_controls, ["baseline_value", "calibration", "draft_incremental_value"]);
});

test("a public summary cannot silently claim a release state", () => {
  const result = evaluateRelease({
    release_state: "production",
    release_controls: {
      data_quality: "pass",
      temporal_integrity: "pass",
      baseline_value: "pass",
      calibration: "pass",
      draft_incremental_value: "pass",
    },
  });
  assert.equal(result.status, "fail");
});

