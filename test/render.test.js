import test from "node:test";
import assert from "node:assert/strict";
import { computeTelemetry } from "../src/math.js";
import { computeLayout } from "../src/layout.js";
import { renderCardStyles, renderFlowSvg, renderShareLegend } from "../src/render.js";

const SAMPLE_CONFIG = {
  rate_entity: "sensor.rate",
  entities: {
    solar: { energy: "sensor.solar_e", power: "sensor.solar_p" },
    grid: { energy_in: "sensor.grid_e", power: "sensor.grid_p" },
    battery: { soc: "sensor.batt_soc", power: "sensor.batt_p" },
    home: { energy: "sensor.home_e", power: "sensor.home_p" },
    gas: { energy: "sensor.gas_e" },
    water: { energy: "sensor.water_e", rate: "sensor.water_r" },
  },
};

const SAMPLE_STATES = {
  "sensor.solar_e": { state: "2.4", attributes: { unit_of_measurement: "kWh" } },
  "sensor.solar_p": { state: "500", attributes: { unit_of_measurement: "W" } },
  "sensor.grid_e": { state: "9.58", attributes: { unit_of_measurement: "kWh" } },
  "sensor.grid_p": { state: "1400", attributes: { unit_of_measurement: "W" } },
  "sensor.batt_soc": { state: "25", attributes: { unit_of_measurement: "%" } },
  "sensor.batt_p": { state: "0", attributes: { unit_of_measurement: "W" } },
  "sensor.home_e": { state: "11.9", attributes: { unit_of_measurement: "kWh" } },
  "sensor.home_p": { state: "1900", attributes: { unit_of_measurement: "W" } },
  "sensor.gas_e": { state: "272", attributes: { unit_of_measurement: "ft³" } },
  "sensor.water_e": { state: "unavailable", attributes: { unit_of_measurement: "gal" } },
  "sensor.water_r": { state: "0", attributes: { unit_of_measurement: "gal/h" } },
  "sensor.rate": { state: "0.068", attributes: { unit_of_measurement: "USD/kWh" } },
};

test("renderFlowSvg emits Home Assistant CSS variables, daily and live values, and clean fallback", () => {
  const model = computeTelemetry(SAMPLE_STATES, { ...SAMPLE_CONFIG, display_mode: "both" });
  const layout = computeLayout({ width: 395, height: 184, active: model.active });
  const svg = renderFlowSvg(model, layout, { animate: true, clickable: false });

  assert.match(svg, /--energy-solar-color/);
  assert.match(svg, /--energy-grid-consumption-color/);
  assert.match(svg, /--energy-gas-color/);
  assert.match(svg, /--energy-water-color/);
  assert.ok(svg.includes("2.40 kWh"));
  assert.ok(svg.includes("500 W"));
  assert.ok(svg.includes("9.58 kWh"));
  assert.ok(svg.includes("1.4 kW"));
  assert.ok(svg.includes("25%"));
  assert.ok(svg.includes("272 ft³"));
  assert.ok(svg.includes("--")); // water unavailable fallback
  assert.equal(model.rateLabel, "$0.068/kWh");
});

test("renderFlowSvg supports energy-only and power-only display modes", () => {
  const layout = computeLayout({
    width: 395,
    height: 184,
    active: { solar: true, grid: true, battery: true, home: true, gas: true, water: true },
  });

  const energyModel = computeTelemetry(SAMPLE_STATES, { ...SAMPLE_CONFIG, display_mode: "energy" });
  const energySvg = renderFlowSvg(energyModel, layout);
  assert.ok(energySvg.includes("2.40 kWh"));
  assert.ok(!energySvg.includes("500 W"));

  const powerModel = computeTelemetry(SAMPLE_STATES, { ...SAMPLE_CONFIG, display_mode: "power" });
  const powerSvg = renderFlowSvg(powerModel, layout);
  assert.ok(powerSvg.includes("500 W"));
  assert.ok(!powerSvg.includes("2.40 kWh"));
});

test("renderCardStyles keeps rate pill in flex flow instead of overlapping node labels", () => {
  const css = renderCardStyles();
  const pillBlock = css.slice(css.indexOf(".cef-rate-pill"));
  assert.ok(!pillBlock.includes("position: absolute"), "rate pill must not float over SVG labels");
  assert.match(css, /flex-direction:\s*column/);
});

test("renderFlowSvg supports high_contrast segmented Home ring and share legend", () => {
  const cfg = {
    ...SAMPLE_CONFIG,
    ring_mode: "total_energy",
    color_scheme: "high_contrast",
    show_share_legend: true,
    gas_mj_per_unit: 0.89,
  };
  const model = computeTelemetry(SAMPLE_STATES, cfg);
  const layout = computeLayout({ width: 395, height: 184, active: model.active });
  const svg = renderFlowSvg(model, layout, { colorScheme: "high_contrast" });
  assert.ok(svg.includes("#F43F5E"));
  assert.ok(svg.includes("#3B82F6"));
  assert.ok(svg.includes("#FFB300"));
  assert.ok(svg.includes("#22D3EE"));
  assert.ok(svg.includes('stroke-width="5.2"'));

  const legend = renderShareLegend(model, { colorScheme: "high_contrast" });
  assert.ok(legend.includes("cef-legend"));
  assert.ok(legend.includes("MJ"));
  assert.ok(legend.includes("Gas"));
  assert.ok(legend.includes("#F43F5E"));
  assert.ok(!legend.includes("Water"));
});
