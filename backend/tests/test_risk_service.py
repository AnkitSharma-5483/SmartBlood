
from database import SessionLocal
from services.data_service import (
    get_historical_blood_data,
    get_live_inventory_data
)
from services.risk_service import generate_inventory_risk
from services.forecast_service import generate_forecast

db = SessionLocal()

try:
    print("Fetching historical data...")

    historical_data = get_historical_blood_data(db)

    print("Records fetched:", len(historical_data))

    print("\nGenerating forecast...")

    forecast_result = generate_forecast(
        raw_data=historical_data,
        blood_group="O+",
        component="RBC"
    )

    forecast_demand = forecast_result["total_predicted_demand"]

    print("7-day forecast demand:", forecast_demand)

    print("\nFetching live inventory...")

    inventory_data = get_live_inventory_data(
        db,
        blood_group="O+",
        component="RBC"
    )

    if inventory_data.empty:
        raise ValueError("O+ RBC live inventory record not found.")

    current_stock = float(inventory_data.iloc[0]["current_stock"])
    stock_as_of_date = inventory_data.iloc[0]["stock_as_of_date"]

    print("Current stock:", current_stock)
    print("Stock as of:", stock_as_of_date)

    print("\nAssessing inventory risk...")

    risk_result = generate_inventory_risk(
        inventory_data=historical_data,
        blood_group="O+",
        component="RBC",
        forecast_demand_7_days=forecast_demand,
        current_stock=current_stock,
        stock_as_of_date=stock_as_of_date
    )

    print("\nInventory risk assessment successful!")
    print(risk_result)

except Exception as error:
    print("\nRisk test failed!")
    print(type(error).__name__, error)

finally:
    db.close()
