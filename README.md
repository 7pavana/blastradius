# BlastRadius

**Know what breaks before it breaks.** Model fictional service dependencies, simulate cascading failures, inspect why each service is affected, and plan the recovery order. The workbench never connects to real infrastructure.

## Features and stack

- **Studio:** add, edit and drag services; connect them with mandatory or optional dependencies; save the topology to MongoDB.
- **Simulation:** choose one or more failed services, replay the cascade and inspect the affected services and their dependency paths.
- **Criticality and Recovery:** rank services by modeled impact, see the recovery order and flag mandatory dependency cycles for manual handling.
- **History and Resilience lab:** inspect saved run snapshots and compare the impact of the same failure before and after a topology change.

**Stack:** React, Vite, React Flow and Tailwind CSS for the UI; Node.js, Express and Zod for the API; MongoDB and Mongoose for persistence. Vitest, Supertest, Playwright and GitHub Actions cover verification.

## Start locally
Requires Node.js 24 (22.12+ supported), npm, and Docker with Compose.

```powershell
npm ci
docker compose up -d --wait mongo
npm run build
npm start
```

On Windows, you can run the same setup from the repo root with the [PowerShell launcher](scripts/start-local.ps1): `.\scripts\start-local.ps1`. Open http://127.0.0.1:4030. Ctrl+C stops the app; `docker compose stop mongo` stops just the database and keeps its data. Copy `.env.example` to `.env` only to change local settings. Use `npm run dev` for hot reload. Vite proxies requests to the default API port, 4030.

## Screenshots

![Studio: the Orders database failure affects four of eight services](docs/screenshots/studio-1440.png)

| Criticality | Recovery |
| --- | --- |
| [![Criticality ranks services by modeled blast radius](docs/screenshots/criticality.png)](docs/screenshots/criticality.png) | [![Recovery stages for a dependency cycle](docs/screenshots/recovery.png)](docs/screenshots/recovery.png) |
| Ranked service impact for the modified e-commerce graph. | A cloud-native dependency cycle that requires manual recovery. |
| **History** | **Resilience lab** |
| [![A saved run snapshot and its recovery order](docs/screenshots/history.png)](docs/screenshots/history.png) | [![Same failure, modeled impact drops from 50% to 25%](docs/screenshots/resilience-lab.png)](docs/screenshots/resilience-lab.png) |
| A saved simulation in the local MongoDB-backed app. | The same database failure before and after a topology change. |

## Reviewer demo
1. In **Studio**, choose **E-commerce microservices** under **Sample** and click **Load sample**. Tick **Orders database** and click **Run simulation**.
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

## Code0 development experience

The Code0 VS Code extension was used for three read-only development reviews. Its suggestions were checked against the source and tested before being adopted.

1. **Simulation engine:** Code0 suggested a three-service mandatory cycle with an outside dependent. The initial status and depth expectations were corrected, and a regression test now checks exact states, paths and manual recovery.
2. **MongoDB persistence:** Code0 suggested racing two saves at the same revision. A real MongoDB integration test confirmed one succeeds, the other returns HTTP 409, and the winning edit is the only one persisted.
3. **Graph editing:** Code0 spotted a missing drag-persistence check. A browser test now drags a node, confirms its coordinates changed, saves, reloads and verifies the new position was restored.

See [Code0 evidence](docs/CODE0.md) for the review prompts, independent checks and outcomes.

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
