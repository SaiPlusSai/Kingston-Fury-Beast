"""Train and publish the daily HALO hotspot forecast."""

import json
import os
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import boto3
import pandas as pd

from src.generators.synthetic_data import generate_synthetic_incidents
from src.models.arima_model import train_arima
from src.models.evaluator import ModelEvaluator, compute_baseline_predictions
from src.models.prophet_model import train_prophet
from src.pipeline.extract import filter_valid_records, scan_dynamodb_table
from src.pipeline.transform import load_zones_config, transform_data

LOCAL_TIME = ZoneInfo("America/La_Paz")
HORIZON = 30
HISTORY_DAYS = 365
MIN_INCIDENTS = 50


def _report_date(value: str) -> date:
    timestamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if timestamp.tzinfo:
        return timestamp.astimezone(LOCAL_TIME).date()
    return timestamp.date()


def _forecast(frame: pd.DataFrame, zone: str, evaluation: dict, first_day: date) -> tuple[str, list]:
    model = evaluation["best_model"]
    if model in ("Prophet", "ARIMA"):
        train = train_prophet if model == "Prophet" else train_arima
        fitted = train(frame, zone, periods=HORIZON, output_plots_dir=None)
        if fitted and len(fitted["forecast"]) == HORIZON:
            values = fitted["forecast"].loc[:, ["ds", "yhat", "yhat_lower", "yhat_upper"]]
            values = values.assign(ds=pd.to_datetime(values["ds"]).dt.strftime("%Y-%m-%d"))
            values[["yhat", "yhat_lower", "yhat_upper"]] = values[["yhat", "yhat_lower", "yhat_upper"]].clip(lower=0)
            return model, values.to_dict(orient="records")
        model = min((key for key in evaluation["models"] if key.startswith("Baseline_")),
                    key=lambda key: evaluation["models"][key]["RMSE"])

    dates = [first_day + timedelta(days=offset) for offset in range(HORIZON)]
    predicted = compute_baseline_predictions(frame["y"].to_numpy(), pd.to_datetime(frame["ds"]).dt.date.tolist(), dates)[model]
    error = evaluation["models"][model]["RMSE"]
    return model, [
        {"ds": day.isoformat(), "yhat": float(y), "yhat_lower": max(0, y - 1.96 * error), "yhat_upper": y + 1.96 * error}
        for day, y in zip(dates, predicted)
    ]


def build_report(records: list[dict], forecast_date: date) -> dict:
    start = forecast_date - timedelta(days=HISTORY_DAYS)
    end = forecast_date - timedelta(days=1)
    config = load_zones_config()
    observations = []
    for row in filter_valid_records(records):
        try:
            day = _report_date(row.get("createdAt") or row.get("timestamp") or row.get("ds"))
        except (AttributeError, TypeError, ValueError):
            continue
        if start <= day <= end:
            observations.append({**row, "ds": day.isoformat()})
    bounds = {"zones_config": config, "start_date": start.isoformat(), "end_date": end.isoformat()}
    observed = transform_data(observations, **bounds)
    n_observed = sum(int(frame["y"].sum()) for frame in observed.values())
    training_source = "reports"
    if n_observed < MIN_INCIDENTS:
        training_source = "synthetic"
        training = transform_data(generate_synthetic_incidents(start_date=start, end_date=end, n=5000), **bounds)
    else:
        training = observed

    evaluator = ModelEvaluator(test_size=HISTORY_DAYS // 5, output_dir="/tmp/halo-predictions" if os.getenv("AWS_LAMBDA_FUNCTION_NAME") else os.path.join(os.getenv("TEMP", "/tmp"), "halo-predictions"))
    report = evaluator.evaluate_multiple_zones(training, export_json=False)
    report.update(timestamp=datetime.now(timezone.utc).isoformat(), forecast_date=forecast_date.isoformat(),
                  training_source=training_source, observed_reports=n_observed)
    for zone, evaluation in report["zones"].items():
        model, forecast = _forecast(training[zone], zone, evaluation, forecast_date)
        history = observed[zone].tail(30).to_dict(orient="records")
        if not history:
            history = [{"ds": (end - timedelta(days=offset)).isoformat(), "y": 0} for offset in range(29, -1, -1)]
        evaluation.update(forecast=forecast, forecast_model=model, history=history)
    if len(report["zones"]) != len(training):
        raise RuntimeError("Prediction run did not produce every configured zone")
    return report


def lambda_handler(event, context):
    timestamp = event.get("time")
    forecast_date = _report_date(timestamp) if timestamp else datetime.now(LOCAL_TIME).date()
    table = boto3.resource("dynamodb").Table(os.environ["DYNAMODB_TABLE_REPORTS"])
    records = scan_dynamodb_table(table, projection="reportId, createdAt, latitude, longitude, #status",
                                  names={"#status": "status"})
    report = build_report(records, forecast_date)
    s3 = boto3.client("s3")
    bucket = os.environ["PREDICTIONS_BUCKET"]
    body = json.dumps(report, ensure_ascii=False, allow_nan=False).encode("utf-8")
    s3.put_object(Bucket=bucket, Key=f"forecasts/{forecast_date.isoformat()}.json", Body=body, ContentType="application/json")
    return {"forecast_date": report["forecast_date"], "zones": len(report["zones"]),
            "training_source": report["training_source"], "observed_reports": report["observed_reports"]}
