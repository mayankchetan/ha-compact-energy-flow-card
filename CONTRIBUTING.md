# Contributing

Thank you for helping improve Compact Energy Flow Card!

## Guidelines

1. Keep runtime dependencies at **zero** — the card must build and run purely with standard browser APIs and Node >= 20 built-in tooling.
2. Keep visual styles tied to Home Assistant CSS variables (`--energy-*`, `--ha-card-background`, `--primary-text-color`, etc.) so both light and dark themes work automatically.
3. Preserve tablet/kiosk performance: avoid `backdrop-filter: blur()`, expensive SVG filters, or unnecessary re-renders on unrelated entity updates.

## Pull Request Checklist

```bash
npm test
npm run build
npm run previews
npm run build:check
```

Make sure all tests pass, `dist/compact-energy-flow-card.js` is rebuilt, and `docs/preview-*.svg` stays in sync if you change layout or rendering.
