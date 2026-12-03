# Version 9 — Advanced prediction setup

> Historical V9 instructions. Modification 10 removes the V2 interface and adds custom flights; see [V10_CUSTOM_PREDICTION.md](V10_CUSTOM_PREDICTION.md).

## Implemented and connected

The six-input form runs the fitted Phase 3 Random Forest locally in the browser. The export is stored in `assets/js/advanced-rf-data.js` and scored by `assets/js/advanced-rf.js`. It includes 10 trees, 771 features, 15 airlines, 15,916 directional carrier-route combinations, ten historical training-flight examples and 160 Spark reference cases. The browser verifies the reference feature vectors and scores before activating inference. The separate V2 action preserves the original route/date classifications and ignores airline and clock times. A missing or invalid advanced export fails closed.

## Run locally

Extract the full archive and run `python -m http.server 8000` in the extracted folder. Open `http://localhost:8000/predict.html`. Neither model requires a live database, server-side prediction API or running Databricks cluster.

## Reproduce the one-time Databricks export (completed for this release)

1. Open the original Databricks workspace. Confirm the following saved artifacts exist and are the evaluated model and matching preprocessing pipeline from the Phase 3 MLlib notebook (10 trees, depth 6, threshold 0.20):
   - `/Volumes/workspace/default/dic_phase3_data/ml_models/random_forest_improved`
   - `/Volumes/workspace/default/dic_phase3_data/ml_models/rf_preprocessing_improved`
2. Confirm `workspace.default.dic_phase3_gold_features` still has the same schema, dataset version and column order used in Phase 3. The exporter reproduces the notebook's training split for coverage; a changed source table would invalidate provenance. Do not silently retrain or substitute another model.
3. Create a Python notebook in Databricks, attach compute, and paste/import `research/notebooks/export_advanced_rf.py`. Run it. It loads the saved forest, reads persisted tree nodes, obtains fitted category encodings from the actual pipeline, calculates modal historical distance and support counts for each carrier/route, and selects ten real flight examples. It requires numerical parity with genuine Spark output on at least 50 supported rows before writing the JS artifact. Spark serialization can vary by version; the script may need adjustments in your workspace. Do not bypass verification failures.
4. On success, download `/Volumes/workspace/default/dic_phase3_data/advanced-rf-data.js` via the workspace Catalog/Volumes file browser. Replace `assets/js/advanced-rf-data.js` in the local site. Never put tokens or credentials in browser JS.
5. Open the predictor locally and refresh. The browser checks the exported parity records before enabling inference. Compare several new inputs against the original Spark pipeline. Validate supported and unsupported carrier/route combinations, overnight local times, and V2 operation.
6. Publish the advanced model only after successful export and acceptance testing. The score is uncalibrated and compared against 0.20. The target is arrival delay of at least 15 minutes, not live flight status. Clock times are independently converted to minutes since local midnight as in Phase 3. Arrival day offset and timezone-based duration are not model features. Distance is estimated using modal training-set distance for that carrier/route.

## GitHub deployment

Merge the verified `modification-9` branch into `main` only after reviewing the changes and testing both modes. Preserve the professional README, contributor credits, screenshots and V8 release tag. Confirm publication permission for the exported data and model. No credentials should be present in browser JavaScript.

## Verification scope

Run `python tests/test_advanced_form.py` to check the active export and missing-model behavior on desktop and mobile. Run `python tests/smoke.py` for general website checks. Local numerical comparisons use reference results supplied by the Databricks export; they do not independently rerun the original Spark cluster or evaluate generalization performance.
