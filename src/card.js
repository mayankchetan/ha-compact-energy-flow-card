/**
 * Compact Energy Flow Card Web Component for Home Assistant Lovelace.
 */
import { computeTelemetry } from "./math.js";
import { computeLayout } from "./layout.js";
import { renderCardStyles, renderFlowSvg, renderShareLegend } from "./render.js";

function collectWatchedEntities(config) {
  const out = new Set();
  const walk = (val) => {
    if (typeof val === "string" && val.includes(".")) out.add(val);
    else if (Array.isArray(val)) val.forEach(walk);
    else if (val && typeof val === "object") Object.values(val).forEach(walk);
  };
  walk(config.entities || {});
  if (config.rate_entity) out.add(config.rate_entity);
  return Array.from(out);
}

export class CompactEnergyFlowCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._watched = [];
    this._lastSig = "";
    this._size = { width: 395, height: 184 };
    this._ro = null;
  }

  static getStubConfig() {
    return {
      type: "custom:compact-energy-flow-card",
      display_mode: "both",
      entities: {
        solar: { energy: "sensor.solar_generated", power: "sensor.solar_power" },
        grid: { energy_in: "sensor.grid_imported", energy_out: "sensor.grid_exported", power: "sensor.grid_power" },
        battery: { soc: "sensor.battery_soc", power: "sensor.battery_power" },
        home: { energy: "sensor.home_usage", power: "sensor.home_power" },
        gas: { energy: "sensor.daily_gas" },
        water: { energy: "sensor.daily_water", rate: "sensor.water_flow_rate" },
      },
    };
  }

  setConfig(config) {
    if (!config || !config.entities || typeof config.entities !== "object") {
      throw new Error("compact-energy-flow-card: 'entities' configuration object is required");
    }
    const { solar, grid, home } = config.entities;
    if (!solar && !grid && !home) {
      throw new Error("compact-energy-flow-card: configure at least one of entities.solar, entities.grid, or entities.home");
    }
    this._config = {
      display_mode: "both",
      layout: "auto",
      animate: true,
      clickable_entities: false,
      min_flow_watts: 15,
      ring_mode: "electric",
      color_scheme: "ha",
      show_share_legend: false,
      gas_mj_per_unit: null,
      ...config,
    };
    this._watched = collectWatchedEntities(this._config);
    this._lastSig = "";
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config || !hass || !hass.states) return;
    const sig = this._watched
      .map((id) => {
        const s = hass.states[id];
        return s ? `${id}:${s.state}:${s.attributes?.unit_of_measurement ?? ""}` : `${id}:missing`;
      })
      .join("|");
    if (sig === this._lastSig) return;
    this._lastSig = sig;
    this._render();
  }

  connectedCallback() {
    if (typeof ResizeObserver !== "undefined" && !this._ro) {
      this._ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 20 && height > 20) {
            const dw = Math.abs(width - this._size.width);
            const dh = Math.abs(height - this._size.height);
            if (dw >= 4 || dh >= 4) {
              this._size = { width, height };
              this._render();
            }
          }
        }
      });
      this._ro.observe(this);
    }
    this._render();
  }

  disconnectedCallback() {
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
  }

  getCardSize() {
    return 3;
  }

  getGridOptions() {
    return {
      rows: 3,
      min_rows: 2,
      columns: 12,
      min_columns: 6,
    };
  }

  _fireMoreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        bubbles: true,
        composed: true,
        detail: { entityId },
      })
    );
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const states = this._hass?.states || {};
    const model = computeTelemetry(states, this._config);
    const layout = computeLayout({
      width: this._size.width,
      height: this._size.height,
      active: model.active,
      layout: this._config.layout,
    });
    const svg = renderFlowSvg(model, layout, {
      animate: this._config.animate !== false,
      clickable: Boolean(this._config.clickable_entities),
      colorScheme: this._config.color_scheme || "ha",
    });
    const titleHtml = this._config.title
      ? `<div class="cef-title">${String(this._config.title).replace(/</g, "&lt;")}</div>`
      : "";
    const legendHtml = this._config.show_share_legend
      ? renderShareLegend(model, { colorScheme: this._config.color_scheme || "ha" })
      : "";
    const rateHtml = model.rateLabel
      ? `<div class="cef-rate-pill">${model.rateLabel}</div>`
      : "";
    const footerHtml = legendHtml || rateHtml
      ? `<div class="cef-footer">${legendHtml}${rateHtml}</div>`
      : "";

    this.shadowRoot.innerHTML = `<style>${renderCardStyles()}</style><ha-card>${titleHtml}<div class="cef-wrap">${svg}${footerHtml}</div></ha-card>`;

    if (this._config.clickable_entities) {
      this.shadowRoot.querySelectorAll(".cef-node-hit[data-entity]").forEach((el) => {
        el.addEventListener("click", () => this._fireMoreInfo(el.getAttribute("data-entity")));
        el.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            this._fireMoreInfo(el.getAttribute("data-entity"));
          }
        });
      });
    }
  }
}

export function registerCard() {
  if (typeof customElements !== "undefined" && !customElements.get("compact-energy-flow-card")) {
    customElements.define("compact-energy-flow-card", CompactEnergyFlowCard);
  }
  if (typeof window !== "undefined") {
    window.customCards = window.customCards || [];
    if (!window.customCards.some((c) => c.type === "compact-energy-flow-card")) {
      window.customCards.push({
        type: "compact-energy-flow-card",
        name: "Compact Energy Flow Card",
        description: "Dynamic responsive Solar, Grid, Battery, Home, Gas & Water flow card matching Home Assistant styling.",
        preview: true,
      });
    }
  }
}

registerCard();
