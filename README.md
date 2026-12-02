## Project Contributors

This project was developed collaboratively by graduate students
at the University at Buffalo as part of the Data Intensive
Computing (DIC) course.

| Name | GitHub Profile |
|------|----------------|
| Chinmay Sadanand Jambhale | [@Hendrickson18](https://github.com/Hendrickson18) |
| Aashima Kathuria | [@kathuria07](https://github.com/kathuria07) |
| Kiana Williams | [@sudokw](https://github.com/sudokw) |

All three team members receive equal credit for the
research, development, and completion of this project.

> **Version 8 (current):** Fixed the map alignment and viewport jump when selecting airports, changing routes, and using zoom. Explore Data and Predict Delay now retain only the original airport dropdowns. The map supports panning in both directions at higher zoom levels. All research data, model outputs, and existing page features are preserved.

> **Version 7 upgrade:** The approved usability and research-presentation changes are implemented. See [`V7_UPGRADE_SUMMARY.md`](V7_UPGRADE_SUMMARY.md). This build retains all V6 research outputs and V2 MLlib classifications. The map supports online coordinate enrichment; the optional local geodata-builder enables a fully offline extended airport map without inventing coordinates.

> **Version 6 usability update:** All 363 Silver-dataset airport codes now display a city/service-area name (e.g. `ECP · Panama City, FL`) in the Predict Delay dropdowns and Explore Data airport/route pickers. The ML results and all six website pages remain unchanged. See `research/AIRPORT_LABELS.md` for details.

# Flight Delay Intelligence · ZIP 2 Research Upgrade

**Complete six-page research website**, based on the University at Buffalo CSE 587 project **Understanding and Predicting Flight Delays: Causes, Mitigation, and a Comparative Look at US Air Travel (2023–2026)**.

> Design: minimalist aviation platform with dark blue gradients, cinematic aircraft imagery, cyan accents, interactive panels, accessibility support, and responsive mobile layouts.

## Quick start (no coding experience necessary)

1. Unzip `flight-delay-intelligence.zip`.
2. Open `index.html` in a modern browser. All six pages and the included flight data work locally without installation or accounts.
3. To view it through a local web server, from this folder run:

   ```bash
   python -m http.server 8000
   ```

   Then visit `http://localhost:8000`.

The site is **static and dependency-free**: plain HTML, CSS, and JavaScript. This lightweight release intentionally avoids an npm/Next.js build, large client-side charting libraries, and a live backend, keeping deployment simple and browser CPU/memory usage low. The earlier proposal was a Next.js stack, but these zero-runtime-dependency pages are easier to run immediately, test offline, and deploy for a showcase. The new route/date predictor UI can call a separate, optional Python/Spark API; no server is required until the model is trained.

## Pages and what is functional

| File | Page | Available interactions |
| --- | --- | --- |
| `index.html` | Home | Hero, real metrics, departure-delay charts, interactive research phases, links |
| `explore.html` | Explore Data | Verified hourly chart, 15-airline comparison, real airline filter, sort by rate or volume, advanced-filter explanation, geographic contiguous-US map, searchable real airport statistics and route summaries, 28-cell, four-period grouped weekly heatmap |
| `predict.html` | Predict Delay | Origin + destination + date, 10 verified-export route examples, 3 missing-export examples, Spark service status and no-fake-prediction state |
| `methodology.html` | Our Approach | Phase 1–3 expandable research timeline, six original report figures, downloadable Phase 3 executed notebooks and recorded verification outputs |
| `models.html` | Models | Phase tabs, classifier selection, comparative charts, metrics, original Phase 2 ROC/cost/duration figures, clustering and explainability |
| `japan.html` | US vs Japan | Thematic research comparisons, operational ideas, linked primary/external sources |

## Data accuracy

The website directly embeds **24 verified departure-hour rows** and **15 verified airline summary rows** from the `03_gold_layer.ipynb` notebook. These Gold summaries measure **departure delays** using `DEP_DEL15` (15 or more minutes). The Phase 3 ML label measures **arrival delays** using `ARR_DEL15`. The site keeps those two distinct:

- Original Phase 1 source: **21,076,403 flights**.
- Phase 3 Bronze table: **19,076,201 rows**.
- Phase 3 Silver table: **19,076,194 rows**.
- Phase 3 Gold model features: **18,729,374 rows**, including **4,065,260 significant arrival delays**.
- Gold airline and hourly departure summaries: **18,779,894 eligible departures**, including **4,050,075 significant departure delays**.
- Phase 3 tuned Random Forest: **recall 70.4%**, **precision 27.7%**, **F1 0.3976**, **ROC AUC 0.6397**, **threshold 0.20**.

These totals are drawn from different eligibility rules. **Do not divide one table's counts by another table's denominator.** In particular, the Gold modeling record count is not the Random Forest training sample count. The model was trained on a smaller sample of its training portion, and evaluated on its test partition.

Primary source: [US BTS Airline On-Time Performance](https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FGJ&QO_fu146_anzr=b0-gvzr).

## Verified Databricks airport / route / heatmap export now integrated

The optional export has been supplied as `website_exports.zip` and verified against the existing flight totals. The site now ships with **363 origin-airport summaries**, **4,000 highest-volume origin-to-destination routes**, and **168 day-of-week × hour summary cells** (displayed as all 168 original hourly heatmap cells). These are drawn from `workspace.default.dic_phase3_silver`, not from live APIs.

- Origin-airport details show eligible and delayed **departures**, plus a separately labeled **arrival-delay rate among flights originating at that airport** (not flights arriving at the airport).
- Airport rankings sort by volume or departure-delay rate, limited to airports with **10,000+ eligible departures** so the largest rates are not dominated by tiny samples. All 363 airports can be selected from the dropdown; the contiguous-USA outline is geographically accurate, and 12 reference airport codes use coordinate pairs already present in ZIP 2. The other airports are not plotted without verified geocoding. The map does not include Alaska or Hawaii, but their airport records remain searchable.
- Route metrics apply to **departure delays**, and cover the exported **top 4,000 routes by flight volume** among routes with at least 50 flights. Missing routes are labeled *not included in export*, never zero delays. Map flight paths are not real flight tracks.
- Heatmap displays all 168 day-hour groups, with rates based on the exact eligible and delayed departure counts, accessible keyboard focus, a visual legend, and precise hover values.
- `assets/js/extra-data.js` is loaded **only on the Explore Data page**, and `assets/data/extra-data.json` is a human-readable equivalent. Both are aggregate-only files; they contain no individual flight records.

**Still not available:** combined year × airline × origin × weekday filtering, airport geographic markers for the remaining non-geocoded airports, live flight status, and a deployed prediction model. These require additional grouped datasets / coordinates / authenticated model serving; the application does not invent results. Selecting an airline filters the airline summary only and does not incorrectly modify unrelated hourly or airport aggregations.

To regenerate the export in future, run `scripts/export_databricks_aggregates.py` with authorized Databricks access, replace the two extra-data assets, verify totals, and redeploy.

## What's new in this upgrade

This package is based **directly on `flight-delay-intelligence-updated.zip` (ZIP 2)**. All six routes, real airline/airport/route export data, and the no-fake-prediction behavior remain.

- **Our Approach / Phase 1:** Four pixel-preserving original plots from `research/phase1-report.pdf` (figures 2, 4, 7, 10).
- **Our Approach / Phase 2:** Original SHAP and K-Means plot figures (figures 10 and 2 of `research/phase2-figures.pdf`). Classifier comparison charts are intentionally **not** duplicated here.
- **Our Approach / Phase 3:** Verified Bronze/Silver/Gold row counts and precisely transcribed outputs from included `.ipynb` notebook exports. MLlib remains a separate modeling stage.
- **Models:** Three original Phase 2 figures (ROC curves, cost threshold scenario and actual-versus-predicted delay minutes) alongside verified comparison metrics. SHAP has a link to the figure in Methodology.
- **Explore Data:** Actual contiguous-US outline and state borders (not schematic), twelve known reference airport pins, 363 searchable airport summaries, and the **grouped 28-cell** Silver day-hour heatmap. Other airport pins are not fabricated.
- **Speed:** The large Silver data script is excluded from the five pages that do not use it. Full-resolution research images load only upon request.

All figure IDs, source page numbers and original file names are documented in [`research/EVIDENCE_MANIFEST.md`](research/EVIDENCE_MANIFEST.md). The original reports and executed notebooks have been included for validation; review them before posting to a public GitHub repository.

## Route-and-date MLlib model (Version 5; genuine precomputed V2 outputs)

The Predict Delay page now asks for **Origin + Destination + Flight Date**. Airline and scheduled times were removed by design. It does not reuse the existing Phase 3 Random Forest; that model requires features the simplified form no longer supplies. **The V2 model has already been trained in Databricks; the Predict page now uses the exported MLlib binary classifications without an API.**

- Databricks notebook: `research/notebooks/05_route_date_mllib.ipynb`.
- Training source copy: `research/notebooks/route_date_train_source.py`.
- Inference API: `service/main.py` (FastAPI + a matching Spark runtime).
- Public API base setting: `assets/js/config.js` (only a URL; never put credentials in frontend code).
- Detailed instructions: [`ROUTE_DATE_MODEL_SETUP.md`](ROUTE_DATE_MODEL_SETUP.md).

The notebook reads the 18,729,374-row **Gold** table and trains a dedicated Spark MLlib Logistic Regression on origin, destination, month, day-of-week, weekend status and route distance. Route distance is derived from observed route records in training rather than entered by the visitor. A chronological split reserves Jan–Mar 2026 for validation and Apr–Jun 2026 for final test. It chooses a threshold on validation and reports independent precision, recall, F1, accuracy, and ROC AUC on the untouched test data.

**Why Logistic Regression instead of the older Random Forest?** This is a new task with a different, sparse feature space; Logistic Regression is fast, inspectable, and a sensible baseline for the 18M-row Gold table. It is an actual Spark MLlib algorithm, but must be evaluated before concluding its classifications are useful. The original Phase 3 Random Forest metrics are **not** the new model's metrics.

**The 10 sample route pairs** are present in the exported top-4,000 historical *departure* routes. Their inclusion does not guarantee new model support until verified against the training data. **The 3 missing-export examples** are absent from that truncated export, which does not prove nonstop flights never existed. The API checks route coverage from full model-training data and returns an unavailable state when unsupported; it never guesses a direct-flight status.

The service returns only a classification, not a fabricated or uncalibrated risk percentage. No model means HTTP 503 and no prediction shown. A calibrated risk percentage would require a separate calibration/evaluation step.

## Technical notes: performance and accessibility

- No framework/hydration or external CDN required to view the site; **zero runtime packages**.
- Every page loads only compact Gold summaries. The ~292 KB Silver aggregate JS is requested only by Explore Data. That page indexes airport/route/hour records in **O(A + R + H)** time and memory, supports **O(1)** airport and route lookups, and aggregates the weekly heatmap in **O(H)** and renders 28 grouped cells. Sorting airport rankings costs **O(A log A)**. Hourly and airline charts operate on 24 and 15 rows, respectively. No flight-level data is loaded into the browser.
- Original report charts are pixel-preserving extractions, displayed initially as compressed, lazy-loading WebP thumbnails. A full-resolution PNG is loaded only after the visitor opens the image viewer. The hero aircraft uses a small local WebP from the approved design illustration.
- Semantic landmarks, keyboard-operable controls, informative tooltips, visible focus, meaningful `aria-expanded` / `aria-selected`, and reduced-motion support.
- Content and numeric results remain available without calling external APIs.
- The static website stores no personal information. If an API URL is configured, origin, destination and date are sent to that configured prediction service on submission; without it, no data is sent.

## Files

```
index.html                 Homepage
explore.html               Interactive data dashboard
predict.html               Predictor interface and metrics
methodology.html           Research timeline
models.html                Interactive model lab
japan.html                 US vs Japan research
assets/css/styles.css      Shared design system and responsive layout
assets/js/app.js           Shared components and page interactions
assets/js/data.js          Compact verified notebook summaries
assets/js/extra-data.js    Verified Databricks aggregate export (363 airports, 4,000 routes, 168 heatmap cells)
assets/data/research.json  Validated Gold research data
assets/data/extra-data.json Human-readable Silver aggregate export
assets/img/                Aircraft WebP, favicon, accurate geographic map SVG, report figure thumbnails and originals
research/                   Phase 1/2 source PDFs, original executed Phase 3 notebooks, provenance manifest
scripts/                   Databricks aggregate exporter
CODING_HANDOFF.md          Engineering handoff for Codex or another code assistant
tests/                     Smoke tests and visual previews
vercel.json                Static hosting headers
```

## Deployment

- **Vercel:** Import the folder as a static project (framework preset **Other** and no build command), or connect it to a GitHub repository. `index.html` is the homepage and the other pages use `.html` links.
- **Netlify / GitHub Pages:** Publish the folder contents directly. No environment variables are needed for the website-only showcase.
- **Custom host:** Serve the folder via HTTPS and default `/` to `index.html`.

## Validation

Browser smoke tests use Playwright and Chromium (only needed for testing, not for visitors):

```bash
python tests/smoke.py
```

The test suite checks all six pages, interactive charts, filtering, form validation, responsive mobile overflow, and navigation. It generates `.png` previews in `tests/`.

## Project team

Aashima Kathuria · Chinmay Jambhale · Kiana Williams  
University at Buffalo · CSE 587 Data Intensive Computing · 2026

This is a research showcase. The Japanese source discussion is **external literature**, not an experimentally matched national comparison. Operational recommendations are hypotheses for future investigation, not experimentally proven improvements.


## Version 5 — precomputed, genuine MLlib V2 classifications

The V2 Spark Logistic Regression pipeline was trained by the project team in Databricks on the Phase 3 Gold table. Test metrics: ROC AUC 0.591353; precision 0.257305; recall 0.744881; accuracy 0.460117; F1 0.382487; selected threshold 0.21. Scores are **not calibrated** and the website shows no probability. V2 is a new, separate experiment; it must not be confused with the original Phase 3 RF model.

The **Predict Delay** page now includes 550,872 authentic binary classifications for 6,558 training-supported routes across 12 months × 7 ISO weekdays. These are precomputed outputs, **not** a Spark model executed per click. It performs a constant-time lookup in `assets/js/route-date-v2.js`. Supported routes are based on the new V2 training data; absence only means unsupported by this model, not that direct flights never exist.

To audit or regenerate this packed browser asset, use `scripts/pack_mllib_export.py` and `research/exports/route-date-v2-databricks-export.json.gz`, the exact compressed Databricks export supplied by the user. Stored source compressed-archive SHA256: `c87a713b0b3a8523906862c3759ce088a2658af21c3ec3d8d12ca50b6b6b2aa8`. The full 6 MB original export is included for provenance, but is **not downloaded by the browser**.

The model depends only on the selected origin, destination, month and weekday (with a distance median based on training routes): any two dates with the same month and weekday produce identical classifications. It does not include the flight's year, actual flight day-of-month, airline, departure time, real-time weather, flight number, or flight status. Use it as experimental research evidence, **not** for operational flight decisions.

The existing `service/` reference API is retained as an optional future integration; no service or internet connection is needed to use the current precomputed website. To run, double-click `index.html` or serve the extracted project via `python -m http.server 8000`.
