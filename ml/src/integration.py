# =========================================================
# SMARTBLOOD ML INTEGRATION MODULE
# =========================================================

import pandas as pd
import numpy as np

from src.config import FORECAST_HORIZON

from src.forecasting import (
    model,
    feature_columns,
    generate_future_forecast,
    build_future_feature_row
)

from src.explainability import explain_prediction as generate_shap_explanation

from src.risk_engine import (
    assess_blood_inventory as run_inventory_risk_assessment,
    generate_risk_explanations
)


# =========================================================
# VALIDATE SHARED MODEL CONFIGURATION
# =========================================================

if not feature_columns:
    raise ValueError("Model feature configuration is empty.")

if FORECAST_HORIZON != 7:
    raise ValueError("SmartBlood currently expects a 7-day forecast.")

print("SmartBlood integration module initialized.")


# =========================================================
# 1. FORECAST BLOOD DEMAND
# =========================================================

def forecast_blood_demand(
    raw_data,
    blood_group,
    component
):
    """
    Generate a 7-day blood demand forecast.

    Parameters:
        raw_data: Historical blood dataset
        blood_group: Selected blood group
        component: Selected blood component

    Returns:
        Dictionary containing forecast and emergency information.
    """

    # Filter historical records
    product_history = raw_data[
        (raw_data["blood_group"] == blood_group) &
        (raw_data["component"] == component)
    ].copy()

    if product_history.empty:
        raise ValueError(
            f"No historical data found for {blood_group} {component}."
        )

    product_history["date"] = pd.to_datetime(
        product_history["date"]
    )

    product_history = product_history.sort_values("date")

    # Generate forecast
    forecast_df, emergency_info = generate_future_forecast(
        model=model,
        product_history=product_history,
        selected_blood_group=blood_group,
        selected_component=component,
        inventory_history=product_history.copy(),
        feature_names=feature_columns,
        horizon_days=FORECAST_HORIZON
    )

    # Validate forecast
    if len(forecast_df) != FORECAST_HORIZON:
        raise ValueError("Forecast must contain exactly 7 days.")

    if not np.isfinite(
        forecast_df["predicted_demand"].to_numpy()
    ).all():
        raise ValueError("Forecast contains invalid values.")

    if (forecast_df["predicted_demand"] < 0).any():
        raise ValueError("Forecast contains negative values.")

    # Prepare API-friendly response
    forecast_records = forecast_df.copy()

    forecast_records["date"] = (
        forecast_records["date"].dt.strftime("%Y-%m-%d")
    )

    return {
        "blood_group": blood_group,
        "component": component,
        "forecast_horizon_days": FORECAST_HORIZON,
        "forecast": forecast_records.to_dict(orient="records"),
        "total_predicted_demand": float(
            forecast_df["predicted_demand"].sum()
        ),
        "average_daily_demand": float(
            forecast_df["predicted_demand"].mean()
        ),
        "emergency_information": emergency_info
    }


# =========================================================
# 2. ASSESS BLOOD INVENTORY RISK
# =========================================================

def assess_blood_inventory(
    raw_data,
    blood_group,
    component,
    forecast_demand_7_days
):
    """
    Assess shortage, excess and expiry risks
    for a selected blood group and component.
    """

    product_history = raw_data[
        (raw_data["blood_group"] == blood_group) &
        (raw_data["component"] == component)
    ].copy()

    if product_history.empty:
        raise ValueError(
            f"No inventory data found for {blood_group} {component}."
        )

    product_history["date"] = pd.to_datetime(
        product_history["date"]
    )

    product_history = product_history.sort_values("date")

    risk_result = run_inventory_risk_assessment(
        inventory_data=product_history,
        blood_group=blood_group,
        component=component,
        forecast_demand_7_days=forecast_demand_7_days
    )

    risk_explanations = generate_risk_explanations(
        risk_result
    )

    return {
        "blood_group": blood_group,
        "component": component,
        "forecast_demand_7_days": float(forecast_demand_7_days),
        "risk_assessment": risk_result,
        "risk_explanations": risk_explanations
    }


# =========================================================
# 3. EXPLAIN BLOOD DEMAND FORECAST
# =========================================================

def explain_prediction(
    raw_data,
    blood_group,
    component
):
    """
    Generate SHAP explanations for the first day
    of the selected blood group's demand forecast.
    """

    product_history = raw_data[
        (raw_data["blood_group"] == blood_group) &
        (raw_data["component"] == component)
    ].copy()

    if product_history.empty:
        raise ValueError(
            f"No historical data found for {blood_group} {component}."
        )

    product_history["date"] = pd.to_datetime(
        product_history["date"]
    )

    product_history = product_history.sort_values("date")

    demand_history = product_history["demand"].astype(float).tolist()

    forecast_df, emergency_info = generate_future_forecast(
        model=model,
        product_history=product_history,
        selected_blood_group=blood_group,
        selected_component=component,
        inventory_history=product_history.copy(),
        feature_names=feature_columns,
        horizon_days=FORECAST_HORIZON
    )

    first_forecast = forecast_df.iloc[0]

    future_date = pd.Timestamp(first_forecast["date"])

    feature_row = build_future_feature_row(
        demand_history=demand_history,
        future_date=future_date,
        selected_blood_group=blood_group,
        selected_component=component,
        emergency_value=float(product_history["emergency"].iloc[-2]),
        feature_names=feature_columns
    )

    X_forecast = feature_row.copy()

    explanations = generate_shap_explanation(X_forecast)

    return {
        "blood_group": blood_group,
        "component": component,
        "forecast_date": future_date.strftime("%Y-%m-%d"),
        "predicted_demand": float(first_forecast["predicted_demand"]),
        "base_value": explanations[0]["base_value"],
        "contributions": explanations[0]["contributions"]
    }


# =========================================================
# 4. RUN COMPLETE SMARTBLOOD ML ANALYSIS
# =========================================================

def run_smartblood_analysis(
    raw_data,
    blood_group,
    component
):
    """
    Run forecasting, inventory risk assessment
    and SHAP explainability together.
    """

    # 1. Generate forecast
    forecast_result = forecast_blood_demand(
        raw_data=raw_data,
        blood_group=blood_group,
        component=component
    )

    # 2. Assess inventory risks
    risk_result = assess_blood_inventory(
        raw_data=raw_data,
        blood_group=blood_group,
        component=component,
        forecast_demand_7_days=forecast_result[
            "total_predicted_demand"
        ]
    )

    # 3. Generate SHAP explanation
    explanation_result = explain_prediction(
        raw_data=raw_data,
        blood_group=blood_group,
        component=component
    )

    return {
        "blood_group": blood_group,
        "component": component,
        "forecast": forecast_result,
        "inventory_risk": risk_result,
        "explainability": explanation_result
    }


