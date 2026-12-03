# Version 9 — Advanced prediction setup

## Implemented

The six-field form has origin, destination, operating airline, flight date, local scheduled departure and local scheduled arrival. Five actual historical flights from `research/notebooks/phase3-mllib.ipynb` (cell 2 sample modeling rows) fill every field. Ten supported and three unsupported V2 route chips remain separate and clear the additional fields.

## Not yet connected

The submitted ZIP contains the Random Forest training notebook and evaluation results, not the fitted model or its fitted preprocessing pipeline. The primary six-input prediction action validates the form and reports that advanced inference is unavailable. It never substitutes V2 while pretending to use all six inputs. The secondary V2 action gives the original real precomputed route-and-date classifications, which ignore carrier and times.

## Run locally

Extract the full archive and run `python -m http.server 8000` in the extracted folder. Open `http://localhost:8000/predict.html`. V2 requires no live database or backend.

## One-time Databricks export (required for six-input predictions)

1. Open the original Databricks workspace. Confirm the following saved artifacts exist and are the evaluated model and matching preprocessing pipeline from the Phase 3 MLlib notebook (10 trees, depth 6, threshold 0.20):
   - `/Volumes/workspace/default/dic_phase3_data/ml_models/random_forest_improved`
   - `/Volumes/workspace/default/dic_phase3_data/ml_models/rf_preprocessing_improved`
2. Confirm `workspace.default.dic_phase3_gold_features` still has the same schema, dataset version and column order used in Phase 3. The exporter reproduces the notebook's training split for coverage; a changed source table would invalidate provenance. Do not silently retrain or substitute another model.
3. Create a Python notebook in Databricks, attach compute, and paste/import `research/notebooks/export_advanced_rf.py`. Run it. It loads the saved forest, reads persisted tree nodes, obtains fitted category encodings from the actual pipeline, calculates modal historical distance and support counts for each carrier/route, and selects ten real flight examples. It requires numerical parity with genuine Spark output on at least 50 supported rows before writing the JS artifact. Spark serialization can vary by version; the script may need adjustments in your workspace. Do not bypass verification failures.
4. On success, download `/Volumes/workspace/default/dic_phase3_data/advanced-rf-data.js` via the workspace Catalog/Volumes file browser. Replace `assets/js/advanced-rf-data.js` in the local site. Never put tokens or credentials in browser JS.
5. Open the predictor locally and refresh. The browser checks the exported parity records before enabling inference. Compare several new inputs against the original Spark pipeline. Validate supported and unsupported carrier/route combinations, overnight local times, and V2 operation.
6. Publish the advanced model only after successful export and acceptance testing. The score is uncalibrated and compared against 0.20. The target is arrival delay of at least 15 minutes, not live flight status. Clock times are independently converted to minutes since local midnight as in Phase 3. Arrival day offset and timezone-based duration are not model features. Distance is estimated using modal training-set distance for that carrier/route.

## GitHub update without losing your README or collaborators

The full archive is based on the uploaded V8, not the later live repository with contributor and README updates. Use the separate GitHub patch ZIP to copy only changed files into your existing Git working directory. Run `git pull origin main` first. Do not replace `.git`, the professional README, or the `docs` folder. Add a short V9 status note to the existing README if desired, then review `git status` and `git diff` before committing. No history rewrite or force push is needed. Keep the V8 tag intact. If advanced inference is required for the public demo, do not push V9 until export is verified.

## Verification scope

Local Chromium tests cover the form and original V2 mode, including notebook examples and unavailable-model state. A synthetic scorer fixture tests algorithm mechanics only; it is not a trained model and is never included in the production payload. The actual Databricks exporter and original RF parity cannot be executed here because the saved model and Gold table are unavailable.
