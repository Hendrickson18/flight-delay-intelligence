"""Export additional *verified* dashboard aggregates from the Phase 3 Silver table.

Run in the existing Databricks notebook environment, where `spark` is defined,
Silver has been saved, and the `website_exports` location is writable.

IMPORTANT: only aggregate data is collected to the driver. No flight-level table
or saved model artifact should be published in the website.
"""
from pathlib import Path
import json
from pyspark.sql import functions as F

SILVER_TABLE = "workspace.default.dic_phase3_silver"
OUTPUT_DIRECTORY = Path("/Volumes/workspace/default/dic_phase3_data/website_exports")
MIN_ROUTE_FLIGHTS = 50
MAX_ROUTES = 4000

silver = spark.table(SILVER_TABLE).select(
    "CANCELLED", "DEP_DEL15", "ARR_DEL15", "ORIGIN", "DEST", "DAY_OF_WEEK", "DEP_HOUR"
)
valid_dep = silver.where(
    (F.col("CANCELLED") == 0)
    & F.col("DEP_DEL15").isin(0, 1)
    & F.col("DEP_HOUR").between(0, 23)
)
valid_arr = silver.where(
    (F.col("CANCELLED") == 0) & F.col("ARR_DEL15").isin(0, 1)
)

# Exact counts: O(n) scan plus distributed group-by; never pull raw flights into RAM.
dep_airports = (valid_dep.groupBy("ORIGIN").agg(
    F.count("*").alias("departuresEligible"),
    F.sum(F.col("DEP_DEL15").cast("long")).alias("departuresDelayed")
))
arr_airports = (valid_arr.groupBy("ORIGIN").agg(
    F.count("*").alias("arrivalsEligible"),
    F.sum(F.col("ARR_DEL15").cast("long")).alias("arrivalsDelayed")
))
airports = dep_airports.join(arr_airports, "ORIGIN", "full_outer").fillna(0)

routes = (valid_dep.groupBy("ORIGIN", "DEST").agg(
    F.count("*").alias("eligible"),
    F.sum(F.col("DEP_DEL15").cast("long")).alias("delayed")
).where(F.col("eligible") >= MIN_ROUTE_FLIGHTS)
 .orderBy(F.desc("eligible")).limit(MAX_ROUTES))

heatmap = (valid_dep.where(F.col("DAY_OF_WEEK").between(1, 7))
    .groupBy("DAY_OF_WEEK", "DEP_HOUR")
    .agg(F.count("*").alias("eligible"),
         F.sum(F.col("DEP_DEL15").cast("long")).alias("delayed")))

payload = {
    "metadata": {
        "sourceTable": SILVER_TABLE,
        "departureMetric": "DEP_DEL15, 15-minute departure delay",
        "arrivalMetric": "ARR_DEL15, 15-minute arrival delay",
        "excludes": "Cancelled flights and invalid indicators (by metric)",
        "routeInclusionThreshold": MIN_ROUTE_FLIGHTS,
        "maxRoutes": MAX_ROUTES,
        "status": "Verified notebook export, not live flight information",
    },
    "airports": [
        {"code": r.ORIGIN, "departuresEligible": int(r.departuresEligible),
         "departuresDelayed": int(r.departuresDelayed),
         "arrivalsEligible": int(r.arrivalsEligible),
         "arrivalsDelayed": int(r.arrivalsDelayed)}
        for r in airports.collect()
    ],
    "routes": [
        {"origin": r.ORIGIN, "dest": r.DEST,
         "eligible": int(r.eligible), "delayed": int(r.delayed)}
        for r in routes.collect()
    ],
    "heatmap": [
        {"day": int(r.DAY_OF_WEEK), "hour": int(r.DEP_HOUR),
         "eligible": int(r.eligible), "delayed": int(r.delayed)}
        for r in heatmap.collect()
    ],
}
OUTPUT_DIRECTORY.mkdir(parents=True, exist_ok=True)
json_path = OUTPUT_DIRECTORY / "extra-data.json"
js_path = OUTPUT_DIRECTORY / "extra-data.js"
json_path.write_text(json.dumps(payload, separators=(",", ":")))
js_path.write_text("window.FDI_EXTRA = " + json.dumps(payload, separators=(",", ":")) + ";\n")
print("Saved", len(payload["airports"]), "airport summaries,",
      len(payload["routes"]), "routes, and",
      len(payload["heatmap"]), "day/hour cells to", OUTPUT_DIRECTORY)
print("Copy extra-data.js to assets/js/extra-data.js in the website folder and redeploy.")
