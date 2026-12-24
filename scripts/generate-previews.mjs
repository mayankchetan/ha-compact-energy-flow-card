#!/usr/bin/env node
/**
 * Generate crisp light and dark SVG previews for README.md from the real layout and render modules.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { computeTelemetry } from "../src/math.js";
import { computeLayout } from "../src/layout.js";
import { renderFlowSvg, renderCardStyles } from "../src/render.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS_DIR = path.join(ROOT, "docs");

const SAMPLE_CONFIG = {
  display_mode: "both",
  animate: false,
  ring_mode: "total_energy",
  color_scheme: "high_contrast",
  show_share_legend: true,
  gas_mj_per_unit: 0.89,
  rate_entity: "sensor.electricity_rate",
  entities: {
    solar: { energy: "sensor.solar_generated", power: "sensor.solar_power" },
    grid: { energy_in: "sensor.grid_imported", energy_out: "sensor.grid_exported", power: "sensor.grid_power" },
    battery: { soc: "sensor.battery_soc", power: "sensor.battery_power", energy_in: "sensor.battery_in", energy_out: "sensor.battery_out" },
    home: { energy: "sensor.home_usage", power: "sensor.home_power" },
    gas: { energy: "sensor.daily_gas" },
    water: { energy: "sensor.daily_water", rate: "sensor.water_flow_rate" },
  },
};

const SAMPLE_STATES = {
  "sensor.solar_generated": { state: "14.8", attributes: { unit_of_measurement: "kWh" } },
  "sensor.solar_power": { state: "3420", attributes: { unit_of_measurement: "W" } },
  "sensor.grid_imported": { state: "6.4", attributes: { unit_of_measurement: "kWh" } },
  "sensor.grid_exported": { state: "2.1", attributes: { unit_of_measurement: "kWh" } },
  "sensor.grid_power": { state: "-1150", attributes: { unit_of_measurement: "W" } },
  "sensor.battery_soc": { state: "78", attributes: { unit_of_measurement: "%" } },
  "sensor.battery_power": { state: "1200", attributes: { unit_of_measurement: "W" } },
  "sensor.battery_in": { state: "4.5", attributes: { unit_of_measurement: "kWh" } },
  "sensor.battery_out": { state: "1.9", attributes: { unit_of_measurement: "kWh" } },
  "sensor.home_usage": { state: "17.2", attributes: { unit_of_measurement: "kWh" } },
  "sensor.home_power": { state: "1070", attributes: { unit_of_measurement: "W" } },
  "sensor.daily_gas": { state: "142", attributes: { unit_of_measurement: "ft³" } },
  "sensor.daily_water": { state: "48", attributes: { unit_of_measurement: "gal" } },
  "sensor.water_flow_rate": { state: "12.5", attributes: { unit_of_measurement: "gal/h" } },
  "sensor.electricity_rate": { state: "0.082", attributes: { unit_of_measurement: "USD/kWh" } },
};

function renderPreviewCard({ dark }) {
  const bg = dark ? "#1c1c1e" : "#ffffff";
  const fg = dark ? "#f2f2f7" : "#1f2937";
  const sub = dark ? "#9ca3af" : "#6b7280";
  const border = dark ? "#2e2e32" : "#e5e7eb";
  const pillBg = dark ? "#2c2c30" : "#f3f4f6";
  const canvasBg = dark ? "#111214" : "#f5f7fa";

  const model = computeTelemetry(SAMPLE_STATES, SAMPLE_CONFIG);
  const compact = computeLayout({ width: 420, height: 220, active: model.active, layout: "compact" });
  const stacked = computeLayout({ width: 280, height: 290, active: model.active, layout: "stacked" });

  const compactSvg = renderFlowSvg(model, compact, { animate: false, colorScheme: SAMPLE_CONFIG.color_scheme });
  const stackedSvg = renderFlowSvg(model, stacked, { animate: false, colorScheme: SAMPLE_CONFIG.color_scheme });

  // Wrap both compact landscape and stacked views inside one clean standalone SVG frame
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="820" height="330" viewBox="0 0 820 330" role="img" aria-label="Compact Energy Flow Card ${dark ? "Dark" : "Light"} Preview">
  <style>
    :root, svg {
      --ha-card-background: ${bg};
      --card-background-color: ${bg};
      --primary-text-color: ${fg};
      --secondary-text-color: ${sub};
      --divider-color: ${border};
      --primary-color: #488fc2;
      --energy-solar-color: #FFB300;
      --energy-grid-consumption-color: #3B82F6;
      --energy-grid-return-color: #A855F7;
      --energy-battery-in-color: #EC4899;
      --energy-battery-out-color: #22C55E;
      --energy-gas-color: #F43F5E;
      --energy-water-color: #22D3EE;
    }
    ${renderCardStyles()}
    .preview-heading {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 12px;
      font-weight: 600;
      fill: ${sub};
    }
    .preview-pill-text {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 10.5px;
      font-weight: 500;
      fill: ${sub};
    }
  </style>
  <rect width="820" height="330" rx="16" fill="${canvasBg}"/>

  <!-- Left panel: Compact Landscape (3 rows / wall tablet width) -->
  <rect x="20" y="20" width="468" height="290" rx="16" fill="${bg}" stroke="${border}" stroke-width="1.2"/>
  <text class="preview-heading" x="38" y="45">Compact Landscape (rows: 3 / wall tablet)</text>
  <svg x="30" y="54" width="448" height="236" viewBox="0 0 ${compact.vbWidth} ${compact.vbHeight}" preserveAspectRatio="xMidYMid meet">
    ${compactSvg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}
  </svg>
  <text class="preview-pill-text" x="38" y="291" text-anchor="start">${model.totalEnergyLabel} · Gas ${Math.round(model.shares.gas * 100)}% · Solar ${Math.round(model.shares.solar * 100)}% · Grid ${Math.round(model.shares.grid * 100)}%</text>
  <rect x="390" y="276" width="84" height="22" rx="11" fill="${pillBg}"/>
  <text class="preview-pill-text" x="432" y="291" text-anchor="middle">${model.rateLabel}</text>

  <!-- Right panel: Stacked (square / narrow column) -->
  <rect x="508" y="20" width="292" height="290" rx="16" fill="${bg}" stroke="${border}" stroke-width="1.2"/>
  <text class="preview-heading" x="526" y="45">Auto-Stacked (narrow column)</text>
  <svg x="518" y="52" width="272" height="248" viewBox="0 0 ${stacked.vbWidth} ${stacked.vbHeight}" preserveAspectRatio="xMidYMid meet">
    ${stackedSvg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}
  </svg>
</svg>
`;
}

fs.mkdirSync(DOCS_DIR, { recursive: true });
fs.writeFileSync(path.join(DOCS_DIR, "preview-light.svg"), renderPreviewCard({ dark: false }), "utf8");
fs.writeFileSync(path.join(DOCS_DIR, "preview-dark.svg"), renderPreviewCard({ dark: true }), "utf8");
console.log("Generated docs/preview-light.svg and docs/preview-dark.svg.");
