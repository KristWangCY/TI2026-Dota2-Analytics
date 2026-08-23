import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT_FILES = new Set([
  ".gitignore",
  ".gitkeep",
  "LICENSE",
  "NOTICE.md",
  "README.md",
  "package.json",
  "package-lock.json",
]);
const ALLOWED_PREFIXES = [
  ".github/workflows/",
  "data/public/",
  "docs/public/",
  "governance/",
  "reports/",
  "scripts/public/",
  "tests/public/",
];
const FORBIDDEN_SEGMENTS = new Set(["agents", "raw", "curated", "models", "private"]);
const FORBIDDEN_EXTENSIONS = new Set([
  ".csv", ".jsonl", ".parquet", ".sqlite", ".db", ".pkl", ".pickle", ".joblib", ".zip", ".7z",
]);
const CONTENT_EXEMPT = new Set(["scripts/public/public-release-gate.mjs"]);

function normalized(relativePath) {
  return relativePath.split(path.sep).join("/");
}

async function walk(directory, root = directory) {
  const output = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await walk(absolute, root));
    else output.push(normalized(path.relative(root, absolute)));
  }
  return output.sort();
}

function inspectJsonKeys(value, source, errors, keyPath = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => inspectJsonKeys(item, source, errors, [...keyPath, String(index)]));
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    if (/^(account_?id|steam_?id|steamid|player_slot|personaname|profileurl|avatar|players)$/i.test(key)) {
      errors.push(`${source}: forbidden player field at ${[...keyPath, key].join(".")}`);
    }
    if (/(win|series|champion(ship)?|title)_?probability|predicted_?winner|team_?rank(ing)?|power_?rank(ing)?|betting_?odds/i.test(key)) {
      errors.push(`${source}: forbidden public output field at ${[...keyPath, key].join(".")}`);
    }
    inspectJsonKeys(child, source, errors, [...keyPath, key]);
  }
}

export async function scanPublicTree(root = process.cwd()) {
  const files = await walk(root);
  const errors = [];
  for (const file of files) {
    const segments = file.split("/");
    if (!ROOT_FILES.has(file) && !ALLOWED_PREFIXES.some((prefix) => file.startsWith(prefix))) {
      errors.push(`${file}: path is not on the public allowlist`);
    }
    if (segments.some((segment) => FORBIDDEN_SEGMENTS.has(segment.toLowerCase()))) {
      errors.push(`${file}: forbidden private path segment`);
    }
    if (FORBIDDEN_EXTENSIONS.has(path.extname(file).toLowerCase())) {
      errors.push(`${file}: bulk data or model artifact type is forbidden`);
    }

    const text = await readFile(path.join(root, ...segments), "utf8");
    if (!CONTENT_EXEMPT.has(file)) {
      const sensitivePatterns = [
        /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
        /github_pat_[A-Za-z0-9_]{20,}/,
        /gh[pousr]_[A-Za-z0-9]{20,}/,
        /sk-[A-Za-z0-9_-]{20,}/,
        /Authorization:\s*Bearer\s+\S+/i,
        /[A-Za-z]:\\(?:Users|CodeX|Python)\\/i,
        /api\.deepseek\.com/i,
        /DEEPSEEK_API_KEY/,
        /reasoning_content|<think>/i,
      ];
      for (const pattern of sensitivePatterns) {
        if (pattern.test(text)) errors.push(`${file}: sensitive or internal content pattern found`);
      }
    }

    if (file.endsWith(".json") && file !== "governance/FEATURE_POLICY.json") {
      try {
        inspectJsonKeys(JSON.parse(text), file, errors);
      } catch {
        errors.push(`${file}: invalid JSON`);
      }
    }
  }
  return { status: errors.length === 0 ? "pass" : "fail", files_scanned: files.length, errors };
}

async function main() {
  const report = await scanPublicTree();
  console.log(JSON.stringify(report, null, 2));
  if (report.status !== "pass") process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

