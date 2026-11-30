
import numpy as np
import pandas as pd

from src.config import LEAD_TIME_DAYS, Z_SCORE


# Original risk-engine thresholds
SHORTAGE_HIGH_THRESHOLD = 15.0
EXCESS_HIGH_THRESHOLD = 50.0
EXPIRY_HIGH_THRESHOLD = 20.0

RISK_MAPPING = {
    "LOW": 0,
    "MEDIUM": 1,
    "HIGH": 2
}

REVERSE_RISK_MAPPING = {
    value: key for key, value in RISK_MAPPING.items()
}

EMERGENCY_LOOKBACK_RECORDS = 28


def prepare_inventory_data(data):
    """Validate and prepare historical inventory data."""

    if not isinstance(data, pd.DataFrame):
        raise TypeError("Inventory data must be a pandas DataFrame.")

    data = data.copy()
    data.columns = data.columns.str.strip().str.lower()

    if "emergency" not in data.columns and "emergency_requests" in data.columns:
        data = data.rename(columns={"emergency_requests": "emergency"})

    required_columns = [
        "date", "blood_group", "component", "demand",
        "collected", "issued", "opening_stock",
        "closing_stock", "expired", "emergency"
    ]

    missing = [
        column for column in required_columns
        if column not in data.columns
    ]

    if missing:
        raise ValueError(
            f"Missing inventory columns: {missing}"
        )

    data["date"] = pd.to_datetime(data["date"], errors="coerce")

    numeric_columns = [
        "demand", "collected", "issued", "opening_stock",
        "closing_stock", "expired", "emergency"
    ]

    for column in numeric_columns:
        data[column] = pd.to_numeric(
            data[column], errors="coerce"
        )

    data = data.dropna(
        subset=["date", "blood_group", "component"]
    ).copy()

    data[numeric_columns] = (
        data[numeric_columns].fillna(0).clip(lower=0)
    )

    return data.sort_values(
        ["blood_group", "component", "date"]
    ).reset_index(drop=True)


def _get_product_history(data, blood_group, component):
    history = data[
        (data["blood_group"] == blood_group)
        & (data["component"] == component)
    ].sort_values("date")

    if history.empty:
        raise ValueError(
            f"No inventory history for {blood_group} {component}."
        )

    return history


def get_current_inventory(data, blood_group, component):
    """Get the latest historical closing stock."""

    history = _get_product_history(
        data, blood_group, component
    )

    latest = history.iloc[-1]

    return {
        "current_stock": float(latest["closing_stock"]),
        "inventory_date": pd.Timestamp(latest["date"]),
        "inventory_source": (
            "Latest historical closing_stock (not live inventory)"
        )
    }


def estimate_emergency_demand(
    data,
    blood_group,
    component,
    recent_records=EMERGENCY_LOOKBACK_RECORDS
):
    """Estimate emergency demand from recent historical records."""

    if recent_records <= 0:
        raise ValueError("recent_records must be greater than zero.")

    history = _get_product_history(
        data, blood_group, component
    )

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


def calculate_safety_stock(
    data,
    blood_group,
    component,
    lead_time_days=LEAD_TIME_DAYS,
    z_score=Z_SCORE
):
    """Calculate simplified safety stock."""

    if not np.isfinite(lead_time_days) or lead_time_days <= 0:
        raise ValueError("lead_time_days must be greater than zero.")

    if not np.isfinite(z_score) or z_score < 0:
        raise ValueError("z_score must be non-negative.")

    history = _get_product_history(
        data, blood_group, component
    )

    demand_std = float(history["demand"].std(ddof=1))

    if not np.isfinite(demand_std):
        demand_std = 0.0

    safety_stock = (
        z_score * demand_std * np.sqrt(lead_time_days)
    )

    return {
        "daily_demand_std": demand_std,
        "lead_time_days": int(lead_time_days),
        "z_score": float(z_score),
        "safety_stock": float(np.ceil(safety_stock)),
        "method": (
            "Z × daily demand standard deviation × sqrt(lead time)"
        )
    }


def estimate_expiry_exposure(data, blood_group, component):
    """
    Estimate aggregate expiry exposure using historical expired/collected.

    This is not a batch-level or near-expiry prediction.
    """

    history = _get_product_history(
        data, blood_group, component
    )

    total_collected = float(history["collected"].sum())
    total_expired = float(history["expired"].sum())

    expiry_rate = (
        total_expired / total_collected
        if total_collected > 0 else 0.0
    )

    expiry_rate = float(np.clip(expiry_rate, 0.0, 1.0))

    stock_info = get_current_inventory(
        data, blood_group, component
    )

    estimated_exposure = (
        stock_info["current_stock"] * expiry_rate
    )

    return {
        "historical_expiry_rate": expiry_rate,
        "estimated_expiry_exposure": float(estimated_exposure),
        "method": (
            "Historical expired units / collected units "
            "× latest recorded stock"
        ),
        "limitation": (
            "Aggregate proxy only; dataset has no batch IDs "
            "or individual expiry dates."
        )
    }


def classify_shortage_risk(
    shortage_gap,
    high_threshold=SHORTAGE_HIGH_THRESHOLD
):
    if shortage_gap <= 0:
        return "LOW"
    if shortage_gap >= high_threshold:
        return "HIGH"
    return "MEDIUM"


def classify_excess_risk(
    excess_units,
    high_threshold=EXCESS_HIGH_THRESHOLD
):
    if excess_units <= 0:
        return "LOW"
    if excess_units >= high_threshold:
        return "HIGH"
    return "MEDIUM"


def classify_expiry_risk(
    estimated_expiry_exposure,
    high_threshold=EXPIRY_HIGH_THRESHOLD
):
    if estimated_expiry_exposure <= 0:
        return "LOW"
    if estimated_expiry_exposure >= high_threshold:
        return "HIGH"
    return "MEDIUM"


def calculate_overall_risk(
    shortage_risk,
    excess_risk,
    expiry_risk
):
    risks = [shortage_risk, excess_risk, expiry_risk]

    for risk in risks:
        if risk not in RISK_MAPPING:
            raise ValueError(f"Invalid risk category: {risk}")

    overall_score = max(
        RISK_MAPPING[risk] for risk in risks
    )

    return (
        overall_score,
        REVERSE_RISK_MAPPING[overall_score]
    )


def assess_blood_inventory(
    inventory_data,
    blood_group,
    component,
    forecast_demand_7_days,
    lead_time_days=LEAD_TIME_DAYS
):
    """Perform shortage, excess and expiry risk assessment."""

    if (
        not np.isfinite(forecast_demand_7_days)
        or forecast_demand_7_days < 0
    ):
        raise ValueError(
            "Forecast demand must be finite and non-negative."
        )

    data = prepare_inventory_data(inventory_data)

    stock_info = get_current_inventory(
        data, blood_group, component
    )

    safety_info = calculate_safety_stock(
        data, blood_group, component,
        lead_time_days=lead_time_days
    )

    emergency_info = estimate_emergency_demand(
        data, blood_group, component
    )

    expiry_info = estimate_expiry_exposure(
        data, blood_group, component
    )

    current_stock = stock_info["current_stock"]
    safety_stock = safety_info["safety_stock"]

    target_stock = float(
        forecast_demand_7_days + safety_stock
    )

    # Risk 1: Shortage
    shortage_gap = max(
        0.0, target_stock - current_stock
    )

    projected_stock = (
        current_stock - forecast_demand_7_days
    )

    shortage_risk = classify_shortage_risk(
        shortage_gap
    )

    # Risk 2: Excess
    excess_units = max(
        0.0, current_stock - target_stock
    )

    excess_risk = classify_excess_risk(
        excess_units
    )

    # Risk 3: Historical expiry exposure proxy
    estimated_expiry_exposure = (
        expiry_info["estimated_expiry_exposure"]
    )

    expiry_risk = classify_expiry_risk(
        estimated_expiry_exposure
    )

    overall_score, overall_risk = calculate_overall_risk(
        shortage_risk,
        excess_risk,
        expiry_risk
    )

    return {
        "blood_group": blood_group,
        "component": component,
        "inventory_date": stock_info["inventory_date"].strftime("%Y-%m-%d"),
        "inventory_source": stock_info["inventory_source"],
        "current_stock": round(float(current_stock), 2),
        "forecast_demand_7_days": round(float(forecast_demand_7_days), 2),
        "projected_stock_after_forecast": round(float(projected_stock), 2),
        "lead_time_days_assumption": int(lead_time_days),
        "safety_stock": round(float(safety_stock), 2),
        "target_stock_for_horizon": round(float(target_stock), 2),
        "shortage_gap": round(float(shortage_gap), 2),
        "shortage_risk": shortage_risk,
        "excess_units": round(float(excess_units), 2),
        "excess_risk": excess_risk,
        "average_daily_emergency_requests_recent_history": round(
            float(emergency_info["average_daily_emergency"]), 2
        ),
        "emergency_estimation_method": emergency_info["method"],
        "historical_expiry_rate": round(
            float(expiry_info["historical_expiry_rate"]), 6
        ),
        "estimated_expiry_wastage_exposure": round(
            float(estimated_expiry_exposure), 2
        ),
        "expiry_risk": expiry_risk,
        "expiry_method": expiry_info["method"],
        "expiry_limitation": expiry_info["limitation"],
        "overall_score": int(overall_score),
        "overall_risk": overall_risk,
        "data_mode": "Historical SmartBlood dataset prototype"
    }


def generate_risk_explanations(result):
    """Generate human-readable explanations for dashboard output."""

    explanations = {}

    explanations["shortage"] = {
        "HIGH": (
            "High shortage risk: forecast plus safety-stock target "
            "exceeds recorded stock substantially."
        ),
        "MEDIUM": (
            "Medium shortage risk: recorded stock is below "
            "the forecast plus safety-stock target."
        ),
        "LOW": (
            "Low shortage risk: recorded stock meets the "
            "forecast plus safety-stock target under the prototype rule."
        )
    }[result["shortage_risk"]]

    explanations["excess"] = {
        "HIGH": (
            "High excess-stock risk: recorded stock is substantially "
            "above the forecast-horizon target."
        ),
        "MEDIUM": (
            "Medium excess-stock risk: recorded stock is above "
            "the forecast-horizon target."
        ),
        "LOW": (
            "Low excess-stock risk: no excess was detected."
        )
    }[result["excess_risk"]]

    explanations["expiry"] = {
        "HIGH": (
            "High expiry-wastage exposure proxy based on historical "
            "expiry patterns. This is not a batch-level prediction."
        ),
        "MEDIUM": (
            "Medium expiry-wastage exposure proxy based on historical "
            "expiry patterns. Individual expiry dates are unavailable."
        ),
        "LOW": (
            "Low historical expiry-wastage exposure under the current "
            "proxy; this does not confirm that no units are near expiry."
        )
    }[result["expiry_risk"]]

    explanations["overall"] = (
        "Overall risk is the maximum severity among shortage, excess "
        "and expiry categories. The score is ordinal (0=LOW, "
        "1=MEDIUM, 2=HIGH), not a probability."
    )

    return explanations
