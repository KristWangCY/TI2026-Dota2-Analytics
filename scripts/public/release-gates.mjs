import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const TECHNICAL_CONTROLS = [
  "data_quality",
  "temporal_integrity",
  "baseline_value",
  "calibration",
  "draft_incremental_value",
];

export function evaluateRelease(summary) {
  const controls = summary.release_controls ?? {};
  const failed = TECHNICAL_CONTROLS.filter((name) => controls[name] !== "pass");
  const requiredState = failed.length === 0 ? "candidate_for_owner_review" : "research_only";
  const errors = [];
  if (summary.release_state !== "research_only") {
    errors.push("Public summary must remain research_only");
  }
  if (requiredState === "research_only" && summary.release_state !== requiredState) {
    errors.push("Failed technical controls must fail closed");
  }
  return {
    status: errors.length === 0 ? "pass" : "fail",
    failed_technical_controls: failed,
    required_state: requiredState,
    published_state: summary.release_state,
    errors,
  };
}

async function main() {
  const input = process.argv[2] ?? "reports/public_summary.json";
  const summary = JSON.parse(await readFile(input, "utf8"));
  const result = evaluateRelease(summary);
  console.log(JSON.stringify(result, null, 2));
  if (result.status !== "pass") process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
