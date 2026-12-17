# BlastRadius: interface system
Purpose: know what breaks before it breaks. A dark engineering workbench, not a monitoring dashboard. Graph relationships represent only fictional or user-entered structure.

- Layout: compact rail, top bar, 1fr graph, 320px inspector. At 1024px reduce inspector width; at 880px stack it; below 600px make page navigation horizontal and keep graph controls operable.
- Type: Geist for UI (12/16, 14/20, 16/24, 24/30), JetBrains Mono for identifiers, percentages and timestamps; 400/500/600/700 weights; only Latin variable subsets and system fallbacks.
- Palette: canvas #101217, chrome #171a22, panel #1b1e28, raised #222630, text #eef0f6, muted #b2b8c9, actionable border #676e86, divider #303544. Brand #c3b7ff; healthy #78e5b2; degraded #f2c677; impacted #ffd599; failed #ff9a9f; unknown #aab4cc. Each state includes a label.
- Spacing: 4, 8, 12, 16, 20, 24, 32 px. Corners: 6/10/14 px. Small floating shadow only for overlays.
- Interaction: visible 2px violet focus ring; Lucide 16/18px icons, with labels. Controls minimum 32px on desktop, 44px on narrow screens. Motion 140/220ms, easing cubic-bezier(.2,.7,.2,1); off in reduced motion. Playback status follows computed stages, never generates results.
- Navigation and graph: keyboard-usable service list mirrors canvas selection; create dependencies by form or drag; arrow runs consumer to provider. Present an inspector, typed service labels, and a textual stage list.
- Typography specimen: docs/type-specimen.html is an offline comparison template; use the five local font packages if installed, and verify loaded faces before interpreting comparisons.
