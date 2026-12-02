# Flight Delay Intelligence · Version 7 improvement summary

This release is derived directly from Version 6 and implements the coordinated improvement list approved for **Our Approach**, **Explore Data**, **Models** and **US vs Japan**. The original research figures, six pages, historical aggregates and the 550,872 genuine precomputed Spark MLlib V2 route/calendar classifications were not altered.

## Our Approach

- The three expandable research phases **start closed** on ordinary page navigation. An explicit deep link such as `methodology.html?phase=2` still opens the requested phase.
- Only one phase can be open at a time; clicking an open phase closes it.
- Switching phases preserves the clicked header's vertical screen position, even when a long preceding section collapses. Accordion headers retain keyboard operation and `aria-expanded` state.

## Explore Data

- Airline sorting names now explain exactly what is ranked; the chart defines delay rate versus eligible flight volume.
- **Flight Volume by Departure Hour** uses the verified 24-hour Gold Layer counts, stacked beneath the existing hourly departure-delay-rate line chart. The left and right column layout no longer leaves a large empty card.
- The weekly heatmap groups 168 validated Silver weekday×hour aggregates into **28 day×period combinations**. Periods: 00–05 (early morning), 06–11 (morning), 12–17 (afternoon), 18–23 (evening). Each cell computes `sum(delayed) / sum(eligible)`, never the unweighted mean of percentages. Tooltips expose the summed counts. Three data-derived insights summarize the highest-risk cell, lowest-risk cell and busiest daypart.
- Airport names remain present for **all 363 codes** on Explore and Predict. New search boxes match code or city in addition to the ordinary browse dropdowns.
- The geographic map includes manual zoom, hover/focus summaries, clickable pins and origin-specific high-volume route shortcuts. Route links display source export counts and delayed-departure rates.
- **Geolocation qualification:** The ZIP includes the twelve coordinates already verified in the earlier release; it does **not** invent the other positions. While online, the Explore page can supplement pins from a public CC0 scheduled-airport coordinate directory. This source may not contain every small airport. For a fully offline pin asset, run `python scripts/build_airport_map.py` **on a machine with internet access**. It checks both the scheduled-airport directory and OurAirports public-domain CSV, matches only the project's 363 airport codes and generates a small local JavaScript file. Until such a build is performed, the offline map continues to show its verified subset; **all 363 airport statistics and names remain searchable**. Airport coordinates are non-navigational reference data.

## Models

- The Phase 2 cost-experiment warning-style alert is replaced by three clear metric cards: $1,113 assumed missed-delay cost, $250 assumed false-alert cost, and 0.43 scenario-selected threshold.
- A subtle methodology statement retains the critical distinction that no airline savings were measured or proven.

## US vs Japan

- Retains the three existing tabs: **Punctuality**, **Operations**, **Rail alternatives**.
- Adds interactive 2024/2025 annual on-time airline comparison charts (Delta, ANA and JAL) sourced to Cirium's respective year-specific reports.
- Retains explicit provenance separation: BTS flight-level US research vs. external published Japanese/US airline benchmarks. Selected-airline percentages are not national performance rates.
- Adds a documented operations research hypothesis and a rail story with externally verified JR Central travel time / maximum speed. The rail artwork is a self-authored stylized vector/CSS illustration, not a copied or third-party image.
- Includes direct external source links and limitations. No live external data feed is required for the comparison numbers.

## Model & dataset integrity

- Original Gold summaries and Silver airport, route and 168-cell hourly aggregates are **unchanged**.
- Saved V2 MLlib prediction bits and all 13 example route pairs are **unchanged**. These are precomputed binary classifications, not live Databricks inference or calibrated probabilities.
- The new model remains experimental (V2 test ROC AUC ~0.591, precision ~25.7%).
- No extra tabs, no new page-level frameworks or npm dependencies.

## Complexity & offline behavior

- The 24-hour volume chart is O(24) to render.
- The grouped heatmap is O(168) time to aggregate and O(28) DOM cells.
- Origin-to-route index built once from 4,000 records costs O(R log R) in aggregate due to per-origin sorting; selecting an airport then accesses its first five routes in O(1) time.
- The precomputed ML prediction remains an O(1) lookup and doesn't require the optional coordinate fetch.
- The only external fetch introduced is an **optional** one-time public airport-coordinate lookup on the Explore page while online. The entire site remains functional offline, but displays fewer map pins until geocoded data is bundled.

## Source references

- Cirium 2024: https://www.cirium.com/thoughtcloud/most-on-time-airlines-airports-2024-revealed-cirium/
- Cirium 2025: https://www.cirium.com/thoughtcloud/most-on-time-airlines-airports-2025-revealed-cirium/
- JR Central: https://global.jr-central.co.jp/en/company/about_shinkansen/
- Airport coordinates: https://ourairports.com/data/ (public domain), https://airportmiles.com/data (CC0)

## Validation

`python tests/smoke.py` passes all six-page desktop and mobile checks and includes accordion position stability, calendar comparison switching, 24 hourly volume bars, the 28 heatmap cells, airport data and real offline ML classifications.
