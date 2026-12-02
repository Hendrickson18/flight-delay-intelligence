# Codex engineering handoff

This website was authored and browser-tested in an environment without a connected Codex execution tool. To continue the requested **Codex-assisted** engineering workflow, open this entire folder in Codex, VS Code with Codex, or a connected GitHub repository and request a code review.

## Review prompt

> Review all six pages of Flight Delay Intelligence. Preserve the approved blue-gradient aviation design and all source-grounded metrics. Audit semantic HTML, mobile accessibility, browser performance and security, keyboard navigation, code deduplication and source/data consistency. Do not invent flights, airport-delay metrics, live tracking, model inferences or directly comparable US/Japan rates. Use the attached Phase 3 notebooks for all Gold summaries. Add tests and fix real issues, but do not change the research findings without source evidence.

## Current state

- All six website pages are implemented, deployable as static content, and tested with Playwright.
- Browser loads 15 Gold carrier summaries, 24 Gold hour summaries, plus a verified Silver export of 363 airport summaries, 4,000 route summaries, and 168 day-hour summaries. No raw flight-level records are included.
- Browser tests check navigation, airline filtering/sorting, 363-airport selection, real route statistics, heatmap cells, predictor form validation, phase expansion, model selections, comparison tabs, and mobile overflow.
- The user supplied the aggregate export from Databricks; it was checked for valid schema and consistency with Gold and Silver totals. The exporter can be rerun only inside an authorized Databricks workspace. Advanced combined filters still require additional grouped data.
- The Spark Random Forest model is NOT served. The UI must never guess or fake risk classifications.

## If converting to Next.js later

Only consider migration if server-side rendering, shared dynamic API routes, real authenticated model inference, or complex dataset queries justify it. Preserve the small client-side research summaries and use server components for static research content. Put the Databricks API proxy in a **server-only** route; do not expose access tokens to the browser. Avoid heavyweight geospatial bundles unless the map truly needs pan/zoom behavior. Maintain separate departure and arrival metric semantics.
