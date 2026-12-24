/**
 * Pure telemetry parsing, unit normalization, formatting, and energy balance calculations.
 */

export function parseNumeric(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim();
  if (!s) return null;
  const low = s.toLowerCase();
  if (low === "unavailable" || low === "unknown" || low === "none" || low === "nan") return null;
  const num = Number(s);
  return Number.isFinite(num) ? num : null;
}

export function readEntity(states, entityId) {
  if (!entityId || !states || typeof states !== "object") return { value: null, unit: "" };
  const st = states[entityId];
  if (!st) return { value: null, unit: "" };
  const value = parseNumeric(st.state);
  const unit = st.attributes && typeof st.attributes.unit_of_measurement === "string"
    ? st.attributes.unit_of_measurement.trim()
    : "";
  return { value, unit };
}

export function toWatts(value, unit = "W") {
  if (value === null) return null;
  const u = (unit || "W").toLowerCase();
  if (u === "kw") return value * 1000;
  if (u === "mw") return value * 1_000_000;
  return value;
}

export function toKwh(value, unit = "kWh") {
  if (value === null) return null;
  const u = (unit || "kWh").toLowerCase();
  if (u === "wh") return value / 1000;
  if (u === "mwh") return value * 1000;
  return value;
}

export function formatPower(watts) {
  if (watts === null || !Number.isFinite(watts)) return "--";
  const abs = Math.abs(watts);
  if (abs < 10) return `${Math.round(abs)} W`;
  if (abs < 1000) return `${Math.round(abs)} W`;
  if (abs < 10000) return `${(abs / 1000).toFixed(2).replace(/\.?0+$/, "")} kW`;
  return `${(abs / 1000).toFixed(1)} kW`;
}

export function formatEnergy(kwh) {
  if (kwh === null || !Number.isFinite(kwh)) return "--";
  const abs = Math.abs(kwh);
  if (abs === 0) return "0 kWh";
  if (abs < 10) return `${abs.toFixed(2)} kWh`;
  if (abs < 100) return `${abs.toFixed(1)} kWh`;
  return `${Math.round(abs)} kWh`;
}

export function toGasMj(value, unit = "ft³", mjPerUnitOverride = null) {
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

export function formatMj(mj) {
  if (mj === null || !Number.isFinite(mj)) return "--";
  const abs = Math.abs(mj);
  if (abs < 10) return `${abs.toFixed(1)} MJ`;
  return `${Math.round(abs)} MJ`;
}

export function formatVolume(val, unit = "") {
  if (val === null || !Number.isFinite(val)) return "--";
  const u = unit || "";
  const formatted = val >= 100 ? String(Math.round(val)) : val.toFixed(1).replace(/\.0$/, "");
  return u ? `${formatted} ${u}` : formatted;
}

export function formatRate(val, unit = "") {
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
export function computeTelemetry(states, config = {}) {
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
