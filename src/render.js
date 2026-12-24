/**
 * Pure SVG + CSS renderer using Home Assistant energy color CSS custom properties.
 */
import { ICONS } from "./icons.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const PALETTES = {
  ha: {
    solar: "var(--energy-solar-color, #ff9800)",
    grid: "var(--energy-grid-consumption-color, #488fc2)",
    gridReturn: "var(--energy-grid-return-color, #8353d1)",
    batteryIn: "var(--energy-battery-in-color, #f06292)",
    batteryOut: "var(--energy-battery-out-color, #4db6ac)",
    home: "var(--primary-color, #488fc2)",
    gas: "var(--energy-gas-color, #8e021b)",
    water: "var(--energy-water-color, #00bcd4)",
  },
  high_contrast: {
    solar: "#FFB300",
    grid: "#3B82F6",
    gridReturn: "#A855F7",
    batteryIn: "#EC4899",
    batteryOut: "#22C55E",
    home: "var(--primary-text-color, #E2E8F0)",
    gas: "#F43F5E",
    water: "#22D3EE",
  },
};

function getPalette(colorScheme = "ha") {
  return PALETTES[colorScheme] || PALETTES.ha;
}

function getEdgeColors(palette) {
  return {
    solar_home: palette.solar,
    solar_battery: palette.solar,
    solar_grid: palette.gridReturn,
    grid_home: palette.grid,
    grid_battery: palette.batteryIn,
    battery_home: palette.batteryOut,
    gas_home: palette.gas,
    water_home: palette.water,
  };
}

function renderHomeRing(cx, cy, r, shares, palette = PALETTES.ha) {
  const circ = 2 * Math.PI * r;
  const strokeWidth = 5.2;
  const raw = [
    { key: "solar", share: Math.max(0, shares.solar || 0), color: palette.solar },
    { key: "battery", share: Math.max(0, shares.battery || 0), color: palette.batteryOut },
    { key: "grid", share: Math.max(0, shares.grid || 0), color: palette.grid },
    { key: "gas", share: Math.max(0, shares.gas || 0), color: palette.gas },
  ].filter((s) => s.share > 0.002);

  if (raw.length === 0) {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${palette.grid}" stroke-width="${strokeWidth}"/>`;
  }
  if (raw.length === 1) {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${raw[0].color}" stroke-width="${strokeWidth}"/>`;
  }

  const gap = 3.2;
  const minSeg = 4.5;
  const avail = Math.max(1, circ - gap * raw.length);
  const totalShare = raw.reduce((sum, s) => sum + s.share, 0) || 1;
  let lens = raw.map((s) => (s.share / totalShare) * avail);

  let deficit = 0;
  let surplusTotal = 0;
  for (let i = 0; i < lens.length; i++) {
    if (lens[i] < minSeg) {
      deficit += minSeg - lens[i];
      lens[i] = minSeg;
    } else {
      surplusTotal += lens[i] - minSeg;
    }
  }
  if (deficit > 0 && surplusTotal > 0) {
    const scale = Math.min(1, deficit / surplusTotal);
    lens = lens.map((l) => (l > minSeg ? l - (l - minSeg) * scale : l));
  }

  let offset = 0;
  return raw
    .map((s, i) => {
      const len = lens[i];
      const markup =
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${strokeWidth}" ` +
        `stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" ` +
        `stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      offset += len + gap;
      return markup;
    })
    .join("");
}

export function renderCardStyles() {
  return `
    :host {
      display: block;
      height: 100%;
    }
    ha-card {
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 4px 6px;
      box-sizing: border-box;
      overflow: hidden;
      position: relative;
      background: var(--ha-card-background, var(--card-background-color, #ffffff));
      color: var(--primary-text-color, #212121);
    }
    .cef-wrap {
      width: 100%;
      height: 100%;
      min-height: 0;
      display: flex;
      flex-direction: column;
      align-items: stretch;
      justify-content: center;
      position: relative;
    }
    .cef-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--primary-text-color, #212121);
      padding: 0 4px 4px;
      line-height: 1.2;
      flex-shrink: 0;
    }
    svg.cef-svg {
      width: 100%;
      height: 100%;
      flex: 1 1 auto;
      min-height: 0;
      display: block;
      user-select: none;
    }
    .cef-node-label {
      font-size: 12px;
      font-weight: 600;
      fill: var(--secondary-text-color, #727272);
      font-family: var(--ha-font-family-body, Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
    }
    .cef-val-primary {
      font-size: 12px;
      font-weight: 700;
      fill: var(--primary-text-color, #212121);
      font-family: var(--ha-font-family-body, Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
    }
    .cef-val-secondary {
      font-size: 10px;
      font-weight: 600;
      fill: var(--secondary-text-color, #727272);
      font-family: var(--ha-font-family-body, Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
    }
    .cef-node-hit {
      cursor: pointer;
    }
    .cef-node-hit:hover .cef-circle-bg {
      stroke-width: 3.2px;
    }
    .cef-flow-idle {
      fill: none;
      stroke: var(--divider-color, rgba(127, 127, 127, 0.25));
      stroke-width: 1.6;
      opacity: 0.45;
    }
    .cef-flow-active {
      fill: none;
      stroke-width: 2.6;
      stroke-linecap: round;
    }
    .cef-flow-pulse {
      fill: none;
      stroke-width: 3.4;
      stroke-linecap: round;
      stroke-dasharray: 5 16;
      animation: cef-dash 2.2s linear infinite;
    }
    @keyframes cef-dash {
      from { stroke-dashoffset: 42; }
      to { stroke-dashoffset: 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .cef-flow-pulse { animation: none; }
    }
    .cef-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-shrink: 0;
      padding: 2px 2px 0;
    }
    .cef-legend {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: nowrap;
      overflow: hidden;
      font-size: 10px;
      font-weight: 600;
      color: var(--secondary-text-color, #9ca3af);
      line-height: 1.25;
      min-width: 0;
    }
    .cef-legend-total {
      color: var(--primary-text-color, #212121);
      font-weight: 700;
      white-space: nowrap;
    }
    .cef-legend-item {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      white-space: nowrap;
    }
    .cef-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex-shrink: 0;
      display: inline-block;
    }
    .cef-rate-pill {
      flex-shrink: 0;
      margin-left: auto;
      font-size: 10px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
      padding: 1px 6px;
      border-radius: 999px;
      line-height: 1.25;
      white-space: nowrap;
    }
  `;
}

/**
 * Render compact single-line HTML share legend for the footer.
 */
export function renderShareLegend(model, options = {}) {
  const { colorScheme = "ha" } = options;
  const palette = getPalette(colorScheme);
  const shares = model.shares || {};
  const entries = [
    { key: "gas", label: "Gas", share: Math.max(0, shares.gas || 0), color: palette.gas },
    { key: "solar", label: "Solar", share: Math.max(0, shares.solar || 0), color: palette.solar },
    { key: "battery", label: "Batt", share: Math.max(0, shares.battery || 0), color: palette.batteryOut },
    { key: "grid", label: "Grid", share: Math.max(0, shares.grid || 0), color: palette.grid },
  ]
    .filter((item) => item.share >= 0.005)
    .sort((a, b) => b.share - a.share);

  if (entries.length === 0) return "";

  const totalPrefix =
    model.ringMode === "total_energy" && model.totalEnergyLabel
      ? `<span class="cef-legend-total">${esc(model.totalEnergyLabel)} ·</span>`
      : "";

  const items = entries
    .map(
      (item) =>
        `<span class="cef-legend-item">` +
        `<span class="cef-dot" style="background:${item.color}"></span>` +
        `${esc(item.label)} ${Math.round(item.share * 100)}%` +
        `</span>`
    )
    .join("");

  return `<div class="cef-legend">${totalPrefix}${items}</div>`;
}

/**
 * Render pure SVG markup string for the energy flow diagram.
 */
export function renderFlowSvg(model, layout, options = {}) {
  const { animate = true, clickable = false, colorScheme = "ha" } = options;
  const palette = getPalette(colorScheme);
  const edgeColors = getEdgeColors(palette);
  const { vbWidth, vbHeight, r, nodes, edges } = layout;

  const edgeSvg = Object.entries(edges)
    .map(([key, d]) => {
      const active = Boolean(model.flows[key]);
      const color = edgeColors[key] || palette.grid;
      if (!active) {
        return `<path class="cef-flow-idle" d="${d}"/>`;
      }
      const pulse = animate
        ? `<path class="cef-flow-pulse" d="${d}" stroke="${color}"/>`
        : "";
      return `<path class="cef-flow-active" d="${d}" stroke="${color}" opacity="0.55"/>${pulse}`;
    })
    .join("");

  const nodeSvg = Object.entries(nodes)
    .map(([key, pos]) => {
      const info = model.nodes[key] || { title: key, primary: "--", secondary: "" };
      const { cx, cy, labelPos } = pos;
      let stroke = palette[key] || palette.grid;
      if (key === "grid" && info.exporting) stroke = palette.gridReturn;
      if (key === "battery") {
        stroke = info.charging ? palette.batteryIn : palette.batteryOut;
      }

      const labelY = labelPos === "top" ? cy - r - 6 : cy + r + 13;
      const iconPath = ICONS[key] || "";
      const hasSecondary = Boolean(info.secondary);
      const large = r >= 38;
      const iconScale = large ? 0.85 : 0.75;
      const iconHalf = large ? 10.2 : 9;
      const iconY = large
        ? (hasSecondary ? cy - 28 : cy - 23)
        : (hasSecondary ? cy - 22 : cy - 20);
      const primY = large
        ? (hasSecondary ? cy + 8 : cy + 12)
        : (hasSecondary ? cy + 7 : cy + 11);
      const secY = large ? cy + 23 : cy + 20;

      const ringMarkup = key === "home"
        ? renderHomeRing(cx, cy, r, model.shares, palette)
        : `<circle class="cef-circle-bg" cx="${cx}" cy="${cy}" r="${r}" fill="var(--ha-card-background, var(--card-background-color, #ffffff))" stroke="${stroke}" stroke-width="2.8"/>`;

      const homeBg = key === "home"
        ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--ha-card-background, var(--card-background-color, #ffffff))"/>`
        : "";

      const hitAttr = clickable && info.entity
        ? `class="cef-node-hit" data-entity="${esc(info.entity)}" role="button" tabindex="0"`
        : `data-node="${esc(key)}"`;

      return `
        <g ${hitAttr}>
          ${homeBg}
          ${ringMarkup}
          <text class="cef-node-label" x="${cx}" y="${labelY}" text-anchor="middle">${esc(info.title)}</text>
          <g transform="translate(${cx - iconHalf}, ${iconY}) scale(${iconScale})">
            <path d="${iconPath}" fill="${stroke}"/>
          </g>
          <text class="cef-val-primary" x="${cx}" y="${primY}" text-anchor="middle">${esc(info.primary)}</text>
          ${hasSecondary ? `<text class="cef-val-secondary" x="${cx}" y="${secY}" text-anchor="middle">${esc(info.secondary)}</text>` : ""}
        </g>
      `;
    })
    .join("");

  return `<svg class="cef-svg" viewBox="0 0 ${vbWidth} ${vbHeight}" preserveAspectRatio="xMidYMid meet" aria-label="Compact Energy Flow">${edgeSvg}${nodeSvg}</svg>`;
}
