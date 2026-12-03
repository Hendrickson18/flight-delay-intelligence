# Modification 10 — Custom prediction

Apply on top of the completed V9 project. The original `assets/js/advanced-rf-data.js` must remain intact. No Databricks retraining or new export is required.

## Modes

Historical (default): choose origin, then only destinations and operating airlines with directional carrier-route training support. Changing a parent selection clears invalid downstream choices. The ten original historical examples select this mode automatically.

Custom: any distinct fitted airports and fitted carrier, with valid date and local scheduled times. A supported combination uses exactly the V9 distance and model. Unseen combinations are labelled experimental, and use, in order:

1. Weighted modal historical distance for the unordered airport pair across observed carriers/directions.
2. Great-circle distance from available airport coordinates (rounded miles).
3. Shortest sum of observed historical route-leg distances in the undirected training network. This proxy is not direct distance and may overestimate substantially. No fake coordinates are generated.

The full coordinate data could not be downloaded during local development. Optionally run `python scripts/build_airport_map.py` on an internet-connected computer to generate the existing coordinate asset. This can alter experimental results, not the original supported predictions. The original 160 Spark reference cases are checked at model startup. Custom accuracy has not been measured; a classification is not a schedule check or calibrated probability.

V2 data files remain archived, but the Predict Delay UI no longer loads or uses them. The Home teaser has been updated; other pages' functionality remains unchanged.

## Inline time entry

Type the hour (1–12) and any minute (00–59), then choose AM or PM. Optional arrows adjust the individual fields. The selected time is shown immediately; historical examples populate both editors. Invalid or incomplete times prevent inference. Canonical 24-hour HH:MM values are passed to the existing model, with separate airport-local times and overnight support. On small screens the time editors occupy separate rows.

## Local verification

Run `python -m http.server 8000` and open `http://localhost:8000/predict.html`. In the historical mode test ATL–RDU DL (2025-10-02 16:32–17:51) and BNA–LAX AA (2024-04-04 07:30–10:05). In custom mode test ABR–ACK NK (2026-12-25 07:05–20:02); with the bundled empty coordinate asset the historical-leg estimate is 1472 miles, score 0.2186, DELAYED, experimental. Other coordinates could change this result.

Local verification covers `tests/test_advanced_form.py`, `tests/smoke.py`, `tests/test_map_alignment.py`, `tests/test_airport_labels.py`, `tests/verify_research.py`, `tests/test_offline_model.py`, and the optional service contract (`python -m pytest -q tests/test_route_date_service.py`). The browser tests use Chromium and locally assembled pages; live deployment is separate.
