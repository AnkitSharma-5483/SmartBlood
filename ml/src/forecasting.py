
import pickle
import numpy as np
import pandas as pd

from src.config import (
    MODEL_PATH,
    FEATURE_PATH,
    FORECAST_HORIZON
)


# =========================================================
# LOAD TRAINED MODEL AND FEATURE CONFIGURATION
# =========================================================

with open(MODEL_PATH, "rb") as f:
    model = pickle.load(f)

with open(FEATURE_PATH, "rb") as f:
    feature_columns = pickle.load(f)


# =========================================================
# FORECAST CONFIGURATION
# =========================================================

HORIZON_DAYS = FORECAST_HORIZON
EMERGENCY_LOOKBACK_RECORDS = 28


# =========================================================
# ESTIMATE EMERGENCY DEMAND
# =========================================================

def estimate_emergency_demand(
    data,
    blood_group,
    component,
    recent_records=EMERGENCY_LOOKBACK_RECORDS
):
    """Estimate daily emergency input from recent historical records."""

    history = data[
        (data["blood_group"] == blood_group)
        & (data["component"] == component)
    ].sort_values("date")

    if history.empty:
        raise ValueError(
            f"No emergency history for {blood_group} {component}."
        )

    recent = history.tail(recent_records)

    return {
        "average_daily_emergency": float(recent["emergency"].mean()),
        "records_used": int(len(recent)),
        "method": f"Mean of latest {len(recent)} historical records"
    }


# =========================================================
# IDENTIFY EMERGENCY FEATURE
# =========================================================

def find_emergency_feature(feature_names):
    """Find a recognized emergency feature used by the trained model."""

    candidates = [
        "emergency_requests_lag_1",
        "emergency_lag_1",
        "emergency_requests",
        "emergency"
    ]

    for name in candidates:
        if name in feature_names:
            return name

    return None


emergency_feature_name = find_emergency_feature(feature_columns)


# =========================================================
# BUILD FUTURE FEATURE ROW
# =========================================================

def build_future_feature_row(
    demand_history,
    future_date,
    selected_blood_group,
    selected_component,
    emergency_value,
    feature_names
):
    """Build one future row using the trained model's feature names."""

    row = {name: 0.0 for name in feature_names}

    demand_feature_values = {
        "demand": demand_history[-1],
        "demand_lag_1": demand_history[-1],
        "demand_lag_7": demand_history[-7],
        "demand_lag_14": demand_history[-14],
        "demand_lag_30": demand_history[-30],
        "demand_rolling_7": float(np.mean(demand_history[-7:])),
        "demand_rolling_14": float(np.mean(demand_history[-14:])),
        "demand_rolling_30": float(np.mean(demand_history[-30:]))
    }

    for name, value in demand_feature_values.items():
        if name in row:
            row[name] = float(value)

    if emergency_feature_name is not None:
        row[emergency_feature_name] = float(emergency_value)

    calendar_values = {
        "target_day_of_week_num": future_date.dayofweek,
        "target_month": future_date.month,
        "target_quarter": future_date.quarter,
        "target_is_weekend": int(future_date.dayofweek >= 5),
        "day_of_week_num": future_date.dayofweek,
        "month": future_date.month,
        "quarter": future_date.quarter,
        "is_weekend": int(future_date.dayofweek >= 5)
    }

    for name, value in calendar_values.items():
        if name in row:
            row[name] = value

    blood_group_feature = f"blood_group_{selected_blood_group}"
    component_feature = f"component_{selected_component}"

    if blood_group_feature in row:
        row[blood_group_feature] = 1

    if component_feature in row:
        row[component_feature] = 1

    return pd.DataFrame([row], columns=feature_names)


# =========================================================
# GENERATE RECURSIVE MULTI-DAY FORECAST
# =========================================================

def generate_future_forecast(
    model,
    product_history,
    selected_blood_group,
    selected_component,
    inventory_history,
    feature_names,
    horizon_days=HORIZON_DAYS
):
    """Generate recursive multi-day demand forecasts."""

    history = product_history.sort_values("date").copy()

    demand_history = history["demand"].astype(float).tolist()

    last_date = pd.Timestamp(history["date"].max())

    emergency_info = estimate_emergency_demand(
        inventory_history,
        selected_blood_group,
        selected_component
    )

    emergency_assumption = emergency_info["average_daily_emergency"]

    forecast_rows = []

    for day in range(1, horizon_days + 1):

        future_date = last_date + pd.Timedelta(days=day)

        X_future = build_future_feature_row(
            demand_history=demand_history,
            future_date=future_date,
            selected_blood_group=selected_blood_group,
            selected_component=selected_component,
            emergency_value=emergency_assumption,
            feature_names=feature_names
        )

        prediction = float(model.predict(X_future)[0])

        prediction = max(0.0, prediction)

        forecast_rows.append({
            "date": future_date,
            "blood_group": selected_blood_group,
            "component": selected_component,
            "predicted_demand": prediction
        })

        demand_history.append(prediction)

    return pd.DataFrame(forecast_rows), emergency_info
