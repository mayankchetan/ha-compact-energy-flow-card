/**
 * Compact Energy Flow Card v0.2.0
 * https://github.com/mayankchetan/ha-compact-energy-flow-card
 * License: MIT
 */

// ---- src/icons.js ----
/**
 * Crisp inline 24x24 MDI-compatible SVG path definitions.
 * Zero external icon-font dependencies inside Shadow DOM or standalone previews.
 */
const ICONS = {
  solar: "M12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,2L14.39,5.42C13.65,5.15 12.84,5 12,5C11.16,5 10.35,5.15 9.61,5.42L12,2M3.34,7L7.5,6.65C6.9,7.16 6.36,7.78 5.94,8.5C5.5,9.24 5.25,10 5.11,10.79L3.34,7M3.36,17L5.12,13.23C5.26,14 5.53,14.78 5.95,15.5C6.37,16.24 6.91,16.86 7.5,17.37L3.36,17M20.65,7L18.88,10.79C18.74,10 18.47,9.23 18.05,8.5C17.63,7.78 17.1,7.15 16.5,6.64L20.65,7M20.64,17L16.5,17.36C17.09,16.85 17.62,16.22 18.04,15.5C18.46,14.77 18.73,14 18.87,13.21L20.64,17M12,22L9.59,18.56C10.33,18.83 11.14,19 12,19C12.82,19 13.63,18.83 14.37,18.56L12,22Z",
  grid: "M8.28,5.45L6.5,4.55L7.76,2H16.23L17.5,4.55L15.72,5.44L15,4H9L8.28,5.45M18.62,8H14.09L13.3,5H10.7L9.91,8H5.38L4.1,10.55L5.89,11.44L6.62,10H17.38L18.1,11.45L19.89,10.56L18.62,8M17.77,22H15.7L15.46,21.1L12,15.9L8.53,21.1L8.3,22H6.23L9.12,11H11.19L10.83,12.35L12,14.1L13.16,12.35L12.81,11H14.88L17.77,22M11.4,15L10.5,13.65L9.32,18.13L11.4,15M14.68,18.12L13.5,13.64L12.6,15L14.68,18.12Z",
  home: "M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z",
  battery: "M16,20H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
  gas: "M17.66,11.2C17.43,10.9 17.15,10.64 16.89,10.38C16.22,9.78 15.46,9.35 14.82,8.72C13.33,7.26 13,4.85 13.95,3C13,3.23 12.17,3.75 11.46,4.32C8.87,6.4 7.85,10.07 9.07,13.22C9.11,13.32 9.15,13.42 9.15,13.55C9.15,13.77 9,13.97 8.8,14.05C8.57,14.15 8.33,14.09 8.14,13.93C8.08,13.88 8.04,13.83 8,13.76C6.87,12.33 6.69,10.28 7.45,8.64C5.78,10 4.87,12.3 5,14.47C5.06,14.97 5.12,15.47 5.29,15.97C5.43,16.57 5.7,17.17 6,17.7C7.08,19.43 8.95,20.67 10.96,20.92C13.1,21.19 15.39,20.8 17.03,19.32C18.86,17.66 19.5,15 18.56,12.72L18.43,12.46C18.22,12 17.66,11.2 17.66,11.2Z",
  water: "M12,20A6,6 0 0,1 6,14C6,10 12,3.25 12,3.25C12,3.25 18,10 18,14A6,6 0 0,1 12,20Z",
};

// ---- src/math.js ----
/**
 * Pure telemetry parsing, unit normalization, formatting, and energy balance calculations.
 */

function parseNumeric(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim();
  if (!s) return null;
  const low = s.toLowerCase();
  if (low === "unavailable" || low === "unknown" || low === "none" || low === "nan") return null;
  const num = Number(s);
  return Number.isFinite(num) ? num : null;
}

function readEntity(states, entityId) {
  if (!entityId || !states || typeof states !== "object") return { value: null, unit: "" };
  const st = states[entityId];
  if (!st) return { value: null, unit: "" };
  const value = parseNumeric(st.state);
  const unit = st.attributes && typeof st.attributes.unit_of_measurement === "string"
    ? st.attributes.unit_of_measurement.trim()
    : "";
  return { value, unit };
}

function toWatts(value, unit = "W") {
  if (value === null) return null;
  const u = (unit || "W").toLowerCase();
  if (u === "kw") return value * 1000;
  if (u === "mw") return value * 1_000_000;
  return value;
}

function toKwh(value, unit = "kWh") {
  if (value === null) return null;
  const u = (unit || "kWh").toLowerCase();
  if (u === "wh") return value / 1000;
  if (u === "mwh") return value * 1000;
  return value;
}

function formatPower(watts) {
  if (watts === null || !Number.isFinite(watts)) return "--";
  const abs = Math.abs(watts);
  if (abs < 10) return `${Math.round(abs)} W`;
  if (abs < 1000) return `${Math.round(abs)} W`;
  if (abs < 10000) return `${(abs / 1000).toFixed(2).replace(/\.?0+$/, "")} kW`;
  return `${(abs / 1000).toFixed(1)} kW`;
}

function formatEnergy(kwh) {
  if (kwh === null || !Number.isFinite(kwh)) return "--";
  const abs = Math.abs(kwh);
  if (abs === 0) return "0 kWh";
  if (abs < 10) return `${abs.toFixed(2)} kWh`;
  if (abs < 100) return `${abs.toFixed(1)} kWh`;
  return `${Math.round(abs)} kWh`;
}

function toGasMj(value, unit = "ft³", mjPerUnitOverride = null) {
  if (value === null || !Number.isFinite(value)) return null;
  const nonNeg = Math.max(0, value);
  if (
    mjPerUnitOverride !== null &&
    mjPerUnitOverride !== undefined &&
    Number.isFinite(Number(mjPerUnitOverride)) &&
    Number(mjPerUnitOverride) > 0
  ) {
    return nonNeg * Number(mjPerUnitOverride);
  }
  const u = String(unit || "ft³").trim().toLowerCase();
  if (u === "mj") return nonNeg;
  if (u === "gj") return nonNeg * 1000.0;
  if (u === "kwh") return nonNeg * 3.6;
  if (u === "wh") return nonNeg * 0.0036;
  if (u === "mwh") return nonNeg * 3600.0;
  if (u === "therm" || u === "therms" || u === "thm" || u === "ccf") return nonNeg * 105.5056;
  if (u === "m³" || u === "m3") return nonNeg * 38.0;
  return nonNeg * 1.055056;
}

function formatMj(mj) {
  if (mj === null || !Number.isFinite(mj)) return "--";
  const abs = Math.abs(mj);
  if (abs < 10) return `${abs.toFixed(1)} MJ`;
  return `${Math.round(abs)} MJ`;
}

function formatVolume(val, unit = "") {
  if (val === null || !Number.isFinite(val)) return "--";
  const u = unit || "";
  const formatted = val >= 100 ? String(Math.round(val)) : val.toFixed(1).replace(/\.0$/, "");
  return u ? `${formatted} ${u}` : formatted;
}

function formatRate(val, unit = "") {
  if (val === null || !Number.isFinite(val)) return null;
  const u = (unit || "").toLowerCase();
  if (u.includes("usd") || u.includes("$") || u.endsWith("/kwh")) {
    return `$${val.toFixed(3)}/kWh`;
  }
  return unit ? `${val.toFixed(3)} ${unit}` : String(val);
}

function readSplitOrSignedPower(states, spec) {
  if (!spec) return { inW: null, outW: null, netW: null };
  if (typeof spec === "string") {
    const r = readEntity(states, spec);
    const w = toWatts(r.value, r.unit || "W");
    if (w === null) return { inW: null, outW: null, netW: null };
    return { inW: Math.max(0, w), outW: Math.max(0, -w), netW: w };
  }
  const invert = Boolean(spec.invert_state);
  if (spec.consumption || spec.production || spec.power_in || spec.power_out || spec.charge || spec.discharge) {
    const inId = spec.consumption || spec.power_in || spec.charge;
    const outId = spec.production || spec.power_out || spec.discharge;
    const rIn = readEntity(states, inId);
    const rOut = readEntity(states, outId);
    const inW = toWatts(rIn.value, rIn.unit || "W");
    const outW = toWatts(rOut.value, rOut.unit || "W");
    if (inW === null && outW === null) return { inW: null, outW: null, netW: null };
    const c = Math.max(0, inW || 0);
    const p = Math.max(0, outW || 0);
    return { inW: c, outW: p, netW: c - p };
  }
  const powerId = spec.power || spec.entity;
  if (!powerId) return { inW: null, outW: null, netW: null };
  if (typeof powerId === "object") return readSplitOrSignedPower(states, powerId);
  const r = readEntity(states, powerId);
  let w = toWatts(r.value, r.unit || "W");
  if (w === null) return { inW: null, outW: null, netW: null };
  if (invert) w = -w;
  return { inW: Math.max(0, w), outW: Math.max(0, -w), netW: w };
}

function readSplitEnergy(states, spec) {
  if (!spec || typeof spec !== "object") return { inKwh: null, outKwh: null };
  const inId = spec.energy_in || (spec.energy && (spec.energy.consumption || spec.energy.in || spec.energy.charge));
  const outId = spec.energy_out || (spec.energy && (spec.energy.production || spec.energy.out || spec.energy.discharge));
  const rIn = readEntity(states, inId);
  const rOut = readEntity(states, outId);
  return {
    inKwh: toKwh(rIn.value, rIn.unit || "kWh"),
    outKwh: toKwh(rOut.value, rOut.unit || "kWh"),
  };
}

/**
 * Compute normalized telemetry model and active flow magnitudes from HA states and card config.
 */
function computeTelemetry(states, config = {}) {
  const entities = config.entities || {};
  const displayMode = config.display_mode || "both";
  const thresholdW = Number.isFinite(Number(config.min_flow_watts)) ? Number(config.min_flow_watts) : 15;

  const active = {
    solar: Boolean(entities.solar),
    grid: Boolean(entities.grid),
    battery: Boolean(entities.battery),
    home: Boolean(entities.home || entities.solar || entities.grid),
    gas: Boolean(entities.gas),
    water: Boolean(entities.water),
  };

  // Solar
  const solarSpec = entities.solar || {};
  const solarPowerRes = readEntity(states, solarSpec.power || solarSpec.entity);
  const solarW = Math.max(0, toWatts(solarPowerRes.value, solarPowerRes.unit || "W") ?? 0);
  const solarWKnown = solarPowerRes.value !== null;
  const solarEnergyRes = readEntity(states, solarSpec.energy);
  const solarKwh = toKwh(solarEnergyRes.value, solarEnergyRes.unit || "kWh");

  // Grid (positive netW = importing from grid, negative = exporting to grid)
  const gridSpec = entities.grid || {};
  const gridP = readSplitOrSignedPower(states, gridSpec);
  const gridE = readSplitEnergy(states, gridSpec);

  // Battery (Powerwall convention: positive = discharging OR check config invert_state;
  // default HA Energy & Powerwall: positive power = discharging or charging varies by integration,
  // default here follows HA power_in/charge vs power_out/discharge or signed positive = discharging unless invert_state)
  const battSpec = entities.battery || {};
  const battP = readSplitOrSignedPower(states, battSpec);
  const battE = readSplitEnergy(states, battSpec);
  const socRes = readEntity(states, battSpec.soc || battSpec.state_of_charge);
  const soc = socRes.value !== null ? Math.max(0, Math.min(100, socRes.value)) : null;

  // Home
  const homeSpec = entities.home || {};
  const homePowerRes = readEntity(states, homeSpec.power || homeSpec.entity);
  let homeW = toWatts(homePowerRes.value, homePowerRes.unit || "W");
  if (homeW === null && (solarWKnown || gridP.netW !== null || battP.netW !== null)) {
    const inferred = (solarWKnown ? solarW : 0) + (gridP.netW ?? 0) + (battP.netW ?? 0);
    homeW = Math.max(0, inferred);
  }
  const homeEnergyRes = readEntity(states, homeSpec.energy);
  const homeKwh = toKwh(homeEnergyRes.value, homeEnergyRes.unit || "kWh");

  // Gas
  const gasSpec = entities.gas || {};
  const gasEnergyRes = readEntity(states, gasSpec.energy || gasSpec.entity);
  const gasUnit = gasSpec.unit || gasEnergyRes.unit || "ft³";
  const gasVal = gasEnergyRes.value;
  const gasMjPerUnit = config.gas_mj_per_unit ?? gasSpec.mj_per_unit ?? null;
  const gasMj = toGasMj(gasVal, gasUnit, gasMjPerUnit);
  const ringMode = config.ring_mode === "total_energy" ? "total_energy" : "electric";

  // Water
  const waterSpec = entities.water || {};
  const waterEnergyRes = readEntity(states, waterSpec.energy || waterSpec.entity);
  const waterUnit = waterSpec.unit || waterEnergyRes.unit || "gal";
  const waterVal = waterEnergyRes.value;
  const waterRateRes = readEntity(states, waterSpec.rate);
  const waterRate = waterRateRes.value !== null ? Math.max(0, waterRateRes.value) : null;

  // Tariff Rate
  const rateRes = readEntity(states, config.rate_entity);
  const rateLabel = rateRes.value !== null ? formatRate(rateRes.value, rateRes.unit) : null;

  // Active flow lines (use live Watts when power is available, or today's kWh in energy mode)
  const usePowerForLines = displayMode !== "energy" && (solarWKnown || gridP.netW !== null || homeW !== null || battP.netW !== null);
  const gInW = gridP.inW ?? 0;
  const gOutW = gridP.outW ?? 0;
  const bChargeW = battP.inW ?? 0;   // split charge or positive when signed not inverted
  const bDischargeW = battP.outW ?? 0;

  let flows;
  if (usePowerForLines) {
    const sW = solarWKnown ? solarW : 0;
    flows = {
      solar_home: sW >= thresholdW && (homeW ?? 0) >= thresholdW,
      solar_battery: sW >= thresholdW && bChargeW >= thresholdW,
      solar_grid: sW >= thresholdW && gOutW >= thresholdW,
      grid_home: gInW >= thresholdW,
      grid_battery: gInW >= thresholdW && bChargeW >= thresholdW && sW < thresholdW,
      battery_home: bDischargeW >= thresholdW,
      gas_home: (gasVal ?? 0) > 0,
      water_home: (waterRate ?? 0) > 0 || (waterVal ?? 0) > 0,
    };
  } else {
    flows = {
      solar_home: (solarKwh ?? 0) > 0.01,
      solar_battery: (solarKwh ?? 0) > 0.01 && (battE.inKwh ?? 0) > 0.01,
      solar_grid: (solarKwh ?? 0) > 0.01 && (gridE.outKwh ?? 0) > 0.01,
      grid_home: (gridE.inKwh ?? 0) > 0.01,
      grid_battery: (gridE.inKwh ?? 0) > 0.01 && (battE.inKwh ?? 0) > 0.01 && (solarKwh ?? 0) <= 0.01,
      battery_home: (battE.outKwh ?? 0) > 0.01,
      gas_home: (gasVal ?? 0) > 0,
      water_home: (waterVal ?? 0) > 0,
    };
  }

  // Home source-share ring (prefer daily energy totals in MJ if present, else live watts)
  const solarUsedMj = Math.max(0, (solarKwh ?? 0) - (gridE.outKwh ?? 0)) * 3.6;
  const battOutMj = Math.max(0, battE.outKwh ?? 0) * 3.6;
  const gridInMj = Math.max(0, gridE.inKwh ?? 0) * 3.6;
  const gasShareMj = (ringMode === "total_energy" && active.gas) ? Math.max(0, gasMj ?? 0) : 0;
  const totalShareMj = solarUsedMj + battOutMj + gridInMj + gasShareMj;

  let solarShare = 0;
  let batteryShare = 0;
  let gridShare = 1;
  let gasShare = 0;
  let totalEnergyMj = null;
  if (displayMode !== "power" && totalShareMj > 0.0036) {
    solarShare = solarUsedMj / totalShareMj;
    batteryShare = battOutMj / totalShareMj;
    gridShare = gridInMj / totalShareMj;
    gasShare = gasShareMj / totalShareMj;
    totalEnergyMj = totalShareMj;
  } else {
    const sLive = Math.max(0, solarW - gOutW);
    const bLive = Math.max(0, bDischargeW);
    const gLive = Math.max(0, gInW);
    const liveTotal = sLive + bLive + gLive;
    if (liveTotal > 0) {
      solarShare = sLive / liveTotal;
      batteryShare = bLive / liveTotal;
      gridShare = gLive / liveTotal;
      gasShare = 0;
    }
  }

  // Primary & secondary text formatting per display_mode
  function pairText(energyKwh, powerStr) {
    const energyStr = formatEnergy(energyKwh);
    if (displayMode === "energy") return { primary: energyStr, secondary: "" };
    if (displayMode === "power") return { primary: powerStr || "--", secondary: "" };
    if (energyKwh === null && powerStr) return { primary: powerStr, secondary: "" };
    return { primary: energyStr, secondary: powerStr || "" };
  }

  const solarLabel = pairText(solarKwh, solarWKnown ? formatPower(solarW) : "");
  const homeLabel = pairText(homeKwh, homeW !== null ? formatPower(homeW) : "");

  // Grid text (keep concise to fit cleanly inside SVG circles)
  let gridPrimary = "--";
  let gridSecondary = "";
  if (displayMode === "power") {
    if (gridP.netW !== null) {
      const arrow = gridP.netW < -thresholdW ? "← " : "→ ";
      gridPrimary = `${arrow}${formatPower(gridP.netW)}`;
    }
  } else {
    const hasGridE = gridE.inKwh !== null || gridE.outKwh !== null;
    if (hasGridE) {
      gridPrimary = (gridE.outKwh ?? 0) > 0.01
        ? `↓${(gridE.inKwh ?? 0).toFixed(1)} ↑${(gridE.outKwh ?? 0).toFixed(1)}`
        : formatEnergy(gridE.inKwh ?? 0);
      if (displayMode === "both" && gridP.netW !== null) {
        gridSecondary = gridP.netW < -thresholdW
          ? `← ${formatPower(gridP.netW)}`
          : formatPower(gridP.netW);
      }
    } else if (displayMode === "both" && gridP.netW !== null) {
      const arrow = gridP.netW < -thresholdW ? "← " : "→ ";
      gridPrimary = `${arrow}${formatPower(gridP.netW)}`;
    }
  }

  // Battery text
  let battPrimary = soc !== null ? `${Math.round(soc)}%` : "--";
  let battSecondary = "";
  if (displayMode === "energy" && soc === null) {
    battPrimary = battE.outKwh !== null ? formatEnergy(battE.outKwh) : formatEnergy(battE.inKwh);
  } else if (displayMode === "power") {
    if (soc !== null && battP.netW !== null) {
      battSecondary = Math.abs(battP.netW) < thresholdW ? "Idle" : formatPower(battP.netW);
    } else if (battP.netW !== null) {
      battPrimary = formatPower(battP.netW);
    }
  } else if (displayMode === "both") {
    if (battP.netW !== null && Math.abs(battP.netW) >= thresholdW) {
      battSecondary = (bChargeW >= thresholdW ? "↑ " : "↓ ") + formatPower(battP.netW);
    } else if (battE.outKwh !== null || battE.inKwh !== null) {
      battSecondary = `↓${(battE.outKwh ?? 0).toFixed(1)} ↑${(battE.inKwh ?? 0).toFixed(1)}`;
    }
  }

  // Gas & Water
  const gasLabel = {
    primary: formatVolume(gasVal, gasUnit),
    secondary: displayMode === "both" && gasSpec.power
      ? formatPower(toWatts(readEntity(states, gasSpec.power).value, readEntity(states, gasSpec.power).unit))
      : "",
  };

  let waterSecondary = "";
  if (displayMode !== "energy" && waterRate !== null) {
    waterSecondary = waterRate > 0 ? `${waterRate.toFixed(1)} ${waterRateRes.unit || "gph"}` : "0 gph";
  }
  const waterLabel = {
    primary: formatVolume(waterVal, waterUnit),
    secondary: waterSecondary,
  };

  return {
    active,
    displayMode,
    ringMode,
    gasMj,
    totalEnergyMj,
    totalEnergyLabel: totalEnergyMj !== null ? formatMj(totalEnergyMj) : null,
    rateLabel,
    flows,
    shares: { solar: solarShare, battery: batteryShare, grid: gridShare, gas: gasShare },
    nodes: {
      solar: { title: "Solar", ...solarLabel, entity: solarSpec.energy || solarSpec.power || solarSpec.entity || null },
      grid: {
        title: "Grid",
        primary: gridPrimary,
        secondary: gridSecondary,
        exporting: (gridP.netW ?? 0) < -thresholdW,
        entity: gridSpec.energy_in || gridSpec.power || gridSpec.consumption || null,
      },
      battery: {
        title: "Battery",
        primary: battPrimary,
        secondary: battSecondary,
        soc,
        charging: bChargeW >= thresholdW,
        discharging: bDischargeW >= thresholdW,
        entity: battSpec.soc || battSpec.power || battSpec.energy_out || null,
      },
      home: { title: "Home", ...homeLabel, entity: homeSpec.energy || homeSpec.power || homeSpec.entity || null },
      gas: { title: "Gas", ...gasLabel, entity: gasSpec.energy || gasSpec.entity || null },
      water: { title: "Water", ...waterLabel, entity: waterSpec.energy || waterSpec.entity || null },
    },
  };
}

// ---- src/layout.js ----
/**
 * Pure responsive SVG layout engine for compact landscape and classic stacked modes.
 * Enforces strict circle separation and viewBox bounds across aspect ratios.
 */

function smoothPath(ax, ay, bx, by, bend = 0.45, horizontalFirst = true) {
  if (horizontalFirst) {
    const mx = ax + (bx - ax) * bend;
    return `M ${ax} ${ay} C ${mx} ${ay}, ${mx} ${by}, ${bx} ${by}`;
  }
  const my = ay + (by - ay) * bend;
  return `M ${ax} ${ay} C ${ax} ${my}, ${bx} ${my}, ${bx} ${by}`;
}

/**
 * Compute responsive node geometry, edge flow paths, and viewBox dimensions.
 * @param {{ width: number, height: number, active: Record<string, boolean>, layout?: "auto"|"compact"|"stacked" }} opts
 */
function computeLayout({ width = 395, height = 184, active = {}, layout = "auto" }) {
  const safeW = Math.max(120, Number(width) || 395);
  const safeH = Math.max(100, Number(height) || 184);
  const aspect = safeW / safeH;

  const hasRight = Boolean(active.gas || active.water);
  const mode = layout === "compact"
    ? "compact"
    : layout === "stacked"
      ? "stacked"
      : (aspect >= 1.35 ? "compact" : "stacked");

  if (mode === "compact") {
    const r = 40;
    const vbHeight = 208;
    const targetAspect = hasRight
      ? Math.min(2.25, Math.max(1.65, aspect))
      : Math.min(1.6, Math.max(1.2, aspect));
    const vbWidth = Math.round(vbHeight * targetAspect);
    const padX = hasRight ? 50 : 52;
    const col1 = padX;
    const col2 = hasRight ? Math.round(vbWidth / 2) : vbWidth - padX;
    const col3 = vbWidth - padX;
    const midY = Math.round(vbHeight / 2);
    const rowTop = 58;
    const rowBot = 150;

    const nodes = {};
    if (active.solar) nodes.solar = { cx: col1, cy: active.grid ? rowTop : midY, labelPos: "top" };
    if (active.grid) nodes.grid = { cx: col1, cy: active.solar ? rowBot : midY, labelPos: "bottom" };
    if (active.home) nodes.home = { cx: col2, cy: active.battery ? rowTop : midY, labelPos: "top" };
    if (active.battery) nodes.battery = { cx: col2, cy: active.home ? rowBot : midY, labelPos: "bottom" };

    if (active.gas && active.water) {
      nodes.gas = { cx: col3, cy: rowTop, labelPos: "top" };
      nodes.water = { cx: col3, cy: rowBot, labelPos: "bottom" };
    } else if (active.gas) {
      nodes.gas = { cx: col3, cy: midY, labelPos: "top" };
    } else if (active.water) {
      nodes.water = { cx: col3, cy: midY, labelPos: "bottom" };
    }

    const edges = {};
    if (nodes.solar && nodes.home) {
      edges.solar_home = smoothPath(nodes.solar.cx + r, nodes.solar.cy, nodes.home.cx - r, nodes.home.cy, 0.5, true);
    }
    if (nodes.solar && nodes.battery) {
      edges.solar_battery = smoothPath(nodes.solar.cx + r, nodes.solar.cy + 10, nodes.battery.cx - r, nodes.battery.cy - 10, 0.5, true);
    }
    if (nodes.solar && nodes.grid) {
      edges.solar_grid = smoothPath(nodes.solar.cx, nodes.solar.cy + r, nodes.grid.cx, nodes.grid.cy - r, 0.5, false);
    }
    if (nodes.grid && nodes.home) {
      edges.grid_home = smoothPath(nodes.grid.cx + r, nodes.grid.cy - 10, nodes.home.cx - r, nodes.home.cy + 10, 0.5, true);
    }
    if (nodes.grid && nodes.battery) {
      edges.grid_battery = smoothPath(nodes.grid.cx + r, nodes.grid.cy, nodes.battery.cx - r, nodes.battery.cy, 0.5, true);
    }
    if (nodes.battery && nodes.home) {
      edges.battery_home = smoothPath(nodes.battery.cx, nodes.battery.cy - r, nodes.home.cx, nodes.home.cy + r, 0.5, false);
    }
    if (nodes.gas && nodes.home) {
      edges.gas_home = smoothPath(nodes.gas.cx - r, nodes.gas.cy, nodes.home.cx + r, nodes.home.cy, 0.5, true);
    }
    if (nodes.water && nodes.home) {
      edges.water_home = smoothPath(nodes.water.cx - r, nodes.water.cy, nodes.home.cx + r, nodes.home.cy + 12, 0.5, true);
    }

    return { mode, vbWidth, vbHeight, r, nodes, edges };
  }

  // Stacked 3-tier layout (HA Energy Distribution topology)
  const r = 34;
  const vbWidth = 300;
  const vbHeight = 304;
  const row1 = 54;
  const row2 = 152;
  const row3 = 246;

  const nodes = {};
  const topList = ["solar", "gas", "water"].filter((k) => active[k]);
  if (topList.length === 1) {
    nodes[topList[0]] = { cx: 150, cy: row1, labelPos: "top" };
  } else if (topList.length === 2) {
    nodes[topList[0]] = { cx: 88, cy: row1, labelPos: "top" };
    nodes[topList[1]] = { cx: 212, cy: row1, labelPos: "top" };
  } else if (topList.length === 3) {
    nodes[topList[0]] = { cx: 54, cy: row1, labelPos: "top" };
    nodes[topList[1]] = { cx: 150, cy: row1, labelPos: "top" };
    nodes[topList[2]] = { cx: 246, cy: row1, labelPos: "top" };
  }

  if (active.grid && active.home) {
    nodes.grid = { cx: 78, cy: row2, labelPos: "bottom" };
    nodes.home = { cx: 222, cy: row2, labelPos: "bottom" };
  } else if (active.home) {
    nodes.home = { cx: 150, cy: row2, labelPos: "bottom" };
  } else if (active.grid) {
    nodes.grid = { cx: 150, cy: row2, labelPos: "bottom" };
  }

  if (active.battery) {
    nodes.battery = { cx: 150, cy: row3, labelPos: "bottom" };
  }

  const edges = {};
  if (nodes.solar && nodes.home) {
    edges.solar_home = smoothPath(nodes.solar.cx, nodes.solar.cy + r, nodes.home.cx - 8, nodes.home.cy - r, 0.5, false);
  }
  if (nodes.solar && nodes.battery) {
    edges.solar_battery = smoothPath(nodes.solar.cx, nodes.solar.cy + r, nodes.battery.cx - 8, nodes.battery.cy - r, 0.5, false);
  }
  if (nodes.solar && nodes.grid) {
    edges.solar_grid = smoothPath(nodes.solar.cx, nodes.solar.cy + r, nodes.grid.cx + 8, nodes.grid.cy - r, 0.5, false);
  }
  if (nodes.grid && nodes.home) {
    edges.grid_home = smoothPath(nodes.grid.cx + r, nodes.grid.cy, nodes.home.cx - r, nodes.home.cy, 0.5, true);
  }
  if (nodes.grid && nodes.battery) {
    edges.grid_battery = smoothPath(nodes.grid.cx, nodes.grid.cy + r, nodes.battery.cx - r, nodes.battery.cy, 0.55, false);
  }
  if (nodes.battery && nodes.home) {
    edges.battery_home = smoothPath(nodes.battery.cx + r, nodes.battery.cy, nodes.home.cx, nodes.home.cy + r, 0.45, true);
  }
  if (nodes.gas && nodes.home) {
    edges.gas_home = smoothPath(nodes.gas.cx, nodes.gas.cy + r, nodes.home.cx + 8, nodes.home.cy - r, 0.5, false);
  }
  if (nodes.water && nodes.home) {
    edges.water_home = smoothPath(nodes.water.cx, nodes.water.cy + r, nodes.home.cx + 16, nodes.home.cy - r, 0.5, false);
  }

  return { mode, vbWidth, vbHeight, r, nodes, edges };
}

// ---- src/render.js ----
/**
 * Pure SVG + CSS renderer using Home Assistant energy color CSS custom properties.
 */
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

function renderCardStyles() {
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
function renderShareLegend(model, options = {}) {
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
function renderFlowSvg(model, layout, options = {}) {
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

// ---- src/card.js ----
/**
 * Compact Energy Flow Card Web Component for Home Assistant Lovelace.
 */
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

class CompactEnergyFlowCard extends HTMLElement {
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

function registerCard() {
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

export { CompactEnergyFlowCard, registerCard, computeTelemetry, computeLayout, renderFlowSvg };
