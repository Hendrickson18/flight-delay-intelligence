# Airport display names · Version 6

The `assets/js/airport-names.js` file contains display-only **city / metropolitan service area** labels for each of the **363 distinct airport codes** in the project's Silver airport-summary export. The codes themselves remain unchanged as model inputs and dataset keys.

On **Predict Delay**, the origin and destination controls show e.g. `ECP · Panama City, FL`, `EGE · Eagle/Vail, CO`, and `EWR · Newark, NJ`; the selected city labels also appear in the route preview and prediction results. On **Explore Data**, the airport and route pickers, rankings and selected detail panel use the same labels.

Labels represent cities or market areas served rather than formal airport facility names. Airports may physically sit outside the named city (e.g. Cincinnati/CVG, Washington/IAD), and territories are labeled separately. They are **not** validated schedules or evidence of currently operating nonstop routes.

Reference material for code and area identification: US Bureau of Transportation Statistics (BTS) On-Time reporting's `OriginCityName` and `DestCityName` fields, BTS Airport List, and the OurAirports downloadable airport directory. The source project's airport/route records determine which codes appear; external directories determine display labels only.

- https://www.transtats.bts.gov/NewAirportList.asp
- https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGJ
- https://ourairports.com/data/

Completeness can be checked using `tests/test_airport_labels.py`.
