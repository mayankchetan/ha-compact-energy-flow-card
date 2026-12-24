# Compact Energy Flow Card

[![CI](https://github.com/mayankchetan/ha-compact-energy-flow-card/actions/workflows/ci.yml/badge.svg)](https://github.com/mayankchetan/ha-compact-energy-flow-card/actions/workflows/ci.yml)
[![HACS Validation](https://github.com/mayankchetan/ha-compact-energy-flow-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/mayankchetan/ha-compact-energy-flow-card/actions/workflows/hacs.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/mayankchetan/ha-compact-energy-flow-card)](https://github.com/mayankchetan/ha-compact-energy-flow-card/releases)

A lightweight, dynamically resizing Energy, Solar, Grid, Battery, Gas, and Water flow card for Home Assistant Lovelace Sections and wall-mounted tablets.

Built to match Home Assistant's native Energy theme colors (`--energy-solar-color`, `--energy-grid-consumption-color`, `--energy-grid-return-color`, `--energy-battery-*`, `--energy-gas-color`, `--energy-water-color`) without clipping circles on compact tablet slots (`rows: 3` or `rows: 4`).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.svg">
    <img alt="Compact Energy Flow Card Light and Dark Previews" src="docs/preview-light.svg" width="820">
  </picture>
</p>

<details>
<summary>View both Light &amp; Dark theme previews side by side</summary>

| Light Theme | Dark Theme |
|---|---|
| ![Light Preview](docs/preview-light.svg) | ![Dark Preview](docs/preview-dark.svg) |

</details>

---

## Why This Card Exists

Home Assistant's built-in `energy-distribution` card uses a fixed 3-tier vertical layout (~310 px tall) that clips or overflows on single-screen `1280×800` wall tablets and compact `rows: 3` Sections cards.

**Compact Energy Flow Card** solves this cleanly:
- **Dynamic Aspect Adaptation:** Uses `ResizeObserver` and SVG `viewBox` scaling (`preserveAspectRatio="xMidYMid meet"`). Wide containers automatically switch to a crisp `3×2` landscape diagram (and collapse unused columns); narrow/tall containers switch to a clean 3-tier stacked layout.
- **Both Totals & Live Power:** Displays today's accumulated `kWh` / `ft³` / `gal` as the primary value with live `W` / `kW` / `gph` flow rates underneath — or switch to `energy`-only or `power`-only mode.
- **Native Home Assistant Theme Parity:** Inherits all colors directly from your active HA light/dark theme variables.
- **Wall-Tablet Safe:** Zero runtime dependencies, zero CSS `backdrop-filter` blur leaks, dirty-checked `hass` updates, and `clickable_entities: false` by default for safe kiosk operation.

---

## Installation

### Option 1: HACS (Recommended)

1. Open **HACS → Frontend** in Home Assistant.
2. Open the top-right **⋮** menu and select **Custom repositories**.
3. Enter Repository URL: `https://github.com/mayankchetan/ha-compact-energy-flow-card`
4. Select Category: **Dashboard** (or **Lovelace** on older HACS versions) and click **Add**.
5. Find **Compact Energy Flow Card**, click **Download**, and reload your browser.

### Option 2: Manual Installation

1. Download [`compact-energy-flow-card.js`](dist/compact-energy-flow-card.js) from the latest Release (or `dist/`).
2. Copy it to `/config/www/compact-energy-flow-card/compact-energy-flow-card.js`.
3. In Home Assistant, go to **Settings → Dashboards → ⋮ → Resources → Add Resource**:
   - URL: `/local/compact-energy-flow-card/compact-energy-flow-card.js`
   - Type: **JavaScript Module**

---

## Quick Start

### Minimal Electric Card (Solar + Grid + Home)

```yaml
type: custom:compact-energy-flow-card
display_mode: both
entities:
  solar:
    energy: sensor.solar_generated_today
    power: sensor.solar_power
  grid:
    energy_in: sensor.grid_imported_today
    energy_out: sensor.grid_exported_today
    power: sensor.grid_power
  home:
    energy: sensor.home_usage_today
    power: sensor.home_power
```

### Full House Card (Solar + Grid + Battery + Gas + Water + Rate)

```yaml
type: custom:compact-energy-flow-card
display_mode: both
layout: auto
clickable_entities: false
rate_entity: sensor.electricity_rate
grid_options:
  rows: 3
entities:
  solar:
    energy: sensor.solar_generated_today
    power: sensor.solar_power
  grid:
    energy_in: sensor.grid_imported_today
    energy_out: sensor.grid_exported_today
    power: sensor.grid_power
  battery:
    soc: sensor.battery_soc
    power: sensor.battery_power
    energy_in: sensor.battery_charged_today
    energy_out: sensor.battery_discharged_today
  home:
    energy: sensor.home_usage_today
    power: sensor.home_power
  gas:
    energy: sensor.daily_gas
  water:
    energy: sensor.daily_water
    rate: sensor.water_flow_rate
```

---

## Configuration Reference

### Top-Level Options

| Key | Type | Default | Description |
|---|---|---|---|
| `type` | `string` | Required | Must be `custom:compact-energy-flow-card`. |
| `entities` | `object` | Required | Node configuration map (`solar`, `grid`, `battery`, `home`, `gas`, `water`). |
| `display_mode` | `"both" \| "energy" \| "power"` | `"both"` | `"both"` shows today's totals + live power/flow; `"energy"` shows daily totals only; `"power"` shows live Watts/kW only. |
| `layout` | `"auto" \| "compact" \| "stacked"` | `"auto"` | `"auto"` picks landscape (`width / height >= 1.35`) or stacked dynamically. |
| `animate` | `boolean` | `true` | Animate dashed flow pulses on active lines (honors `prefers-reduced-motion`). |
| `clickable_entities` | `boolean` | `false` | When `true`, tapping a node opens HA `more-info`. Keep `false` on read-only kiosks. |
| `rate_entity` | `string` | `null` | Optional tariff/rate sensor displayed as a compact corner pill. |
| `ring_mode` | `"electric" \| "total_energy"` | `"electric"` | `"total_energy"` normalizes daily electricity (`kWh × 3.6 MJ`) and gas (`MJ`) on the Home ring. Water stays outside the energy ring. |
| `color_scheme` | `"ha" \| "high_contrast"` | `"ha"` | `"high_contrast"` separates Solar (`#FFB300`), Battery (`#22C55E`), Grid (`#3B82F6`), Gas (`#F43F5E`), Grid export (`#A855F7`), and Water (`#22D3EE`). |
| `show_share_legend` | `boolean` | `false` | Show a compact single-line breakdown (`131 MJ · Gas 91% Grid 9%`) in the flex footer. |
| `gas_mj_per_unit` | `number` | `null` | Optional heating-value override (`MJ` per gas unit, e.g. `0.89` for high-altitude `ft³`). Defaults by unit (`ft³` `1.055056`, `ccf`/`therm` `105.5056`, `m³` `38.0`). |
| `min_flow_watts` | `number` | `15` | Minimum Watts (`W`) required to animate an electrical flow line. |
| `title` | `string` | `null` | Optional compact card header title. |

### `entities` Node Schemas

| Node | Supported Keys | Notes |
|---|---|---|
| `solar` | `energy`, `power`, `entity` | `power` accepts `W`, `kW`, `MW`; `energy` accepts `Wh`, `kWh`, `MWh`. |
| `grid` | `power`, `energy_in`, `energy_out`, `consumption`, `production`, `invert_state` | Signed `power` (`> 0` import, `< 0` export) or split `{consumption, production}`. |
| `battery` | `soc`, `power`, `energy_in`, `energy_out`, `charge`, `discharge`, `invert_state` | Signed `power` (`> 0` charge, `< 0` discharge) or set `invert_state: true` for inverted integrations. |
| `home` | `energy`, `power`, `entity` | If `power` is omitted, inferred from `solar + grid + battery`. Renders proportional source-share donut ring. |
| `gas` | `energy`, `power`, `unit` | Displays volume (`ft³`, `CCF`, `m³`). Uses sensor `unit_of_measurement` if `unit` is omitted. |
| `water` | `energy`, `rate`, `unit` | Displays daily volume (`gal`, `L`, `m³`) and optional live flow rate (`rate`). |

---

## Adaptive Layout Modes

`CompactEnergyFlowCard.getGridOptions()` defaults to `{ rows: 3, min_rows: 2, columns: 12, min_columns: 6 }` for Home Assistant Sections dashboards:

- **Compact Landscape (`width / height >= 1.35`):** Renders a `3×2` flow grid (`Solar` / `Grid` → `Home` / `Battery` ← `Gas` / `Water`). If neither `gas` nor `water` is configured, the right column collapses cleanly to maximize circle scale.
- **Auto-Stacked (`width / height < 1.35`):** Renders HA's familiar 3-tier vertical energy topology (`Solar`/`Gas`/`Water` top tier → `Grid`/`Home` middle tier → `Battery` bottom tier).

---

## Theme & CSS Variables

All colors inherit directly from your active Home Assistant theme with HA defaults as fallbacks:

| Variable | Default Fallback | Used For |
|---|---|---|
| `--energy-solar-color` | `#ff9800` | Solar ring, icon, and solar flows |
| `--energy-grid-consumption-color` | `#488fc2` | Grid import ring and flows |
| `--energy-grid-return-color` | `#8353d1` | Grid export ring and flows |
| `--energy-battery-in-color` | `#f06292` | Battery charging ring and flows |
| `--energy-battery-out-color` | `#4db6ac` | Battery discharging ring and flows |
| `--energy-gas-color` | `#8e021b` | Gas node and flow |
| `--energy-water-color` | `#00bcd4` | Water node and flow |
| `--ha-card-background` | `#ffffff` | Card surface & node fill |
| `--primary-text-color` | `#212121` | Primary measurements |
| `--secondary-text-color` | `#727272` | Node labels, live secondary metrics, rate pill |

---

## Tablet & Kiosk Optimization

Designed specifically around budget wall-mounted WebViews (such as Fire HD 10 / Fully Kiosk):
- Pure inline SVG + CSS animations only (no `<canvas>`, no heavy `backdrop-filter: blur()`, no `card-mod` required).
- Watched-entity state signature caching ensures unrelated HA state changes skip DOM updates entirely.
- Zero external font or icon network calls (`HassTabletInternet` LAN-only firewalls stay happy).

---

## Troubleshooting

- **`Custom element doesn't exist: compact-energy-flow-card`:** Verify `/local/compact-energy-flow-card/compact-energy-flow-card.js` is registered under **Dashboards → Resources** as a **JavaScript Module**, then hard-refresh (`Ctrl+F5` / Fully Kiosk `Load Start URL`).
- **Battery direction appears reversed:** Set `invert_state: true` inside `entities.battery`.
- **Node shows `--`:** That entity is `unavailable`, `unknown`, or missing from `hass.states`.

---

## Development

Requires **Node.js >= 20** (zero external npm packages needed):

```bash
npm test            # Run all unit & invariant tests
npm run build       # Rebuild dist/compact-energy-flow-card.js
npm run build:check # Verify dist bundle matches src/
npm run previews    # Regenerate docs/preview-light.svg & docs/preview-dark.svg
```

Open [`demo/index.html`](demo/index.html) over any local static server (`npx serve .` or `python -m http.server`) to test interactive resizing and theme switching locally.

---

## License

[MIT](LICENSE) © 2026 Mayank Chetan
