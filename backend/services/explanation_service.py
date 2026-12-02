
from pathlib import Path
import sys

import pandas as pd


# =========================================================
# 1. PROJECT PATH CONFIGURATION
# =========================================================

BASE_DIR = Path(__file__).resolve().parents[2]

ML_DIR = BASE_DIR / "ml"

if str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))


# =========================================================
# 2. IMPORT EXISTING SHAP EXPLAINABILITY FUNCTION
# =========================================================

from src.integration import explain_prediction


# =========================================================
# 3. GENERATE FORECAST EXPLANATION
# =========================================================

def generate_explanation(
    raw_data: pd.DataFrame,
    blood_group: str,
    component: str
):
    """
    Generate a SHAP-based explanation for blood demand.

    Parameters:
        raw_data:
            Historical blood data as a Pandas DataFrame.

        blood_group:
            Selected blood group, e.g. O+.

        component:
            Selected blood component, e.g. RBC.

    Returns:
        Dictionary containing SHAP explanation results.
    """

    # ---------------------------------------------
    # Validate input data
    # ---------------------------------------------

    if not isinstance(raw_data, pd.DataFrame):
        raise TypeError(
            "Historical data must be a Pandas DataFrame."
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
    # Call existing ML explainability module
    # ---------------------------------------------

    explanation_result = explain_prediction(
        raw_data=raw_data,
        blood_group=blood_group,
        component=component
    )

    # ---------------------------------------------
    # Return SHAP explanation
    # ---------------------------------------------

    return explanation_result
