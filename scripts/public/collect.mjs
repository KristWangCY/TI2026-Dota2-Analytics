import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const API_BASE = "https://api.opendota.com/api";
const USER_AGENT = "ti2026-dota2-analytics/1.0 research-only";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function argValue(args, name, fallback = undefined) {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
}

function utcBounds(startDate, endDate) {
  const start = Date.parse(`${startDate}T00:00:00.000Z`);
  const endExclusive = Date.parse(`${endDate}T00:00:00.000Z`) + 86_400_000;
  if (!Number.isFinite(start) || !Number.isFinite(endExclusive) || start >= endExclusive) {
    throw new Error("Invalid UTC date window");
  }
  return { startSeconds: start / 1000, endExclusiveSeconds: endExclusive / 1000 };
}

async function fetchJson(url, { attempts = 3 } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${url}`);
      }
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(500 * 2 ** (attempt - 1));
    }
  }
  throw lastError;
}

function sanitizeMatch(summary, detail) {
  const radiantName = detail.radiant_name ?? summary.radiant_name ?? null;
  const direName = detail.dire_name ?? summary.dire_name ?? null;
  const picksBans = Array.isArray(detail.picks_bans) ? detail.picks_bans : [];
  return {
    match_id: Number(detail.match_id ?? summary.match_id),
    start_time: new Date(Number(detail.start_time ?? summary.start_time) * 1000).toISOString(),
    duration_seconds: Number(detail.duration ?? summary.duration),
    patch: detail.patch ?? null,
    league_id: Number(detail.leagueid ?? summary.leagueid ?? 0),
    radiant_team: radiantName,
    dire_team: direName,
    winner: detail.radiant_win ? "radiant" : "dire",
    player_rows: 10,
    bp_actions: picksBans
      .map((action) => ({
        order: Number(action.order),
        action: action.is_pick ? "pick" : "ban",
        side: Number(action.team) === 0 ? "radiant" : "dire",
        hero_id: Number(action.hero_id),
      }))
      .sort((a, b) => a.order - b.order),
  };
}

export async function collect({ startDate, endDate, maxPages = 500, delayMs = 250, fixture }) {
  const { startSeconds, endExclusiveSeconds } = utcBounds(startDate, endDate);
  if (fixture) {
    const parsed = JSON.parse(await readFile(fixture, "utf8"));
    return Array.isArray(parsed) ? parsed : parsed.matches;
  }

  const summaries = [];
  const seen = new Set();
  let beforeId;

  for (let page = 0; page < maxPages; page += 1) {
    const suffix = beforeId ? `?less_than_match_id=${beforeId}` : "";
    const batch = await fetchJson(`${API_BASE}/proMatches${suffix}`);
    if (!Array.isArray(batch) || batch.length === 0) break;

    for (const match of batch) {
      const startTime = Number(match.start_time);
      const id = Number(match.match_id);
      if (startTime >= startSeconds && startTime < endExclusiveSeconds && !seen.has(id)) {
        summaries.push(match);
        seen.add(id);
      }
    }

    const oldest = Math.min(...batch.map((match) => Number(match.start_time)));
    beforeId = Math.min(...batch.map((match) => Number(match.match_id)));
    if (oldest < startSeconds) break;
    await sleep(delayMs);
  }

  const matches = [];
  for (const summary of summaries.sort((a, b) => Number(a.start_time) - Number(b.start_time))) {
    const detail = await fetchJson(`${API_BASE}/matches/${summary.match_id}`);
    matches.push(sanitizeMatch(summary, detail));
    await sleep(delayMs);
  }
  return matches;
}

async function main() {
  const args = process.argv.slice(2);
  const startDate = argValue(args, "--start");
  const endDate = argValue(args, "--end");
  const output = argValue(args, "--output", "data/raw/matches.json");
  const fixture = argValue(args, "--fixture");
  const maxPages = Number(argValue(args, "--max-pages", "500"));
  const delayMs = Number(argValue(args, "--delay-ms", "250"));
  if (!startDate || !endDate) {
    throw new Error("Usage: collect.mjs --start YYYY-MM-DD --end YYYY-MM-DD [--output path]");
  }
  const matches = await collect({ startDate, endDate, maxPages, delayMs, fixture });
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, `${JSON.stringify({ collected_at_utc: new Date().toISOString(), matches }, null, 2)}\n`);
  console.log(JSON.stringify({ output, matches: matches.length, player_rows_published: false }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

