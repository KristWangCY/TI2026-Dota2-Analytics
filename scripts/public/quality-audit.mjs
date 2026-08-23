import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

function toEpochSeconds(value) {
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed / 1000 : NaN;
}

function parseWindow(date, endExclusive = false) {
  if (!date) return undefined;
  const parsed = Date.parse(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(parsed)) throw new Error(`Invalid date: ${date}`);
  return parsed / 1000 + (endExclusive ? 86_400 : 0);
}

export function auditMatches(matches, options = {}) {
  const errors = [];
  const warnings = [];
  const seen = new Set();
  const now = options.nowSeconds ?? Date.now() / 1000;
  const start = options.startSeconds;
  const endExclusive = options.endExclusiveSeconds;

  for (const [index, match] of matches.entries()) {
    const prefix = `match[${index}]`;
    const id = String(match.match_id ?? "");
    if (!id) errors.push(`${prefix}: missing match_id`);
    else if (seen.has(id)) errors.push(`${prefix}: duplicate match_id ${id}`);
    else seen.add(id);

    const startTime = toEpochSeconds(match.start_time);
    if (!Number.isFinite(startTime)) errors.push(`${prefix}: invalid start_time`);
    else {
      if (startTime > now) errors.push(`${prefix}: future start_time`);
      if (start !== undefined && startTime < start) errors.push(`${prefix}: before registered window`);
      if (endExclusive !== undefined && startTime >= endExclusive) errors.push(`${prefix}: after registered window`);
    }

    if (!match.radiant_team || !match.dire_team || match.radiant_team === match.dire_team) {
      errors.push(`${prefix}: invalid team identity`);
    }
    if (!new Set(["radiant", "dire"]).has(match.winner)) errors.push(`${prefix}: invalid winner side`);
    if (match.player_rows !== undefined && Number(match.player_rows) !== 10) {
      errors.push(`${prefix}: player coverage is not 10 rows`);
    }
    if (Array.isArray(match.source_conflicts) && match.source_conflicts.length > 0) {
      errors.push(`${prefix}: unresolved source conflict`);
    }

    const duration = Number(match.duration_seconds);
    if (!Number.isFinite(duration) || duration <= 0) errors.push(`${prefix}: invalid duration`);
    else if (duration < 300 || duration > 7200) warnings.push(`${prefix}: duration outlier requires review`);

    const actions = Array.isArray(match.bp_actions) ? match.bp_actions : [];
    if (actions.length !== 24) {
      warnings.push(`${prefix}: incomplete BP quarantined (${actions.length}/24)`);
    } else {
      const orders = new Set(actions.map((action) => Number(action.order)));
      if (orders.size !== 24 || Math.min(...orders) !== 0 || Math.max(...orders) !== 23) {
        errors.push(`${prefix}: BP order must be unique 0..23`);
      }
      for (const action of actions) {
        if (!new Set(["pick", "ban"]).has(action.action)) errors.push(`${prefix}: invalid BP action`);
        if (!new Set(["radiant", "dire"]).has(action.side)) errors.push(`${prefix}: invalid BP side`);
        if (!Number.isInteger(Number(action.hero_id)) || Number(action.hero_id) <= 0) {
          errors.push(`${prefix}: invalid hero_id`);
        }
      }
    }
  }

  return {
    status: errors.length === 0 ? "pass" : "fail",
    matches: matches.length,
    errors,
    warnings,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const input = args.find((arg) => !arg.startsWith("--"));
  if (!input) throw new Error("Usage: quality-audit.mjs input.json [--start YYYY-MM-DD --end YYYY-MM-DD]");
  const parsed = JSON.parse(await readFile(input, "utf8"));
  const matches = Array.isArray(parsed) ? parsed : parsed.matches;
  if (!Array.isArray(matches)) throw new Error("Input must be an array or an object with matches[]");
  const value = (name) => {
    const index = args.indexOf(name);
    return index === -1 ? undefined : args[index + 1];
  };
  const report = auditMatches(matches, {
    startSeconds: parseWindow(value("--start")),
    endExclusiveSeconds: parseWindow(value("--end"), true),
  });
  console.log(JSON.stringify(report, null, 2));
  if (report.status !== "pass") process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

