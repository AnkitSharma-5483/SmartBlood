
from database import SessionLocal
from services.data_service import (
    get_historical_blood_data,
    get_live_inventory_data
)

db = SessionLocal()

try:
    historical_data = get_historical_blood_data(db)

    print("Historical data retrieval successful!")
    print("Total records:", len(historical_data))
    print("\nFirst five records:")
    print(historical_data.head())

    print("\nLive inventory:")
    inventory_data = get_live_inventory_data(db)
    print(inventory_data)

finally:
    db.close()
