# Changelog

All notable changes to this project will be documented in this file.

## [0.1.1] - 2026-12-06

### Fixed
- Placed the optional `rate_entity` tariff pill below the SVG in a flex footer instead of absolute bottom-left positioning so it never overlaps the `Grid` label on compact slots.
- Promoted live power (`W`/`kW`) to primary text in `display_mode: both` when a node's daily energy total sensor is temporarily `unknown` (for example right after an integration reload).

## [0.1.0] - 2026-12-06

### Added
- Initial release of `custom:compact-energy-flow-card` for Home Assistant Lovelace & HACS.
- Dynamic `ResizeObserver` layout switching between compact `3×2` landscape mode (`width / height >= 1.35`) and 3-tier stacked mode, with automatic collapsing of unused utility columns.
- Dual-metric display (`both`, `energy`, `power`) supporting Solar, Grid (import/export), Battery (SoC % + charge/discharge), Home (proportional source-share donut ring), Gas, Water (daily volume + flow rate), and optional tariff rate badge.
- Native Home Assistant energy CSS variable styling (`--energy-*`) for light/dark parity and kiosk-safe `clickable_entities: false` default.
- Zero-dependency bundler, automated Node tests (math, layout bounds & non-overlap invariants, render, Web Component lifecycle), and SVG preview generator.
