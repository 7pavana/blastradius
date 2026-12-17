# Visual QA: 17 Dec 2026

Tested production build on Windows in a disposable Microsoft Edge profile with real MongoDB and a fresh synthetic database. Desktop and mobile layouts captured at 1920, 1440, 1280, 1024, 768, and 390 px. No horizontal document overflow was detected at those widths. Use graph zoom to read individual nodes on a phone; service selection and named impact reports do not require zoom.

[1920](screenshots/studio-1920.png) · [1440](screenshots/studio-1440.png) · [1280](screenshots/studio-1280.png) · [1024](screenshots/studio-1024.png) · [768](screenshots/studio-768.png) · [390](screenshots/studio-390.png) · [Five live font specimens](screenshots/font-specimen.png)

Covered service creation, editing, dependency creation and deletion cleanup; simulation and visible result; saved workspace reload; snapshot history after edit; ranking; cycle-aware recovery; baseline comparison at 50% vs 25%. The test entered a form via keyboard. At the smallest width, axe reported no violations in the enabled WCAG-tagged rule set after the graph handle labeling and checkbox target fixes. This is not a full WCAG conformance audit; assistive-technology testing and complex keyboard graph editing are separate. Reduced-motion users see completed simulation stages without autoplay, and controls can still step the result.

Early screenshots exposed a clipped graph after resizing and a minimap that crowded the lower right. Fixed viewport refitting on width changes and reduced the desktop minimap footprint. The mobile layout brings failure controls above the map and adds a jump link. Identifiers and numbers use JetBrains Mono; Geist is compact enough for the workbench labels. The real font specimen loaded all five compared faces.

The CodeZero follow-up verified a real pointer drag, a changed graph-space transform, and the exact persisted transform after Save and browser reload.
