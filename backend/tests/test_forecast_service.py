
from database import SessionLocal
from services.data_service import get_historical_blood_data
from services.forecast_service import generate_forecast

db = SessionLocal()

try:
    print("Fetching historical data...")

    historical_data = get_historical_blood_data(db)

    print("Records fetched:", len(historical_data))

    print("\nGenerating O+ RBC forecast...")

    result = generate_forecast(
        raw_data=historical_data,
        blood_group="O+",
        component="RBC"
    )

    print("\nForecast generated successfully!")
    print(result)

except Exception as error:
    print("\nForecast test failed!")
    print(type(error).__name__, error)

finally:
    db.close()
