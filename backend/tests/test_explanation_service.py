
from database import SessionLocal
from services.data_service import get_historical_blood_data
from services.explanation_service import generate_explanation

db = SessionLocal()

try:
    print("Fetching historical data...")

    historical_data = get_historical_blood_data(db)

    print("Records fetched:", len(historical_data))

    print("\nGenerating SHAP explanation for O+ RBC...")

    result = generate_explanation(
        raw_data=historical_data,
        blood_group="O+",
        component="RBC"
    )

    print("\nExplainability generated successfully!")
    print(result)

except Exception as error:
    print("\nExplainability test failed!")
    print(type(error).__name__, error)

finally:
    db.close()
