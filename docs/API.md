# API
Base: /api. Success returns data; errors return error.message and optional validation issues. POST/PUT accept JSON, maximum 160 KiB.

| Method/path | Input | Result |
|---|---|---|
| GET /health | none | Readiness and sample mode |
| GET /samples | none | Fictional topology examples |
| POST /analyze | {topology, failed} | Stateless simulation |
| POST /criticality | topology | Single-service impact rankings |
| POST /compare | {baseline, candidate, failed} | Two results and delta in percentage points |
| GET /projects | none | Up to 100 recent workspaces |
| POST /projects | topology | Create a workspace |
| GET /projects/:id | none | Workspace and revision |
| PUT /projects/:id | {topology, revision} | Replace; 409 on a stale revision |
| POST /projects/:id/runs | {failed, revision} | Save a simulation snapshot |
| GET /projects/:id/runs | none | Up to 50 recent simulations |
| DELETE /projects/:id/runs/:runId | none | Delete a run scoped to its workspace |

Project routes are not available in public sample mode. Object IDs are 24 hexadecimal characters. Topology is {name,services,edges}. Service is {id,name,type,position:{x,y}} and edge is {source,target,kind}. The source consumes the target. HTTP requires at least one unique initial failure; the pure engine can also calculate an empty graph.

Once a run has read and validated the requested revision, it uses that immutable snapshot. A later workspace edit does not cancel the already accepted run or change its source topology.
