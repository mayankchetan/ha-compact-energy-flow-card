import test from "node:test";
import assert from "node:assert/strict";
import { computeTelemetry, formatEnergy, formatMj, formatPower, formatRate, parseNumeric, toGasMj, toKwh, toWatts } from "../src/math.js";

test("parseNumeric rejects unavailable and non-numeric strings", () => {
  assert.equal(parseNumeric("unavailable"), null);
  assert.equal(parseNumeric("unknown"), null);
  assert.equal(parseNumeric(""), null);
  assert.equal(parseNumeric("12.5"), 12.5);
  assert.equal(parseNumeric(-450), -450);
});

test("unit conversions normalize power and energy cleanly", () => {
  assert.equal(toWatts(1.9, "kW"), 1900);
  assert.equal(toWatts(875, "W"), 875);
  assert.equal(toKwh(500, "Wh"), 0.5);
  assert.equal(formatPower(875), "875 W");
  assert.equal(formatPower(1920), "1.92 kW");
  assert.equal(formatEnergy(0.09), "0.09 kWh");
  assert.equal(formatEnergy(23.8), "23.8 kWh");
  assert.equal(formatRate(0.068, "USD/kWh"), "$0.068/kWh");
});

test("computeTelemetry handles both signed and split grid sensors and computes source shares", () => {
  const states = {
    "sensor.solar_gen": { state: "10.0", attributes: { unit_of_measurement: "kWh" } },
    "sensor.solar_w": { state: "2.5", attributes: { unit_of_measurement: "kW" } },
    "sensor.grid_in": { state: "5.0", attributes: { unit_of_measurement: "kWh" } },
    "sensor.grid_out": { state: "2.0", attributes: { unit_of_measurement: "kWh" } },
    "sensor.grid_w": { state: "-800", attributes: { unit_of_measurement: "W" } },
    "sensor.batt_soc": { state: "64", attributes: { unit_of_measurement: "%" } },
    "sensor.batt_w": { state: "-900", attributes: { unit_of_measurement: "W" } },
    "sensor.home_kwh": { state: "13.0", attributes: { unit_of_measurement: "kWh" } },
    "sensor.home_w": { state: "800", attributes: { unit_of_measurement: "W" } },
    "sensor.gas": { state: "240", attributes: { unit_of_measurement: "ft³" } },
    "sensor.water": { state: "32", attributes: { unit_of_measurement: "gal" } },
    "sensor.water_rate": { state: "0", attributes: { unit_of_measurement: "gal/h" } },
  };
  const cfg = {
    entities: {
      solar: { energy: "sensor.solar_gen", power: "sensor.solar_w" },
      grid: { energy_in: "sensor.grid_in", energy_out: "sensor.grid_out", power: "sensor.grid_w" },
      battery: { soc: "sensor.batt_soc", power: "sensor.batt_w" },
      home: { energy: "sensor.home_kwh", power: "sensor.home_w" },
      gas: { energy: "sensor.gas" },
      water: { energy: "sensor.water", rate: "sensor.water_rate" },
    },
  };

  const model = computeTelemetry(states, cfg);
  assert.equal(model.nodes.solar.primary, "10.0 kWh");
  assert.equal(model.nodes.solar.secondary, "2.5 kW");
  assert.equal(model.nodes.grid.exporting, true);
  assert.equal(model.nodes.grid.primary, "↓5.0 ↑2.0");
  assert.equal(model.nodes.grid.secondary, "← 800 W");
  assert.equal(model.nodes.battery.primary, "64%");
  assert.equal(model.nodes.battery.discharging, true);
  assert.equal(model.flows.solar_home, true);
  assert.equal(model.flows.solar_grid, true);
  assert.equal(model.flows.battery_home, true);
  const sum = model.shares.solar + model.shares.battery + model.shares.grid;
  assert.ok(Math.abs(sum - 1) < 1e-6);
});

test("computeTelemetry flips battery sign cleanly when invert_state is true", () => {
  const states = {
    "sensor.batt_p": { state: "1500", attributes: { unit_of_measurement: "W" } },
    "sensor.batt_soc": { state: "50", attributes: { unit_of_measurement: "%" } },
    "sensor.home_p": { state: "1500", attributes: { unit_of_measurement: "W" } },
  };
  const cfg = {
    entities: {
      battery: { power: "sensor.batt_p", soc: "sensor.batt_soc", invert_state: true },
      home: { power: "sensor.home_p" },
    },
  };
  const model = computeTelemetry(states, cfg);
  assert.equal(model.nodes.battery.discharging, true);
  assert.equal(model.flows.battery_home, true);
});

test("computeTelemetry promotes live power to primary when daily energy is unknown in both mode", () => {
  const states = {
    "sensor.solar_kwh": { state: "unknown", attributes: { unit_of_measurement: "kWh" } },
    "sensor.solar_w": { state: "633", attributes: { unit_of_measurement: "W" } },
    "sensor.grid_kwh": { state: "unknown", attributes: { unit_of_measurement: "kWh" } },
    "sensor.grid_w": { state: "695", attributes: { unit_of_measurement: "W" } },
    "sensor.home_kwh": { state: "unknown", attributes: { unit_of_measurement: "kWh" } },
    "sensor.home_w": { state: "695", attributes: { unit_of_measurement: "W" } },
  };
  const cfg = {
    display_mode: "both",
    entities: {
      solar: { energy: "sensor.solar_kwh", power: "sensor.solar_w" },
      grid: { energy_in: "sensor.grid_kwh", power: "sensor.grid_w" },
      home: { energy: "sensor.home_kwh", power: "sensor.home_w" },
    },
  };
  const model = computeTelemetry(states, cfg);
  assert.equal(model.nodes.solar.primary, "633 W");
  assert.equal(model.nodes.solar.secondary, "");
  assert.equal(model.nodes.grid.primary, "→ 695 W");
  assert.equal(model.nodes.grid.secondary, "");
  assert.equal(model.nodes.home.primary, "695 W");
  assert.equal(model.nodes.home.secondary, "");
});

test("toGasMj converts common units and honors Erie altitude override", () => {
  assert.equal(toGasMj(null, "ft³"), null);
  assert.ok(Math.abs(toGasMj(100, "ft³") - 105.5056) < 1e-4);
  assert.ok(Math.abs(toGasMj(1, "ccf") - 105.5056) < 1e-4);
  assert.ok(Math.abs(toGasMj(1, "therm") - 105.5056) < 1e-4);
  assert.ok(Math.abs(toGasMj(2, "m³") - 76.0) < 1e-4);
  assert.ok(Math.abs(toGasMj(10, "kWh") - 36.0) < 1e-4);
  assert.ok(Math.abs(toGasMj(134, "ft³", 0.89) - 119.26) < 1e-4);
  assert.equal(formatMj(9.44), "9.4 MJ");
  assert.equal(formatMj(130.75), "131 MJ");
});

test("computeTelemetry normalizes electricity and gas in MJ under total_energy ring_mode and excludes water", () => {
  const states = {
    "sensor.solar_kwh": { state: "0.0", attributes: { unit_of_measurement: "kWh" } },
    "sensor.grid_in": { state: "3.124", attributes: { unit_of_measurement: "kWh" } },
    "sensor.grid_out": { state: "0.0", attributes: { unit_of_measurement: "kWh" } },
    "sensor.batt_out": { state: "0.069", attributes: { unit_of_measurement: "kWh" } },
    "sensor.home_kwh": { state: "3.193", attributes: { unit_of_measurement: "kWh" } },
    "sensor.gas": { state: "134", attributes: { unit_of_measurement: "ft³" } },
    "sensor.water": { state: "50", attributes: { unit_of_measurement: "gal" } },
  };
  const cfg = {
    ring_mode: "total_energy",
    gas_mj_per_unit: 0.89,
    entities: {
      solar: { energy: "sensor.solar_kwh" },
      grid: { energy_in: "sensor.grid_in", energy_out: "sensor.grid_out" },
      battery: { energy_out: "sensor.batt_out" },
      home: { energy: "sensor.home_kwh" },
      gas: { energy: "sensor.gas" },
      water: { energy: "sensor.water" },
    },
  };
  const model = computeTelemetry(states, cfg);
  assert.equal(model.ringMode, "total_energy");
  assert.ok(Math.abs(model.totalEnergyMj - 130.7548) < 1e-2);
  assert.equal(model.totalEnergyLabel, "131 MJ");
  assert.ok(Math.abs(model.shares.gas - 0.912) < 0.002);
  assert.ok(Math.abs(model.shares.grid - 0.086) < 0.002);
  assert.ok(Math.abs(model.shares.battery - 0.0019) < 0.001);
  const sum = model.shares.solar + model.shares.battery + model.shares.grid + model.shares.gas;
  assert.ok(Math.abs(sum - 1) < 1e-6);
  assert.equal("water" in model.shares, false);
});
