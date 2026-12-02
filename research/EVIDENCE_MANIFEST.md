# Research evidence provenance

The upgraded website includes **original source research figures** and **actual executed notebook outputs**, not generated substitutes. Graph thumbnail images are visually losslessly extracted from PDF embedded figures then converted to compact WebP only for preview. The matching full-sized PNG retains the pixel content of the embedded report image.

## Phase 1 — source: `phase1-report.pdf` (original `Report.pdf`)

| Website figure basename | Original report page | Figure | Subject |
| --- | ---: | ---: | --- |
| `phase1-delay-distribution` | 4 | 2 | Departure delay distribution |
| `phase1-class-imbalance` | 4 | 4 | Delayed vs on-time flights |
| `phase1-hourly-delay` | 5 | 7 | Average delay by hour |
| `phase1-airport-comparison` | 5 | 10 | Delay percentage across ten airports |

These figures are historical EDA figures from Phase 1. They should not be confused with Phase 3 full-dataset departure summaries or Phase 3 arrival-delay modeling data.

## Phase 2 — source: `phase2-figures.pdf` (original `Phase2_Addition_With_Figures.pdf`)

| Figure basename | Source page | Figure | Placement |
| --- | ---: | ---: | --- |
| `phase2-shap` | 6 | 10 | Methodology Phase 2 |
| `phase2-clusters` | 2 | 2 | Methodology Phase 2 |
| `phase2-roc` | 5 | 7 | Models |
| `phase2-cost` | 7 | 11 | Models |
| `phase2-duration` | 2 | 1 | Models |

The scenario cost plot is a hypothetical assumed-cost exercise; it is not measured airline savings. Phase 2 and Phase 3 models were evaluated under different experimental conditions.

## Phase 3 — original executed Databricks notebook exports

- `notebooks/phase3-bronze.ipynb` = `01_bronze_layer.ipynb`, validation cell: source and Bronze each **19,076,201** records, 33 columns, same schema and row count, Delta format.
- `notebooks/phase3-silver.ipynb` = `02_silver_layer(1).ipynb`, final saving/verification cell: **19,076,194** records, 33 columns, Delta format; duplicate removal, malformed-year exclusions, midnight-hour normalization documented.
- `notebooks/phase3-gold.ipynb` = `03_gold_layer.ipynb`, Gold modeling table verification cell: **18,729,374** records, 12 columns.
- `notebooks/phase3-mllib.ipynb` = `04_mllib_models(1).ipynb`, final evaluation cells: Logistic Regression **0.18% recall**, tuned Random Forest **70.4% recall**, **27.7% precision**, threshold **0.20**, K-Means silhouette **0.297**. Inference API remains unconnected.

Output cards on Methodology reproduce the **stored executed cell text**, not an independent execution or a screenshot. No notebooks have been run again to regenerate these numbers. Original Bronze and Silver notebook executions loaded the imported source independently; Bronze → Silver → Gold describes the intended Medallion architecture, not the exact upstream dependency of that run.

## Map boundary provenance

The offline SVG `assets/img/us-contiguous-geographic.svg` was generated from a Natural Earth low-resolution US country polygon supplied with the installed Python geopandas/pyogrio test fixtures, plus state boundary linework provided in the installed Basemap geographic data. It covers the **contiguous United States only**. The twelve airport marker coordinates were already present in ZIP 2 source. The 363 airport statistics and 4,000 routes are independently verified Silver export aggregates. **The 363 records are searchable; not all 363 airports are geocoded/pinned.** The map is not a live traffic map.

Natural Earth data is public domain. The Basemap reference boundary data is used solely for an offline academic display; consult upstream licenses for further commercial redistribution.

## Source provenance and measurement limits

- Source aviation records: [US Bureau of Transportation Statistics](https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FGJ&QO_fu146_anzr=b0-gvzr).
- Phase 1 report EDA and Phase 2 sampled ML results are **different datasets and analyses** than Phase 3 Gold arrival-delay modeling.
- Phase 3 Gold carrier/hour data and exported Silver airport/route/weekly data measure **departure** delays at least 15 minutes; Phase 3 ML classification targets **arrival** delays at least 15 minutes.
- Source documents are included to support verification. Before pushing to public GitHub, confirm that every team member approves publication of reports and notebooks.
