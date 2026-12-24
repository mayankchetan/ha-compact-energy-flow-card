import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Minimal browserless HTMLElement shim so card lifecycle & validation run cleanly under Node
class FakeElement {
  attachShadow() {
    this.shadowRoot = {
      innerHTML: "",
      querySelectorAll: () => [],
    };
    return this.shadowRoot;
  }
  dispatchEvent() {
    return true;
  }
}

globalThis.HTMLElement = FakeElement;

const { CompactEnergyFlowCard } = await import("../src/card.js");

test("setConfig validates required entities and applies safe defaults", () => {
  const card = new CompactEnergyFlowCard();
  assert.throws(() => card.setConfig({}), /entities/);
  assert.throws(() => card.setConfig({ entities: { gas: { energy: "sensor.g" } } }), /solar/);

  card.setConfig(CompactEnergyFlowCard.getStubConfig());
  assert.deepEqual(card.getGridOptions(), { rows: 3, min_rows: 2, columns: 12, min_columns: 6 });
  assert.equal(card.getCardSize(), 3);
  assert.equal(card._config.clickable_entities, false);
});

test("hass setter renders updated state and skips redundant renders on unchanged entities", () => {
  const card = new CompactEnergyFlowCard();
  card.setConfig({
    entities: {
      solar: { energy: "sensor.solar_kwh", power: "sensor.solar_w" },
      home: { energy: "sensor.home_kwh", power: "sensor.home_w" },
    },
  });
  const hass = {
    states: {
      "sensor.solar_kwh": { state: "1.5", attributes: { unit_of_measurement: "kWh" } },
      "sensor.solar_w": { state: "600", attributes: { unit_of_measurement: "W" } },
      "sensor.home_kwh": { state: "5.2", attributes: { unit_of_measurement: "kWh" } },
      "sensor.home_w": { state: "900", attributes: { unit_of_measurement: "W" } },
    },
  };
  card.hass = hass;
  const firstHtml = card.shadowRoot.innerHTML;
  assert.ok(firstHtml.includes("1.50 kWh"));
  assert.ok(firstHtml.includes("600 W"));

  // Unrelated entity changes must not re-render DOM
  card.shadowRoot.innerHTML = "SENTINEL";
  card.hass = { states: { ...hass.states, "sensor.unrelated": { state: "42", attributes: {} } } };
  assert.equal(card.shadowRoot.innerHTML, "SENTINEL");
});

test("dist/compact-energy-flow-card.js parses cleanly and contains valid custom element registration", () => {
  const distPath = path.join(ROOT, "dist", "compact-energy-flow-card.js");
  assert.ok(fs.existsSync(distPath), "dist/compact-energy-flow-card.js must exist");
  const code = fs.readFileSync(distPath, "utf8");
  assert.ok(code.includes("compact-energy-flow-card"));
  assert.ok(!/^\s*import\s+.*from\s+["']\./m.test(code), "bundle must have zero relative imports");
  execFileSync(process.execPath, ["--check", distPath], { stdio: "pipe" });
});

test("card renders total_energy legend and rate pill inside flex footer", () => {
  const card = new CompactEnergyFlowCard();
  card.setConfig({
    ring_mode: "total_energy",
    color_scheme: "high_contrast",
    show_share_legend: true,
    gas_mj_per_unit: 0.89,
    rate_entity: "sensor.rate",
    entities: {
      grid: { energy_in: "sensor.grid_in" },
      home: { energy: "sensor.home_kwh" },
      gas: { energy: "sensor.gas" },
    },
  });
  card.hass = {
    states: {
      "sensor.grid_in": { state: "3.124", attributes: { unit_of_measurement: "kWh" } },
      "sensor.home_kwh": { state: "3.124", attributes: { unit_of_measurement: "kWh" } },
      "sensor.gas": { state: "134", attributes: { unit_of_measurement: "ft³" } },
      "sensor.rate": { state: "0.068", attributes: { unit_of_measurement: "USD/kWh" } },
    },
  };
  const html = card.shadowRoot.innerHTML;
  assert.ok(html.includes('class="cef-footer"'));
  assert.ok(html.includes("131 MJ"));
  assert.ok(html.includes("Gas 91%"));
  assert.ok(html.includes("Grid 9%"));
  assert.ok(html.includes("$0.068/kWh"));
});
