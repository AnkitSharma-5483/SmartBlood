
from pathlib import Path
import sys
import math
import pandas as pd

BASE_DIR = Path(__file__).resolve().parents[2]
ML_DIR = BASE_DIR / "ml"

if str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))

from src.integration import assess_blood_inventory


def generate_inventory_risk(
    inventory_data: pd.DataFrame,
    blood_group: str,
    component: str,
    forecast_demand_7_days: float,
    current_stock: float,
    stock_as_of_date
):
    if not isinstance(inventory_data, pd.DataFrame):
        raise TypeError("Inventory data must be a Pandas DataFrame.")

    if inventory_data.empty:
        raise ValueError("Historical inventory data is empty.")

    if not blood_group or not component:
        raise ValueError("Blood group and component are required.")

    try:
        forecast_demand_7_days = float(forecast_demand_7_days)
        current_stock = float(current_stock)
    except (TypeError, ValueError):
        raise ValueError("Forecast demand and current stock must be numeric.")

    if not math.isfinite(forecast_demand_7_days) or forecast_demand_7_days < 0:
        raise ValueError("Forecast demand must be a valid non-negative number.")

    if not math.isfinite(current_stock) or current_stock < 0:
        raise ValueError("Current stock must be a valid non-negative number.")

    if stock_as_of_date is None or pd.isna(stock_as_of_date):
        raise ValueError("Stock date is required.")

    required_columns = [
        "date",
        "blood_group",
        "component",
        "demand",
        "collected",
        "issued",
        "opening_stock",
        "closing_stock",
        "expired",
        "emergency"
    ]

    missing_columns = [
        column for column in required_columns
        if column not in inventory_data.columns
    ]

    if missing_columns:
        raise ValueError(f"Missing required columns: {missing_columns}")

    # Preserve historical data for the ML risk calculations.
    risk_input = inventory_data.copy()

    risk_input["date"] = pd.to_datetime(
        risk_input["date"], errors="coerce"
    )

    matching_rows = risk_input[
        (risk_input["blood_group"] == blood_group)
        & (risk_input["component"] == component)
    ]

    if matching_rows.empty:
        raise ValueError("No matching historical inventory records found.")

    # Replace only the latest closing stock with live inventory.
    latest_index = matching_rows["date"].idxmax()

    risk_input.loc[latest_index, "closing_stock"] = current_stock

    risk_result = assess_blood_inventory(
        raw_data=risk_input,
        blood_group=blood_group,
        component=component,
        forecast_demand_7_days=forecast_demand_7_days
    )

    # Update the actual nested risk assessment.
    assessment = risk_result.get("risk_assessment")

    if not isinstance(assessment, dict):
        raise ValueError("ML risk assessment has an unexpected response structure.")

    assessment["current_stock"] = current_stock
    assessment["inventory_date"] = str(stock_as_of_date)
    assessment["inventory_source"] = "live_inventory.current_stock"
    assessment["data_mode"] = "Live inventory + historical risk indicators"

    return risk_result