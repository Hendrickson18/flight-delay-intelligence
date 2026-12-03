# Flight Delay Intelligence

**Big data analytics, machine learning, and an interactive aviation research dashboard**

University at Buffalo · CSE 587 Data Intensive Computing · 2026 · Modification 10 (development branch; latest published release v9.0.0)

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white) ![Apache Spark](https://img.shields.io/badge/Apache_Spark-E25A1C?logo=apachespark&logoColor=white) ![Databricks](https://img.shields.io/badge/Databricks-FF3621?logo=databricks&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black) ![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)

![Flight Delay Intelligence homepage](docs/screenshots/index.png)

## Overview

Flight delays affect passengers, airline operations, and airport efficiency. Our team investigated when and where delays occur, evaluated machine learning approaches to predicting delays, and scaled the analysis using distributed computing. The result is a six-page interactive research website that makes the findings accessible without requiring visitors to install Python, run Spark, or connect to a database.

Our academic project, *Understanding and Predicting Flight Delays: Causes, Mitigation, and a Comparative Look at US Air Travel (2023–2026)*, uses historical US Bureau of Transportation Statistics (BTS) flight data covering July 2023 through June 2026.

**Live demo:** [Flight Delay Intelligence](https://hendrickson18.github.io/flight-delay-intelligence/) — hosted on GitHub Pages.

**Try the predictor:** [Advanced Flight Delay Prediction](https://hendrickson18.github.io/flight-delay-intelligence/predict.html) · [Source code](https://github.com/Hendrickson18/flight-delay-intelligence)

## Project at a glance

| Measure | Count |
|---|---:|
| Original Phase 1 flight records | 21,076,403 |
| Phase 3 Bronze records | 19,076,201 |
| Phase 3 Silver records | 19,076,194 |
| Phase 3 Gold modeling records | 18,729,374 |
| Airport summaries | 363 |
| Highest-volume historical routes in the Explore export | 4,000 |
| Routes supported by the separate V2 prediction model | 6,558 |
| Precomputed V2 classifications | 550,872 |
| Advanced Random Forest supported directional airline-route combinations | 15,916 |
| Operating airlines supported by the advanced model | 15 |
| Advanced Random Forest decision trees | 10 |
| Encoded features in the advanced model | 771 |
| Spark reference cases included in the advanced export | 160 |
| Historical flight examples in advanced mode | 10 |

These counts describe different datasets and eligibility rules; they are not interchangeable. The raw flight-level dataset is not bundled with the website.

## What the website does

| Page | Features |
|---|---|
| [Home](index.html) | Research overview, dataset statistics, departure-delay trends, and project phases |
| [Explore Data](explore.html) | Hourly and airline comparisons, filtering and sorting, airport statistics, geographic US map, route explorer, and weekly heatmap |
| [Predict Delay](predict.html) | Enter origin, destination, operating airline, flight date, scheduled departure and scheduled arrival to execute the trained Phase 3 Random Forest in the browser; historical and experimental custom modes use the same model |
| [Our Approach](methodology.html) | Three research phases, original research figures, and recorded Databricks notebook results |
| [Models](models.html) | Interactive model comparison, evaluation metrics, SHAP explanation, clustering, and threshold trade-offs |
| [US vs Japan](japan.html) | Literature-based discussion of punctuality, operational practices, and rail alternatives |

Version 9 restores the six-input flight prediction form and connects it to the original trained Phase 3 Random Forest exported from Databricks. Ten historical flight examples populate all six fields. Modification 10 replaces the separate V2 interface with historical and experimental custom Random Forest modes; V2 assets are archived. Version 8 map alignment fixes, single airport dropdowns and research results are preserved.

## Screenshots

### Explore historical flight delays

![Departure delay charts and airline comparison](docs/screenshots/explore.png)

![Interactive airport map and route statistics](docs/screenshots/map.png)

### Predict significant arrival delays

The current predictor uses six inputs and executes the trained Random Forest in the browser. The archived screenshot below shows the earlier V8 interface, no longer offered in Modification 10.

![Version 8 route and date prediction example](docs/screenshots/predict.png)

<details>
<summary>View the research methodology, models, and US–Japan pages</summary>

### Our Approach

![Research phases](docs/screenshots/methodology.png)

### Models

![Machine learning model lab](docs/screenshots/models.png)

### US vs Japan

![Comparative aviation research](docs/screenshots/japan.png)

</details>

## Technology stack

| Technology | Purpose |
|---|---|
| Python, Pandas | Data preparation, cleaning, and exploratory analysis |
| scikit-learn, XGBoost, SHAP | Traditional ML experiments, model evaluation, and explainability |
| Databricks, PySpark, Apache Spark | Distributed data processing and large-scale analysis |
| Delta Lake, Spark SQL | Managed analytical tables and data aggregation |
| Spark MLlib | Distributed classification and clustering, including the trained Phase 3 Random Forest and the separate V2 Logistic Regression model |
| HTML5, CSS3, JavaScript, SVG | Responsive interface, charts, geographic map, browser-side Random Forest inference |
| JSON, JavaScript data assets | Transfer research aggregates, precomputed V2 classifications, fitted feature mappings and Random Forest decision trees into the static website |
| FastAPI | Optional reference inference service; not required by the current website |
| Playwright, Chromium | Browser automation and regression checks |

The website uses no frontend framework, npm build, or mandatory external charting library. Optional online map coordinate enrichment is separate from the offline research data.

## Research methodology

### Phase 1 — Explore and understand

We processed historical BTS records in chunks using Python and Pandas, cleaned the data, engineered time-related features, and studied delay distributions, airport differences, airlines, and departure times. Class imbalance and the long tail of severe delays informed the subsequent modeling experiments.

### Phase 2 — Build and predict

On a sample of approximately 300,000 flights, we compared Logistic Regression, Random Forest, and XGBoost classifiers. Ridge Regression explored delay duration, K-Means examined operational groupings, and SHAP helped explain XGBoost feature contributions. A hypothetical threshold-cost analysis illustrated the trade-off between missed delays and false alerts; it did not measure realized airline savings.

### Phase 3 — Scale with Databricks

We used PySpark, Delta Lake, and Spark MLlib to process millions of records and evaluate distributed models. The intended Medallion architecture has three layers:

| Layer | Databricks table (under `workspace.default`) | Purpose |
|---|---|---|
| Bronze | `dic_phase3_bronze` | Preserve the imported dataset, 19,076,201 rows |
| Silver | `dic_phase3_silver` | Clean and standardize records, 19,076,194 rows |
| Gold | `dic_phase3_gold_features` | Prepare eligible model features and labels, 18,729,374 rows |

Gold also contains separate carrier and departure-hour summaries. In the recorded notebook executions, Bronze and Silver independently read the imported source, while Gold reads Silver. The conceptual Medallion flow therefore describes the architecture rather than claiming every recorded notebook was executed as a strictly sequential pipeline.

## Architecture and database integration

```mermaid
flowchart TD
    A[BTS historical flight data] --> B[Phase 1: Python and Pandas]
    B --> C[Phase 2: Traditional ML research]
    B --> D[Phase 3: Imported data in Databricks]
    D --> E[Bronze Delta table]
    D --> F[Silver Delta table]
    F --> G[Gold model features and summaries]
    F --> H[Airport, route and heatmap exports]
    G --> I[Phase 3 MLlib experiments]
    I --> O[Saved Random Forest and fitted preprocessing]
    O --> P[One-time model export and Spark parity checks]
    G --> P
    P --> Q[Exported trees, feature mappings and route support]
    Q --> M
    G --> J[Separate V2 route/date MLlib model]
    G --> K[Carrier and hourly exports]
    J --> L[Precomputed classifications]
    H --> M[Static JavaScript and JSON assets]
    K --> M
    L --> R[Archived V2 research assets]
    M --> N[Six-page browser dashboard]
```

**There is no live database connection in the deployed website.** Databricks performs the large-scale analytical work, model training and one-time exports. The browser consumes exported aggregates, executes the fitted Phase 3 Random Forest in JavaScript; V2 classifications are retained as research artifacts only. The website does not require an active Databricks cluster, a Python inference server or database credentials.

For V9, the saved `random_forest_improved` model and `rf_preprocessing_improved` pipeline were exported together with historical carrier-route support and modal distances derived from the Gold modeling data. The export includes 160 Spark reference cases used to verify the browser feature vectors and scores before enabling advanced inference.

- Silver aggregate export: [`scripts/export_databricks_aggregates.py`](scripts/export_databricks_aggregates.py).
- Verified research summaries: [`assets/data/research.json`](assets/data/research.json) and [`assets/data/extra-data.json`](assets/data/extra-data.json).
- Advanced model export: [`research/notebooks/export_advanced_rf.py`](research/notebooks/export_advanced_rf.py), [`assets/js/advanced-rf-data.js`](assets/js/advanced-rf-data.js) and [`assets/js/advanced-rf.js`](assets/js/advanced-rf.js). See [`V9_ADVANCED_MODEL_SETUP.md`](V9_ADVANCED_MODEL_SETUP.md) for reproduction and verification instructions.
- V2 model export and packing: [`research/exports/`](research/exports/) and [`scripts/pack_mllib_export.py`](scripts/pack_mllib_export.py).
- Optional service: [`service/main.py`](service/main.py) and [`ROUTE_DATE_MODEL_SETUP.md`](ROUTE_DATE_MODEL_SETUP.md). A live API would require separate deployment, model artifacts, and a matching Spark environment.

## Machine learning results

Recorded test metrics from the original research and the separate V2 export. The tuned Phase 3 Random Forest is the advanced V9 website predictor:

| Experiment | Classifier | Precision | Recall | F1 | ROC AUC |
|---|---|---:|---:|---:|---:|
| Phase 2 | Logistic Regression | 32.5% | 65.5% | 0.434 | 0.670 |
| Phase 2 | Random Forest | 34.6% | 61.9% | 0.444 | 0.684 |
| Phase 2 | XGBoost | 34.7% | 62.7% | 0.447 | 0.687 |
| Phase 3 | Logistic Regression | 54.43% | 0.18% | 0.0036 | 0.6595 |
| Phase 3 | Tuned Random Forest | 27.7% | 70.4% | 0.3976 | 0.6397 |
| V2 website predictor | Spark Logistic Regression | 25.73% | 74.49% | 0.3825 | 0.5914 |

Precision measures the share of positive predictions that are actual delays; recall measures the share of actual delays detected. The tuned Phase 3 Random Forest uses a threshold of 0.20; the separate V2 model uses 0.21. The lower precision means many delay alerts are false positives. These experiments used different datasets, feature sets and evaluation setups, so the results are not a controlled head-to-head comparison.

### How the prediction feature works

#### Historical and custom modes: Phase 3 Random Forest

1. Select origin airport, destination airport, operating airline, flight date, scheduled departure and scheduled arrival. The ten historical example buttons automatically fill all six fields. Type the hour and exact minute directly, choose AM or PM, or use the optional adjustment arrows. No time-selection popup is required.
2. Historical mode filters destination and airline choices to observed directional carrier-route combinations. Custom mode permits any distinct fitted airport codes and fitted airline. Both use the original carrier-route modal distance when available.
3. The date supplies year, month, day of month, ISO weekday and weekend indicator. Departure and arrival are independently converted to minutes since local midnight at their respective airports.
4. The fitted category mappings and numeric features produce the original 771-element feature vector. The browser traverses all ten trained decision trees and averages their leaf class scores.
5. A score of 0.20 or above is classified as **DELAYED**; a score below 0.20 is classified as **NOT DELAYED**. The target is arrival delay of at least 15 minutes.
6. The interface displays the predicted class, uncalibrated score, threshold, historical distance and training observation count. Unseen combinations in custom mode are explicitly marked experimental, with zero carrier-route observations and the distance source displayed.

The browser executes the exported trained model directly; it does not merely look up precomputed six-input predictions. The 160 included Spark reference cases were matched in local numerical verification. This establishes implementation parity on those cases, not new predictive accuracy or calibration.

#### Custom distance selection

For an unseen carrier-route combination, the browser first uses the weighted modal distance across observed carriers and directions for the airport pair, if present. Otherwise it uses great-circle distance when both airport coordinates are available. The bundled coordinate asset is incomplete; for the remaining pairs it uses the shortest sum of historical route-leg distances through the training network. This is a proxy, not direct geographic distance, and may substantially overestimate distance. Run `python scripts/build_airport_map.py` with internet access to enrich the coordinate asset (optional). No custom-flight accuracy claim is made, and the original model has not been retrained. See [Modification 10 notes](V10_CUSTOM_PREDICTION.md).

#### Example predictions

The following historical inputs were used to verify both classification outcomes in the updated interface. Times are local to the respective airports.

| Origin | Destination | Airline | Date | Departure | Arrival | Model score | Predicted class |
|---|---|---|---|---|---|---:|---|
| BNA | LAX | AA | 2024-04-04 | 07:30 | 10:05 | 0.1488 | NOT DELAYED |
| ATL | RDU | DL | 2025-10-02 | 16:32 | 17:51 | 0.2552 | DELAYED |

These are model classifications, not confirmed historical outcomes or calibrated probabilities.

#### Archived route-and-date model (V2)

The former V2 interface is removed. Its precomputed classifications remain in `assets/js/route-date-v2.js` for reproducibility.

The 550,872 classifications cover 6,558 training-supported routes × 12 months × 7 weekdays. They were generated by the separate V2 MLlib Logistic Regression model, not the Phase 3 Random Forest. Dates with the same month and weekday for a given route return the same V2 classification. The archived V2 model is distinct from the active Random Forest.

## Run locally

Prerequisites: Git, a modern browser, and optionally Python 3 for the local server.

```bash
git clone https://github.com/Hendrickson18/flight-delay-intelligence.git
cd flight-delay-intelligence
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Alternatively, open `index.html` directly from the downloaded folder. No npm installation, API keys, or Databricks account is required to run the website or either prediction mode using the bundled exports.

The project is hosted on [GitHub Pages](https://hendrickson18.github.io/flight-delay-intelligence/) from the repository root on `main`, with `index.html` as the entry point. Vercel or Netlify can also serve the static frontend; the optional Python service requires separate hosting.

## Project structure

```text
flight-delay-intelligence/
├── index.html                  # Home
├── explore.html                # Interactive data analysis
├── predict.html                # Historical and custom six-input prediction
├── methodology.html            # Research phases
├── models.html                 # Model comparisons
├── japan.html                  # Comparative research
├── assets/
│   ├── css/                    # Shared styling
│   ├── js/                     # UI, map, data and prediction logic
│   │   ├── advanced-rf.js       # Browser Random Forest inference
│   │   ├── advanced-rf-data.js  # Exported trained model and mappings
│   │   └── route-date-v2.js     # Original precomputed classifications
│   ├── data/                   # JSON research exports
│   └── img/                    # Map, imagery and research figures
├── research/                   # Reports, notebooks and model export
├── scripts/                    # Data export and packing tools
├── service/                    # Optional Python/Spark inference API
├── tests/                      # Data and browser checks
├── docs/screenshots/           # Website previews
├── V9_ADVANCED_MODEL_SETUP.md   # Model export and integration guide
├── CHANGELOG.md                # Development history
└── README.md
```

## Testing

Run the data validation checks from the project root:

```bash
python tests/verify_research.py
python tests/test_airport_labels.py
```

Browser tests additionally require Playwright and Chromium:

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/smoke.py
python tests/test_offline_model.py
python tests/test_map_alignment.py
python tests/test_advanced_form.py
```

The advanced export contains 160 Spark reference cases, which matched the browser feature vectors and scores in local verification. Both prediction outcomes were also checked through the V9 interface. Modification 10 local Chromium tests cover all six pages, desktop and mobile prediction forms, all 60 minutes, noon and midnight, invalid times, ten historical examples, an unseen combination, and map alignment at four viewport sizes. Research data, all 363 airport labels, the archived 550,872 V2 classifications, and the optional service contract were also checked. Full deployed-site verification is separate.

Some included scripts explicitly reference `/usr/bin/chromium`, the Linux test environment used during development. On Windows or other environments, adjust the executable path in a local test copy or configure Playwright to use its installed Chromium. The website itself does not require these test dependencies.

## Limitations and future scope

- Explore Data primarily measures **departure delays** of at least 15 minutes (`DEP_DEL15`); the predictor targets **arrival delays** of at least 15 minutes (`ARR_DEL15`).
- Both Random Forest modes are research estimates, not real-time flight forecasts. Neither uses flight numbers, live weather or live flight status. Unseen carrier-route combinations have no established predictive accuracy.
- The advanced score is uncalibrated and should not be interpreted as a percentage probability of delay. Its threshold of 0.20 is a model decision rule, not a guarantee of a flight outcome.
- Advanced mode estimates distance from historical training records and accepts independent local clock times, including overnight flights. It does not validate actual schedules, time-zone-adjusted duration or arrival-day offsets.
- Missing route support is not evidence that a nonstop service does not exist. The Explore export is truncated to 4,000 historical routes and differs from both V2 route coverage and the advanced directional airline-route coverage. A supported combination may have few historical observations.
- All 363 airport summaries are selectable, but the contiguous-US map does not guarantee verified coordinates for every airport.
- The Japan page is a literature-based discussion, not a matched international experiment.
- Future work could incorporate additional pre-departure features, better calibration and temporal evaluation, broader verified geocoding, and separately hosted live inference.

## Research evidence and sources

- [US Bureau of Transportation Statistics — Airline On-Time Performance](https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FGJ&QO_fu146_anzr=b0-gvzr)
- [Research evidence and figure provenance](research/EVIDENCE_MANIFEST.md)
- [Phase 1 research report](research/phase1-report.pdf)
- [Phase 2 research figures](research/phase2-figures.pdf)
- [Phase 3 notebook exports and V2 training reference](research/notebooks/)
- [Advanced Random Forest export and verification guide](V9_ADVANCED_MODEL_SETUP.md)
- [Version history](CHANGELOG.md)

The recorded research outputs are preserved for traceability. Reproducing the entire Databricks pipeline requires the original source data and a configured workspace. The included V2 training reference should not be mistaken for an independently verified executed training notebook.

## Project Contributors

This project was developed collaboratively by graduate students at the University at Buffalo as part of the CSE 587 Data Intensive Computing course.

| Name | GitHub Profile |
|---|---|
| Chinmay Sadanand Jambhale | [@Hendrickson18](https://github.com/Hendrickson18) |
| Aashima Kathuria | [@kathuria07](https://github.com/kathuria07) |
| Kiana Williams | [@sudokw](https://github.com/sudokw) |

All three team members receive equal credit for the research, development, and completion of this project.

### Team Collaboration

This project represents a collaborative effort across data
analysis, machine learning, distributed computing, research,
and interactive web development. All team members worked
together toward the successful completion of Flight Delay
Intelligence as part of the CSE 587 Data Intensive Computing
course at the University at Buffalo.

## Publication and licensing

Academic research showcase. No open-source license has been selected. Third-party data, imagery, and research materials remain subject to their respective terms. Public redistribution of the bundled research materials requires appropriate permissions.
