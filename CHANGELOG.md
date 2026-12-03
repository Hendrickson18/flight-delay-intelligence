## Modification 10 — Historical and experimental custom flights (2026-12-03)

- Added dependent airport and airline selections in historical mode, and unrestricted fitted categories in experimental custom mode.
- Preserved the original trained Random Forest, threshold, reference cases and historical examples.
- Added transparent distance fallback using historical airport-pair distances, available geographic coordinates, or shortest historical-leg distance proxy.
- Added inline editable departure and arrival hours/minutes with AM/PM, optional adjustment arrows, validation and responsive layout; no native or custom time popup.
- Removed V2 controls and predefined routes from Predict Delay; retained archived model assets and research. Updated the Home predictor teaser to match.
- Custom scores are uncalibrated and have no established accuracy on unseen carrier-route combinations.

## Version 9 — Advanced six-input prediction (2026-12-03)

- Restored origin, destination, operating airline, date, local departure and arrival time controls with single dropdowns.
- Integrated the fitted Phase 3 Spark MLlib Random Forest exported from Databricks: 10 trees, 771 features, 0.20 threshold, 15 airlines and 15,916 directional carrier-route combinations.
- The browser verifies 160 exported Spark reference feature vectors and scores before enabling inference; invalid or missing exports fail closed.
- Ten historical training-flight examples populate all six fields. The original 550,872 V2 classifications and separate V2 route examples remain unchanged.
- Research reports, charts, map behavior and source datasets are unchanged. Advanced scores are uncalibrated research estimates, not live flight status.

## Version 8 — Stable map alignment and single airport selectors (2026-12-02)

- Separated map zoom controls from the geographic canvas to avoid flex and scrolling layout conflicts.
- Centered the map on first render and reset; preserved its horizontal and vertical viewport positions when switching airports and routes, with stable zoom and responsive layout.
- Removed redundant upper search inputs in Explore Data airport view, route view, and Predict Delay; retained the existing code-and-place-name dropdowns.
- Removed event handlers associated only with deleted inputs while preserving airport selection, route changes, prediction actions and historical summaries.
- Expanded browser smoke checks and added a dedicated map-alignment regression test for initial fit, actual marker clicks, panning, route changes, zoom reset, and single dropdowns across desktop, tablet and mobile sizes.
- No model assets, source datasets, provenance, or existing research output were changed.

## V7 — Coordinated dashboard and research polish (2026-12-02)

See `V7_UPGRADE_SUMMARY.md` for the complete scope, data provenance and geographic-map limitations. All accepted changes to Methodology accordion, airline labels, hourly volume chart, 28-cell heatmap, route explorer, Phase 2 cost scenario and interactive sourced US–Japan content are implemented. No verified analysis, report, or V2 ML classification data was changed.

## Version 6 · Complete airport place names

- Added city/region display labels for all 363 airport codes in the actual Silver export.
- Applied consistent code + city labels to Predict Delay and Explore Data dropdowns, rankings and route details.
- Added readable place names beneath the origin/destination preview and in the ML result.
- Kept all model predictions, precomputed ML masks, airport/route counts, research figures and other pages unchanged.
- Replaced the previously requested missing-route heading to remove “V2” from its wording.

# Version 5 — Actual V2 precomputed MLlib classifications

- Integrated exact Databricks export: 550,872 model classifications for 6,558 supported routes over all 84 month × weekday combinations.
- Added per-route binary bit-packed offline lookup; browser loads the compact asset only on `predict.html`.
- Removed the two large unconnected-model warnings; preserved a factual offline processing explanation.
- Added honest predictions (binary only), model evaluation metrics, training support counts, and clear unsupported-route messages.
- Verified ten positive examples and three unsupported examples against the real V2 training-supported export.
- Preserved the original compressed model-output export and a reproducible packer script.
- No Spark runtime, external database, API credentials or Databricks App is required for the static predictor.
- **Model caveat:** V2 ROC AUC 0.591, test precision 25.7%; uncalibrated and not flight-specific.

# Changelog

## ZIP 2 research upgrade (2026-11-24)

- Preserved the six page navigation, source dataset and all existing airport, route, airline and prediction-form behavior.
- Integrated 4 authentic Phase 1 report graphics into expandable Methodology Phase 1.
- Integrated authentic SHAP and K-Means visualizations into Methodology Phase 2.
- Added verified executed Bronze/Silver/Gold Databricks notebook outputs and original notebooks to Phase 3.
- Added Phase 2 ROC, hypothetical threshold-cost and duration diagnostic figures to the Models page (not duplicated in Methodology).
- Added accessible full-resolution source figure dialog, lazy WebP thumbnails, source-page links.
- Replaced schematic map outline with offline geographic US outline and state boundaries; retained the 12 documented airport positions and all 363 airport metrics.
- Expanded the weekly Silver heatmap from 42 pooled cells to 168 exact day-hour data cells with a legend.
- Restricted the larger Silver aggregate data script to Explore Data to avoid unnecessary transfer and indexing on other five pages.
- Expanded Playwright smoke tests and figure provenance documentation.

Not in scope: exporting multidimensional filters, geocoding remaining airports, authenticated model serving, live status, or public GitHub publication.

## Version 4 — Route + date MLlib preparation (2026-12-02)

- Replaced the six-input flight form with three inputs: origin, destination, flight date.
- Added 10 positively verified top-4,000-route example pairs plus three explicitly *missing from export* examples (not proof of no nonstop service).
- New results panel supports a real separately trained Spark MLlib classification through an optional read-only API; it reports not connected when absent and never uses false probabilities.
- Added a reproducible Spark MLlib training notebook based on the existing Phase 3 Gold dataset, with temporal validation/test split, threshold selection and metrics.
- Added a FastAPI Spark inference service skeleton. No trained model artifacts or deployed API are included.
- Preserved the original Phase 2 and Phase 3 research Model Performance metrics unchanged.
- Updated browser smoke tests to cover input validation, examples, and mobile layout.
