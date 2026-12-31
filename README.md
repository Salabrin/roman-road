# Roman Road (working label)

A first-person game about building a Roman road by hand and then hiring a crew. The [stage 1 note](docs/stages/1/NOTE.md) covers the hand-built road.

Every agent starts with [AGENTS.md](AGENTS.md), then [docs/STATUS.md](docs/STATUS.md).

Use Node 24 and `npm ci`. Run `npm run dev` for local play. Click to capture the mouse, use WASD to walk, select tools with 1–4 or the wheel and follow the hint. Escape releases the mouse. In a restricted frame, hold the right button to look.

- `npm test` checks the rules. `npm run bot` plays ten tiles through orders.
- `npm run build` type-checks and builds the static folder in `dist/`.
- After building, `npm run check:view` uses installed Chrome to play the static build on localhost and capture both sizes in `artifacts/screens/`. Set `BROWSER=msedge` to use installed Edge.
- `node scripts/check-docs.mjs` checks the live documents.
