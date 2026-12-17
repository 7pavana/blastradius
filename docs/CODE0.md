# CodeZero development evidence

On 17 December 2026 the official CodeZero VS Code extension (frigga.code0 v2.3.4) ran the three reviews below in the BlastRadius checkout using its Copilot provider. The workspace was not shared with the organization graph. CodeZero supplied review and test design; the changes and verification below were performed independently. The initial access attempts were blocked by a missing Copilot CLI and then by sign-in; those attempts are not counted.

## 1. Trace mandatory cycles and optional degradation

**Prompt:** Read only. Review server/engine.js and test/engine.test.js in BlastRadius. Do not edit files or run terminal commands. Explain optional degradation and mandatory cycle handling, then identify one missing regression case with concrete expected behavior.

**CodeZero contribution:** Traced reverse-edge traversal, non-propagating degradation, and Tarjan grouping. Suggested a three-member mandatory cycle with an outside dependent; the existing test covered only a two-member cycle.

**Independent verification and refinement:** Corrected the proposed expected states: the explicit root is failed, not impacted, and the outside dependent can share a depth with a cycle member. Added exact path, depth, and manual-recovery assertions to test/engine.test.js. All 13 engine/validation tests passed on the focused run.

## 2. Verify concurrent workspace saves against MongoDB

**Prompt:** Read-only BlastRadius persistence review. Inspect server/app.js, server/store.js and test/persistence.test.js. Do not edit or run commands. Explain revision conflicts and run snapshot isolation; identify one uncovered, concrete test for real MongoDB. Keep the response short.

**CodeZero contribution:** Identified the revision compare-and-swap and suggested two simultaneous writes to the same revision. Observed that a run can finish after a later edit while preserving the snapshot it originally read.

**Independent verification and refinement:** Issued both writes concurrently against real MongoDB through the API. Checked one 200 and one 409, exactly one revision increment, and that the persisted name matches the winning response. Documented the intended snapshot semantics instead of claiming transactional coupling between run recording and later topology edits. The full real-DB suite passed 19/19.

## 3. Verify dragged graph coordinates persist

**Prompt:** Read-only UI regression review for BlastRadius. Inspect web/App.jsx and scripts/browser-smoke.mjs. Do not edit files or run commands. Find one user-visible behavior that the current smoke does not verify, ideally graph position persistence. Propose concrete Playwright locators and a reliable assertion, and identify how to avoid a false positive.

**CodeZero contribution:** Found that the existing Save/reload coverage never dragged a node. Suggested using the stable React Flow node ID and comparing the graph-space wrapper transform rather than viewport-dependent pixel coordinates. The review used read/search tools.

**Independent verification and refinement:** Added a real pointer drag of the Orders database node. Asserted the drag actually changed its coordinates, saved, reloaded, and asserted the restored transform exactly matched the changed value. The production Edge workflow passed against real MongoDB at six widths; the narrow-layout axe check returned no violations under its enabled rules.

## Additional local Git inspection

Used the CodeZero Git Tree to review the three local commits from initial setup through the workbench milestone. Independently compared the hashes with git log (8075a70, 66d1973, 99e7fec). This was Git inspection, not a fourth AI review.
