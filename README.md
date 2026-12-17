# BlastRadius

**Know what breaks before it breaks.** Model fictional service dependencies, simulate cascading failures, inspect why each service is affected, and plan the recovery order. The workbench never connects to real infrastructure.

## Start locally
Requires Node.js 24 (22.12+ supported), npm, and Docker with Compose.

```powershell
npm ci
docker compose up -d --wait mongo
npm run build
npm start
```

Open http://127.0.0.1:4030. Ctrl+C stops the app; `docker compose stop mongo` stops just the database and keeps its data. Copy `.env.example` to `.env` only to change local settings. Use `npm run dev` for hot reload. Vite proxies requests to the default API port, 4030.

## Screenshot

![A simulated database outage in the BlastRadius service map](docs/screenshots/studio-1440.png)

## Reviewer demo
1. Load **E-commerce microservices**, select **Orders database**, run.
2. Observe **4 of 8 services affected (50%)**. Impact runs back through Orders and API Gateway to Storefront. The model's arrows point from consumer to provider; failure propagates in the reverse direction.
3. Compare the **Criticality** rankings, then open **Recovery** to see the database restored before its consumers. **History** preserves the graph snapshot even if you later edit the workspace.
4. In **Resilience lab**, capture the baseline, remove API Gateway → Orders, and compare the same failure. The modeled blast radius drops from **50% to 25%**. That does not mean the dependency is safe to remove in real life.
5. Load **Cloud-native workloads** and fail **Data plane**. Its mandatory cycle with Workload identity must be handled manually.

## Architecture
```mermaid
flowchart LR
  Studio["React + React Flow"] --> API["Express HTTP API"]
  API --> Validation["Zod validation"]
  API --> Engine["Pure graph simulator"]
  API --> Mongo[("MongoDB via Mongoose")]
  Engine --> Result["Impact, reasons, stages, recovery"]
```

Graph edits are versioned. History stores an immutable topology/result snapshot. Playback follows computed stages, not UI guesses. The dark graph-first layout uses named status colors, local typography and a dedicated inspector. See [Design](DESIGN.md) and [UI research](docs/UI_RESEARCH.md).

## Verification
```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27029'
npm test
npm run build
node scripts/browser-smoke.mjs
```
Verified: 19 tests passed with real MongoDB, the production Edge browser workflow passed at six widths, and three genuine CodeZero-assisted review tasks are documented. Without the test URI, the database test is explicitly skipped. Tests use disposable named databases. Browser smoke uses installed Edge by default; set SMOKE_BROWSER=chrome for installed Chrome. See the [development log](docs/DEVELOPMENT_LOG.md), [visual QA](docs/VISUAL_QA.md), [API](docs/API.md), [interview guide](UNDERSTANDING.md), [Code0 evidence](docs/CODE0.md), and [deployment notes](docs/DEPLOYMENT.md).

## Limits
80 services and 300 dependencies per workspace. Mandatory providers have no redundancy in this model; optional failures degrade direct consumers without further propagation. A cause is one deterministic path, not every equivalent path. The tool does not estimate probabilities or recovery time and does not connect to telemetry or live services. Writable mode is loopback-only; public sample mode does not connect to MongoDB or persist changes.
