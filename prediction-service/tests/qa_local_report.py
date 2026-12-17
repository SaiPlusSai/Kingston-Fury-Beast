"""Verify a test report reaches the daily aggregation in local DynamoDB."""

import json
import sys
from datetime import date
from pathlib import Path

import boto3
import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.pipeline.extract import extract_reports
from src.pipeline.transform import transform_data
from src.models.arima_model import train_arima


def main():
    table, report_id = sys.argv[1:3]
    if not table.startswith("UrbanShield-"):
        raise ValueError("Expected a local HALO table")
    resource = boto3.resource(
        "dynamodb", endpoint_url="http://127.0.0.1:4566", region_name="us-east-1",
        aws_access_key_id="test", aws_secret_access_key="test",
    )
    records = extract_reports(table_name=table, min_records=1, dynamodb_resource=resource)
    report = next((item for item in records if item.get("reportId") == report_id), None)
    if report is None:
        raise AssertionError("Test report missing from DynamoDB extraction")
    zones = transform_data([report])
    count = sum(int(frame["y"].sum()) for frame in zones.values())
    if count != 1:
        raise AssertionError(f"Expected one aggregated report, received {count}")
    zone_id, daily = next((zone, frame) for zone, frame in zones.items() if frame["y"].sum() == 1)
    report_day = pd.to_datetime(daily.loc[daily["y"] == 1, "ds"].iloc[0])
    # Supply a deterministic history so the local smoke test can fit a model.
    history = pd.DataFrame({
        "ds": pd.date_range(end=report_day - pd.Timedelta(days=1), periods=28).strftime("%Y-%m-%d"),
        "y": [1 + (day * 7 % 5) for day in range(28)],
    })
    series = pd.concat([history, daily.loc[daily["y"] == 1, ["ds", "y"]]], ignore_index=True)
    result = train_arima(series, zone_id, periods=2, order=(1, 0, 0), output_plots_dir=None)
    if result is None or len(result["forecast"]) != 2 or not np.isfinite(result["forecast"]["yhat"]).all():
        raise AssertionError("Expected a finite forecast after including the report")
    print(json.dumps({"reportId": report_id, "dailyCount": count, "forecastDays": 2}))
    if len(sys.argv) == 5:
        from handler import build_report

        bucket, day = sys.argv[3:5]
        if not bucket.startswith("halo-predictions-qa-"):
            raise ValueError("Expected a temporary QA bucket")
        forecast = build_report([report], date.fromisoformat(day))
        assert forecast["observed_reports"] == 1
        s3 = boto3.client("s3", endpoint_url="http://127.0.0.1:4566", region_name="us-east-1",
                          aws_access_key_id="test", aws_secret_access_key="test")
        s3.put_object(Bucket=bucket, Key=f"forecasts/{day}.json", Body=json.dumps(forecast, allow_nan=False))


if __name__ == "__main__":
    main()
