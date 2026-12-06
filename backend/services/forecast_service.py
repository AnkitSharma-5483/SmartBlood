
from pathlib import Path
import sys

import pandas as pd


# =========================================================
# 1. PROJECT PATH CONFIGURATION
# =========================================================

BASE_DIR = Path(__file__).resolve().parents[2]

ML_DIR = BASE_DIR / "ml"

# Add the ML directory to Python's import path.
# This allows us to import the existing ML integration module.
if str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))


# =========================================================
# 2. IMPORT EXISTING ML FORECASTING FUNCTION
# =========================================================

from src.integration import forecast_blood_demand


# =========================================================
# 3. GENERATE BLOOD DEMAND FORECAST
# =========================================================

def generate_forecast(
    raw_data: pd.DataFrame,
    blood_group: str,
    component: str
):
    """
    Generate a 7-day blood demand forecast.

    Parameters:
        raw_data:
            Historical blood data retrieved from the database.

        blood_group:
            Selected blood group, e.g. O+.

        component:
            Selected blood component, e.g. RBC.

    Returns:
        Dictionary containing the 7-day forecast,
        total predicted demand and emergency information.
    """

    # ---------------------------------------------
    # Validate input data
    # ---------------------------------------------

    if not isinstance(raw_data, pd.DataFrame):
        raise TypeError(
            "Historical data must be provided as a Pandas DataFrame."
        )

    if raw_data.empty:
        raise ValueError(
            "Historical blood data is empty."
        )

    if not blood_group or not component:
        raise ValueError(
            "Blood group and component are required."
        )

    # ---------------------------------------------
    # Required historical columns
    # ---------------------------------------------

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
        column
        for column in required_columns
        if column not in raw_data.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing required historical columns: {missing_columns}"
        )

    # ---------------------------------------------
    # Call the existing ML forecasting module
    # ---------------------------------------------

    forecast_result = forecast_blood_demand(
        raw_data=raw_data,
        blood_group=blood_group,
        component=component
    )

    # ---------------------------------------------
    # Return forecast result
    # ---------------------------------------------

    return forecast_result
