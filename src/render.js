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

const NODE_COLORS = {
  solar: "var(--energy-solar-color, #ff9800)",
  grid: "var(--energy-grid-consumption-color, #488fc2)",
  gridReturn: "var(--energy-grid-return-color, #8353d1)",
  batteryIn: "var(--energy-battery-in-color, #f06292)",
  batteryOut: "var(--energy-battery-out-color, #4db6ac)",
  home: "var(--primary-color, #488fc2)",
  gas: "var(--energy-gas-color, #8e021b)",
  water: "var(--energy-water-color, #00bcd4)",
};

const EDGE_COLORS = {
  solar_home: NODE_COLORS.solar,
  solar_battery: NODE_COLORS.solar,
  solar_grid: NODE_COLORS.gridReturn,
  grid_home: NODE_COLORS.grid,
  grid_battery: NODE_COLORS.batteryIn,
  battery_home: NODE_COLORS.batteryOut,
  gas_home: NODE_COLORS.gas,
  water_home: NODE_COLORS.water,
};

function renderHomeRing(cx, cy, r, shares) {
  const circ = 2 * Math.PI * r;
  const sLen = Math.max(0, shares.solar) * circ;
  const bLen = Math.max(0, shares.battery) * circ;
  const gLen = Math.max(0, circ - sLen - bLen);

  const segs = [];
  let offset = 0;
  if (sLen > 0.5) {
    segs.push({ len: sLen, offset, color: NODE_COLORS.solar });
    offset += sLen;
  }
  if (bLen > 0.5) {
    segs.push({ len: bLen, offset, color: NODE_COLORS.batteryOut });
    offset += bLen;
  }
  if (gLen > 0.5) {
    segs.push({ len: gLen, offset, color: NODE_COLORS.grid });
  }

  return segs
    .map(
      (s) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="3.6" ` +
        `stroke-dasharray="${s.len.toFixed(2)} ${(circ - s.len).toFixed(2)}" ` +
        `stroke-dashoffset="${(-s.offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`
    )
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
    .cef-rate-pill {
      flex-shrink: 0;
      align-self: flex-end;
      margin-top: 0;
      font-size: 10px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
      padding: 1px 6px;
      border-radius: 999px;
      line-height: 1.25;
    }
  `;
}

/**
 * Render pure SVG markup string for the energy flow diagram.
 */
export function renderFlowSvg(model, layout, options = {}) {
  const { animate = true, clickable = false } = options;
  const { vbWidth, vbHeight, r, nodes, edges } = layout;

  const edgeSvg = Object.entries(edges)
    .map(([key, d]) => {
      const active = Boolean(model.flows[key]);
      const color = EDGE_COLORS[key] || NODE_COLORS.grid;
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
      let stroke = NODE_COLORS[key] || NODE_COLORS.grid;
      if (key === "grid" && info.exporting) stroke = NODE_COLORS.gridReturn;
      if (key === "battery") {
        stroke = info.charging ? NODE_COLORS.batteryIn : NODE_COLORS.batteryOut;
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
        ? renderHomeRing(cx, cy, r, model.shares)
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
