import test from "node:test";
import assert from "node:assert/strict";
import { computeLayout } from "../src/layout.js";

const SIZES = [
  { width: 395, height: 184, expectedMode: "compact" },
  { width: 395, height: 248, expectedMode: "compact" },
  { width: 500, height: 200, expectedMode: "compact" },
  { width: 280, height: 320, expectedMode: "stacked" },
];

const ACTIVE_SETS = [
  { name: "full-6", active: { solar: true, grid: true, battery: true, home: true, gas: true, water: true } },
  { name: "no-water-gas-4", active: { solar: true, grid: true, battery: true, home: true, gas: false, water: false } },
  { name: "gas-only-5", active: { solar: true, grid: true, battery: true, home: true, gas: true, water: false } },
  { name: "water-only-5", active: { solar: true, grid: true, battery: true, home: true, gas: false, water: true } },
];

function checkInvariants(layout, context) {
  const entries = Object.entries(layout.nodes);
  const { vbWidth, vbHeight, r } = layout;

  // Every circle and its label must stay strictly inside viewBox bounds
  for (const [key, pos] of entries) {
    assert.ok(pos.cx - r >= 4, `${context} ${key} left out of bounds`);
    assert.ok(pos.cx + r <= vbWidth - 4, `${context} ${key} right out of bounds`);
    assert.ok(pos.cy - r >= 16, `${context} ${key} top label clearance too small`);
    assert.ok(pos.cy + r <= vbHeight - 16, `${context} ${key} bottom label clearance too small`);
  }

  // Strict non-overlap invariant: distance between every pair of circle centers >= 2*r + 8
  const minDist = 2 * r + 8;
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [k1, a] = entries[i];
      const [k2, b] = entries[j];
      const dist = Math.hypot(a.cx - b.cx, a.cy - b.cy);
      assert.ok(dist >= minDist, `${context} ${k1}<->${k2} dist=${dist.toFixed(1)} < ${minDist}`);
    }
  }
}

test("layout switches modes accurately and satisfies bounds and non-overlap invariants across all sizes", () => {
  for (const sz of SIZES) {
    for (const set of ACTIVE_SETS) {
      const layout = computeLayout({ width: sz.width, height: sz.height, active: set.active });
      assert.equal(layout.mode, sz.expectedMode);
      checkInvariants(layout, `${sz.width}x${sz.height}/${set.name}`);
    }
  }
});

test("compact layout narrows viewBox when neither gas nor water is configured", () => {
  const full = computeLayout({
    width: 395,
    height: 184,
    active: { solar: true, grid: true, battery: true, home: true, gas: true, water: true },
  });
  const electricOnly = computeLayout({
    width: 395,
    height: 184,
    active: { solar: true, grid: true, battery: true, home: true, gas: false, water: false },
  });
  assert.ok(electricOnly.vbWidth < full.vbWidth);
  assert.equal(electricOnly.nodes.gas, undefined);
  assert.equal(electricOnly.nodes.water, undefined);
});

test("compact layout scales viewBox width for wider containers and uses r >= 40", () => {
  const active = { solar: true, grid: true, battery: true, home: true, gas: true, water: true };
  const tallCompact = computeLayout({ width: 395, height: 248, active });
  const wideCompact = computeLayout({ width: 500, height: 200, active });
  assert.ok(tallCompact.r >= 40 && wideCompact.r >= 40);
  assert.ok(wideCompact.vbWidth > tallCompact.vbWidth);
});
