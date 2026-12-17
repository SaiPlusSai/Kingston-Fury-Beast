"""Verify a test report reaches the daily aggregation in local DynamoDB."""

import json
import sys
from pathlib import Path

import boto3

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.pipeline.extract import extract_reports
from src.pipeline.transform import transform_data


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
    print(json.dumps({"reportId": report_id, "dailyCount": count}))


if __name__ == "__main__":
    main()
