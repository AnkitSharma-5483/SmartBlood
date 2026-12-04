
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
MINIMUM_HISTORY_RECORDS = 31


# =========================================================
# ESTIMATE EMERGENCY DEMAND
# =========================================================

def estimate_emergency_demand(
    data,
    blood_group,
    component,
    recent_records=EMERGENCY_LOOKBACK_RECORDS
):
    """
    Calculate average recent emergency demand.

    This is retained as a descriptive statistic.
    It is NOT used as the model's lag-1 emergency feature.
    """

    history = data[
        (data["blood_group"] == blood_group)
        & (data["component"] == component)
    ].sort_values("date")

    if history.empty:
        raise ValueError(
            f"No emergency history for {blood_group} {component}."
        )

    if "emergency" not in history.columns:
        raise ValueError("Emergency column is missing.")

    recent = history.tail(recent_records)

    return {
        "average_daily_emergency": float(
            recent["emergency"].mean()
        ),
        "records_used": int(len(recent)),
        "method": (
            f"Mean of latest {len(recent)} historical records"
        )
    }


# =========================================================
# IDENTIFY EMERGENCY FEATURE
# =========================================================

def find_emergency_feature(feature_names):
    """Find the emergency feature used during model training."""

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
    """
    Build a future input row using the exact feature
    definitions from the training notebook.

    demand_history[-1] represents demand on the current date.

    The lag and rolling features use only the historical
    observations preceding the current date.
    """

    if len(demand_history) < MINIMUM_HISTORY_RECORDS:
        raise ValueError(
            "At least 31 historical demand records are required "
            "to construct the trained lag and rolling features."
        )

    if not np.isfinite(demand_history).all():
        raise ValueError(
            "Demand history contains invalid numeric values."
        )

    if not np.isfinite(emergency_value):
        raise ValueError(
            "Emergency lag value must be finite."
        )

    row = {
        name: 0.0
        for name in feature_names
    }

    # -----------------------------------------------------
    # DEMAND FEATURES
    # Match the original notebook's shift and rolling logic.
    # -----------------------------------------------------

    demand_feature_values = {
        # Demand on the current date
        "demand": demand_history[-1],

        # Previous observations
        "demand_lag_1": demand_history[-2],
        "demand_lag_7": demand_history[-8],
        "demand_lag_14": demand_history[-15],
        "demand_lag_30": demand_history[-31],

        # Rolling windows exclude the current date
        "demand_rolling_7": float(
            np.mean(demand_history[-8:-1])
        ),

        "demand_rolling_14": float(
            np.mean(demand_history[-15:-1])
        ),

        "demand_rolling_30": float(
            np.mean(demand_history[-31:-1])
        )
    }

    for name, value in demand_feature_values.items():
        if name in row:
            row[name] = float(value)

    # -----------------------------------------------------
    # EMERGENCY FEATURE
    # -----------------------------------------------------

    emergency_feature = find_emergency_feature(feature_names)

    if emergency_feature is not None:
        row[emergency_feature] = float(emergency_value)

    # -----------------------------------------------------
    # CALENDAR FEATURES
    # These describe the target forecast date.
    # -----------------------------------------------------

    calendar_values = {
        "target_day_of_week_num": future_date.dayofweek,
        "target_month": future_date.month,
        "target_quarter": future_date.quarter,
        "target_is_weekend": int(
            future_date.dayofweek >= 5
        ),

        "day_of_week_num": future_date.dayofweek,
        "month": future_date.month,
        "quarter": future_date.quarter,
        "is_weekend": int(
            future_date.dayofweek >= 5
        )
    }

    for name, value in calendar_values.items():
        if name in row:
            row[name] = value

    # -----------------------------------------------------
    # BLOOD GROUP AND COMPONENT ENCODING
    # -----------------------------------------------------

    blood_group_feature = (
        f"blood_group_{selected_blood_group}"
    )

    component_feature = (
        f"component_{selected_component}"
    )

    if blood_group_feature in row:
        row[blood_group_feature] = 1

    if component_feature in row:
        row[component_feature] = 1

    return pd.DataFrame(
        [row],
        columns=feature_names
    )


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
    """
    Generate recursive multi-day demand forecasts.

    Demand predictions are fed back into the demand history.

    Future emergency values are unknown, so the last observed
    emergency value is carried forward as a persistence assumption.
    """

    if product_history.empty:
        raise ValueError("Product history is empty.")

    required_columns = [
        "date",
        "demand",
        "emergency",
        "blood_group",
        "component"
    ]

    missing_columns = [
        col for col in required_columns
        if col not in product_history.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing required columns: {missing_columns}"
        )

    if horizon_days < 1:
        raise ValueError(
            "Forecast horizon must be at least one day."
        )

    history = product_history.copy()

    history["date"] = pd.to_datetime(
        history["date"],
        errors="coerce"
    )

    history = history.dropna(
        subset=["date", "demand", "emergency"]
    ).sort_values("date")

    demand_history = (
        history["demand"].astype(float).tolist()
    )

    emergency_history = (
        history["emergency"].astype(float).tolist()
    )

    if len(demand_history) < MINIMUM_HISTORY_RECORDS:
        raise ValueError(
            "At least 31 valid historical records are required."
        )

    if len(emergency_history) < 2:
        raise ValueError(
            "At least two emergency records are required."
        )

    if not np.isfinite(demand_history).all():
        raise ValueError(
            "Historical demand contains invalid values."
        )

    if not np.isfinite(emergency_history).all():
        raise ValueError(
            "Historical emergency data contains invalid values."
        )

    last_date = pd.Timestamp(
        history["date"].max()
    )

    # Retain average emergency demand as descriptive metadata.
    emergency_info = estimate_emergency_demand(
        inventory_history,
        selected_blood_group,
        selected_component
    )

    forecast_rows = []

    # -----------------------------------------------------
    # RECURSIVE FORECASTING
    # -----------------------------------------------------

    for day in range(1, horizon_days + 1):

        future_date = (
            last_date + pd.Timedelta(days=day)
        )

        # The model expects emergency_requests_lag_1.
        # Future emergency requests are unknown, so the
        # last observed value is carried forward.
        emergency_lag_1_value = emergency_history[-2]

        X_future = build_future_feature_row(
            demand_history=demand_history,
            future_date=future_date,
            selected_blood_group=selected_blood_group,
            selected_component=selected_component,
            emergency_value=emergency_lag_1_value,
            feature_names=feature_names
        )

        prediction = float(
            model.predict(X_future)[0]
        )

        if not np.isfinite(prediction):
            raise ValueError(
                f"Invalid forecast generated for {future_date.date()}."
            )

        prediction = max(0.0, prediction)

        forecast_rows.append({
            "date": future_date,
            "blood_group": selected_blood_group,
            "component": selected_component,
            "predicted_demand": prediction
        })

        # Feed predicted demand into the next forecast day.
        demand_history.append(prediction)

        # Carry forward the latest observed emergency value.
        emergency_history.append(
            emergency_history[-1]
        )

    return (
        pd.DataFrame(forecast_rows),
        emergency_info
    )
