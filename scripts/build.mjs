#!/usr/bin/env node
/**
 * Zero-dependency bundler that stitches src modules into dist/compact-energy-flow-card.js.
 * Usage:
 *   node scripts/build.mjs          # write dist/compact-energy-flow-card.js
 *   node scripts/build.mjs --check  # exit 1 if dist/ is stale
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

const MODULES = ["src/icons.js", "src/math.js", "src/layout.js", "src/render.js", "src/card.js"];

function stripModuleDirectives(source) {
  return source
    .replace(/^\s*import\s+[\s\S]*?from\s+["']\.\/[^"']+["'];\s*\r?\n?/gm, "")
    .replace(/^export\s+(?=(?:async\s+)?(?:function|class|const|let|var)\b)/gm, "");
}

function bundle() {
  const parts = MODULES.map((rel) => {
    const raw = fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
    return `// ---- ${rel} ----\n${stripModuleDirectives(raw).trim()}\n`;
  });

  const banner = [
    `/**`,
    ` * Compact Energy Flow Card v${pkg.version}`,
    ` * https://github.com/mayankchetan/ha-compact-energy-flow-card`,
    ` * License: MIT`,
    ` */`,
  ].join("\n");

  const footer = `\nexport { CompactEnergyFlowCard, registerCard, computeTelemetry, computeLayout, renderFlowSvg };\n`;
  return `${banner}\n\n${parts.join("\n")}${footer}`;
}

const outPath = path.join(ROOT, "dist", "compact-energy-flow-card.js");
const next = bundle();

if (process.argv.includes("--check")) {
  if (!fs.existsSync(outPath)) {
    console.error("Missing dist/compact-energy-flow-card.js. Run: npm run build");
    process.exit(1);
  }
  const current = fs.readFileSync(outPath, "utf8").replace(/\r\n/g, "\n");
  if (current !== next) {
    console.error("dist/compact-energy-flow-card.js is out of date. Run: npm run build");
    process.exit(1);
  }
  console.log("dist/compact-energy-flow-card.js is up to date.");
} else {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, next, "utf8");
  console.log(`Built ${path.relative(ROOT, outPath)} (${Buffer.byteLength(next, "utf8")} bytes).`);
}
