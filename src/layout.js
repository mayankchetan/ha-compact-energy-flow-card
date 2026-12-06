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
export function computeLayout({ width = 395, height = 184, active = {}, layout = "auto" }) {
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
    const r = 35;
    const vbWidth = hasRight ? 380 : 272;
    const vbHeight = 216;
    const col1 = hasRight ? 62 : 68;
    const col2 = hasRight ? 190 : 204;
    const col3 = 318;
    const rowTop = 58;
    const rowBot = 158;

    const nodes = {};
    if (active.solar) nodes.solar = { cx: col1, cy: active.grid ? rowTop : 108, labelPos: "top" };
    if (active.grid) nodes.grid = { cx: col1, cy: active.solar ? rowBot : 108, labelPos: "bottom" };
    if (active.home) nodes.home = { cx: col2, cy: active.battery ? rowTop : 108, labelPos: "top" };
    if (active.battery) nodes.battery = { cx: col2, cy: active.home ? rowBot : 108, labelPos: "bottom" };

    if (active.gas && active.water) {
      nodes.gas = { cx: col3, cy: rowTop, labelPos: "top" };
      nodes.water = { cx: col3, cy: rowBot, labelPos: "bottom" };
    } else if (active.gas) {
      nodes.gas = { cx: col3, cy: 108, labelPos: "top" };
    } else if (active.water) {
      nodes.water = { cx: col3, cy: 108, labelPos: "bottom" };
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
