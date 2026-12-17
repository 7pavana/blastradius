# Understand BlastRadius

## Explain it in one minute
BlastRadius answers “if this provider stops, which services depend on it?” A directed graph represents a fictional system. The server computes the outcome, MongoDB saves the topology and run snapshots, and React plays back the server's result.

## Graph direction and failure
Orders → Database means Orders needs Database. If Database fails, impact travels back to Orders. A reverse adjacency map makes that lookup quick.
1. Queue each chosen initial failure at depth zero.
2. Visit each newly unavailable service's mandatory consumers; mark those consumers impacted and add them to the queue at the next depth.
3. Use a visited map so multiple roots and cycles do not repeat work or run forever.
4. Separately mark optional consumers degraded when they're still available. Degradation does not propagate. Mandatory unavailability wins over optional degradation.
5. Return counts, stages, and one shortest deterministic cause path. Graph visits are O(V+E); sorting adjacency adds work, and storing all path arrays can use O(V²) aggregate space on a long chain. Input limits bound both.

## Recovery order
Restore providers before consumers. Tarjan's algorithm groups services in mandatory dependency cycles. The collapsed graph is acyclic. Schedule groups whose prerequisite groups are already restored. A multi-service group needs manual intervention. Later stages say they are conditional on earlier manual recovery.

## MongoDB and API choices
The Project document holds the whole bounded graph plus a revision. Replacing it with a revision check makes service removal and incident-edge cleanup atomic, and a stale tab receives 409 instead of silently overwriting. A separate Simulation document stores a snapshot, timestamp, and result. History remains useful after edits and cannot grow the project document indefinitely. Express checks requests; Zod validates IDs and references; the graph algorithm depends on neither HTTP nor MongoDB.

## React choices
The edited graph, saved revision, failure selection, computed simulation, and playback state are separate. Playback changes what you see, not what the server calculated. The service selector and dependency form are alternatives to interacting with the canvas.

## Interview prompts
- Why BFS? It gives layers and shortest paths when each hop has equal cost.
- Why not call the result a probability? There are no reliability or telemetry inputs.
- How did you verify it? Show the graph cases, actual MongoDB test, browser flow, and only genuine Code0 activities.
- What next? Support redundant providers and quorums, graph layout for larger models, and authenticated multi-user persistence.
