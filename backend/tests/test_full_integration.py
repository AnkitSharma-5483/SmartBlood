
from database import SessionLocal
from services.data_service import get_historical_blood_data

from pathlib import Path
import sys
import json

# Locate ML directory
PROJECT_ROOT = Path(__file__).resolve().parents[2]
ML_DIR = PROJECT_ROOT / "ml"

if str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))

from src.integration import run_smartblood_analysis


db = SessionLocal()

try:
    print("Fetching historical data from MySQL...")

    historical_data = get_historical_blood_data(db)

    print("Records fetched:", len(historical_data))

    print("\nRunning complete SmartBlood ML analysis...")

    result = run_smartblood_analysis(
        raw_data=historical_data,
        blood_group="O+",
        component="RBC"
    )

    print("\nFull SmartBlood analysis completed!")

    print("\nAvailable result sections:")
    for key in result:
        print("-", key)

    print("\nComplete analysis result:")

    print(json.dumps(result, indent=4, default=str))

except Exception as error:
    db.rollback()
    print("\nFull integration test failed!")
    print(type(error).__name__, error)

finally:
    db.close()
