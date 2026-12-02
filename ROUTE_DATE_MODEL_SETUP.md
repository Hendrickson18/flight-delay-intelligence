> **Version 5 update:** The production static predictor now uses real V2 MLlib outputs exported from Databricks, so neither the standalone Spark API nor an App is required. This document is retained only for an optional future live-inference deployment. Start with the Version 5 section in README.md instead.

# Training and connecting the Route + Date Spark MLlib model

This is **a new model** and is intentionally separate from the Phase 3 Random Forest that used airline and scheduled times. The project does not claim the two models have equal performance.

## Prerequisites

- Authorized Databricks access to `workspace.default.dic_phase3_gold_features` and compute that can read it.
- A writable Databricks model artifact storage path (prefer a Unity Catalog Volume with appropriate permissions).
- No need to upload the 3.14 GB Phase 1 CSV or recreate the whole Bronze/Silver/Gold pipeline.

## Step 1 — Train and validate

1. Import `research/notebooks/05_route_date_mllib.ipynb` into a Databricks Python notebook.
2. Set the `MODEL_ROOT` variable at the top to a path that your workspace can write. The included `dbfs:/tmp/...` value is a **demo placeholder**, not a recommended permanent volume.
3. Attach a suitable Spark compute cluster with access to your Gold table and run all cells. Model fitting on millions of rows is a real Spark computation, not an instant browser action.
4. Inspect the displayed **training, validation and test counts**, threshold, precision, recall, F1, ROC AUC and confusion counts. Training is not complete until all notebook cells succeed.
5. Review quality before public use. A result may be weak because location and calendar date alone do not encode airline schedules, weather, or aircraft rotations.
6. The notebook writes three folders under `MODEL_ROOT`: `spark_pipeline`, `route_support`, `metadata`. Preserve the whole folder with its subfolders and file formats.

The dataset is split **chronologically**: historical flights before 2026 are training, Jan–Mar 2026 is validation, and Apr–Jun 2026 is the independent test. The validation-selected threshold is fixed before testing. The training code never uses actual arrival-delay information as a feature.

## Step 2 — Host the service

The site is static. Spark inference requires a **separate** service that can load the saved Spark pipeline and route coverage. `service/main.py` is a reference FastAPI service using a Spark runtime. It **does not contain a model**.

Run it where the model artifact path is accessible (or transfer the artifacts to an appropriate Spark-compatible filesystem with a matching PySpark/Spark version). In that environment, run:

```bash
python -m pip install -r service/requirements.txt
# Install matching PySpark separately only if this is not already a Spark/Databricks runtime.
export FDI_MODEL_ROOT=/path/to/accessible/route_date_v1
export FDI_ALLOWED_ORIGINS=http://localhost:8000
uvicorn service.main:app --host 127.0.0.1 --port 8001
```

Windows PowerShell:

```powershell
$env:FDI_MODEL_ROOT="C:\\path\\to\\route_date_v1"
$env:FDI_ALLOWED_ORIGINS="http://localhost:8000"
python -m uvicorn service.main:app --host 127.0.0.1 --port 8001
```

**Important:** The artifact path must be accessible to the actual Spark runtime; a `dbfs:/...` Databricks path won't become accessible to local Spark automatically. For remote/public deployment, use TLS, allowed-origin configuration, authentication or rate limiting as appropriate. Do not put Databricks tokens or service secrets in the static website.

## Step 3 — Connect the frontend

Edit `assets/js/config.js` and set:

```js
window.FDI_CONFIG = Object.freeze({ apiBaseUrl: "http://localhost:8001" });
```

Serve the static website locally from its project folder:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/predict.html`. With a trained model and working service, `/health` should return `model_ready: true`. Submit a verified origin, destination and date to see the MLlib classification.

### Request

`POST /predict`:

```json
{"origin":"JFK","destination":"LAX","flight_date":"2027-01-15"}
```

### Expected response shape (illustrative fields, **not an actual result**)

```json
{"model_type":"spark_mllib_route_date","model_version":"<trained-model-version>","delayed":true,"threshold":0.30,"training_route_count":2500,"score_calibrated":false,"target":"arrival_delay_ge_15m"}
```

The numbers and classification above are **schema examples only**. No valid model results exist until the training run succeeds.

- **503** = no connected trained model, no prediction.
- **404** = route not sufficiently represented in training, no prediction. This does *not* establish absence of nonstop commercial service.
- **422** = invalid inputs.

## Ten working-export routes and three missing-export candidates

Positive historical **export** pairs: JFK→LAX, LAX→SFO, ORD→LGA, DEN→PHX, ATL→MCO, DFW→LAX, SEA→SFO, BOS→JFK, BUF→JFK, MIA→JFK.

Missing from the truncated top-4,000 export: JFK→LGA, EWR→LGA, BUF→HNL. Do **not** label these as confirmed no-direct-flight routes without a full Silver/Gold route coverage query.

## What Phase 1 data might be useful for

If your Databricks Gold table is no longer available, share a **small labeled sample** instead of the entire 21-million-row source CSV, including at minimum `YEAR`, `MONTH`, `DAY_OF_MONTH`, `DAY_OF_WEEK`, `ORIGIN`, `DEST`, `DISTANCE`, and the true **arrival-delay ≥ 15 minutes** label; also `IS_WEEKEND` if present. Keep training and temporal evaluation periods represented. A sample-trained model is a different experiment and must be identified as such. A true Spark MLlib full-scale model still requires an appropriate Spark runtime.
