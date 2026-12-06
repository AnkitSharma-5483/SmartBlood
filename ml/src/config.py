
from pathlib import Path

# Project directories
PROJECT_ROOT = Path(__file__).resolve().parent.parent

OUTPUT_DIR = PROJECT_ROOT / "outputs"

MODEL_DIR = OUTPUT_DIR / "models"

# Saved model artifacts
MODEL_PATH = MODEL_DIR / "smartblood_xgboost_model.pkl"

FEATURE_PATH = MODEL_DIR / "smartblood_xgboost_features.pkl"

# Forecast configuration
FORECAST_HORIZON = 7

# Inventory risk assumptions used by the current prototype
LEAD_TIME_DAYS = 2
Z_SCORE = 1.645

# Validate required model artifacts
if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Trained model not found: {MODEL_PATH}"
    )

if not FEATURE_PATH.exists():
    raise FileNotFoundError(
        f"Feature configuration not found: {FEATURE_PATH}"
    )
