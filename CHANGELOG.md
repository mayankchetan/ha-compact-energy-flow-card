# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2026-12-06

### Added
- Initial release of `custom:compact-energy-flow-card` for Home Assistant Lovelace & HACS.
- Dynamic `ResizeObserver` layout switching between compact `3×2` landscape mode (`width / height >= 1.35`) and 3-tier stacked mode, with automatic collapsing of unused utility columns.
- Dual-metric display (`both`, `energy`, `power`) supporting Solar, Grid (import/export), Battery (SoC % + charge/discharge), Home (proportional source-share donut ring), Gas, Water (daily volume + flow rate), and optional tariff rate badge.
- Native Home Assistant energy CSS variable styling (`--energy-*`) for light/dark parity and kiosk-safe `clickable_entities: false` default.
- Zero-dependency bundler, automated Node tests (math, layout bounds & non-overlap invariants, render, Web Component lifecycle), and SVG preview generator.
