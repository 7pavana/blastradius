# BlastRadius interface research
Reviewed first-party references on 17 Dec 2026 before implementing the final UI. Reference images remain at their original URLs; no copied UI assets.

| Reference | Observation | Adopt | Reject |
|---|---|---|---|
| [Linear redesign](https://linear.app/now/how-we-redesigned-the-linear-ui) | A calmer chrome gives the workspace more room | Compact rail and restrained surfaces | Issue-tracking hierarchy |
| [Vercel Geist](https://vercel.com/geist/introduction) | Typography, colors, and interactive components are treated as a system | Token-driven surfaces and focus | Vercel branding or mostly monochrome status |
| [Datadog Service Map](https://docs.datadoghq.com/tracing/services/services_map/) | Directed relationships and service filtering make large maps readable | Named edge direction and inspectable nodes | Presenting modeled dependencies as observed data |
| [Grafana Node Graph](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/node-graph/) | Nodes and edges carry distinct metadata | Put detailed reasons into the inspector | Continuous metric overlays |
| [React Flow examples](https://reactflow.dev/examples) | Custom nodes, handles, minimap, and viewport controls are composable | Fit, zoom, drag, connect, accessible graph controls | Example styling or a graph-only workflow |
| [Sentry Issue Details](https://docs.sentry.io/product/issues/issue-details/) | An incident page groups evidence around a selected issue | A cause-first detail view | Calling the simulation an observed incident |
| [Railway project canvas](https://docs.railway.com/platform/the-basics) | A project contains services and environments; canvas and detail views are distinct | Workbench switcher and service detail | Live deployment/settings controls |
| [GitHub Primer](https://primer.style/product/) | Product primitives separate layout, interactive components, and accessibility | Visible focus, predictable destructive actions | GitHub visual identity |

## Typeface shortlist
Specimen strings: “Checkout Service”, “37.5%”, “14:04:29”, “svc-01lI0O”, “Critical dependencies”.
Evaluate 12–18 px at UI scale. Preferences below are design hypotheses, not measured reading-speed claims.

| Typeface | Small UI / glyph fit | Font loading decision |
| --- | --- | --- |
| [Geist](https://vercel.com/geist/font) | Compact counters and restrained headings | OFL; self-host one Latin variable sans |
| [IBM Plex Sans](https://www.ibm.com/plex/) | Strong personality and distinct shapes; slightly more editorial | OFL; a good alternative, not loaded in production |
| [Manrope](https://fonts.google.com/specimen/Manrope) | Large, rounded forms; choose if a friendlier workspace is wanted | OFL variable; not loaded in production |
| [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) | More character in headings; less neutral in dense rows | OFL variable; not loaded in production |
| [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | Readable identifiers, tabular numerals and distinct similar glyphs | OFL; self-host one Latin variable mono for data only |

## Color directions
1. Charcoal + pale violet: graph paths remain differentiated; violet denotes selected UI, never an incident.
2. Ink + cyan: dramatic, but brand color too close to positive/healthy states.
3. Warm graphite + ochre: pleasant surfaces, but brand and impacted status compete.
Select charcoal + pale violet with independent emerald, amber, red, slate and explicit status labels. Check contrast against each actual surface to [WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA. Use no color-only meaning and provide reduced motion. Desktop gives graph the largest area; mobile flows from controls to graph to evidence.
