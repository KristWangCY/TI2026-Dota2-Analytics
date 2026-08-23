import assert from "node:assert/strict";
import test from "node:test";
import { scanPublicTree } from "../../scripts/public/public-release-gate.mjs";

test("the repository contains only public-safe allowlisted artifacts", async () => {
  const report = await scanPublicTree(process.cwd());
  assert.equal(report.status, "pass", report.errors.join("\n"));
});

