
from datetime import date, timedelta

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text

from database import get_db

from routes import forecast
from routes import risk
from routes import explanation
from routes import inventory
from routes import requests

from services.data_service import (
    get_historical_blood_data,
    get_live_inventory_data
)

from services.forecast_service import generate_forecast
from services.risk_service import generate_inventory_risk

app = FastAPI(
    title="SmartBlood API",
    description="Blood Demand Forecasting and Inventory Risk Management",
    version="1.0.0"
)


# =========================================================
# CORS CONFIGURATION
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# REGISTER API ROUTES
# =========================================================

app.include_router(forecast.router)
app.include_router(risk.router)
app.include_router(explanation.router)
app.include_router(inventory.router)
app.include_router(requests.router)

# =========================================================
# DASHBOARD ENDPOINT
# =========================================================

@app.get("/dashboard")
def dashboard(db: Session = Depends(get_db)):

    try:
        # 1. Retrieve historical data
        historical_data = get_historical_blood_data(db)

        if historical_data.empty:
            raise HTTPException(
                status_code=404,
                detail="No historical blood data available."
            )

        # 2. Retrieve current live inventory
        live_data = get_live_inventory_data(db)

        # 3. Calculate total available inventory
        total_inventory = 0

        if not live_data.empty:
            total_inventory = int(
                live_data["current_stock"].sum()
            )

        # 4. Generate forecasts and evaluate inventory shortages
        predicted_demand_7_days = 0.0
        critical_shortages = 0

        combinations = (
            historical_data[
                ["blood_group", "component"]
            ]
            .drop_duplicates()
        )

        for _, record in combinations.iterrows():

            group = record["blood_group"]
            component = record["component"]

            # Generate 7-day demand forecast
            forecast_result = generate_forecast(
                raw_data=historical_data,
                blood_group=group,
                component=component
            )

            demand = float(
                forecast_result["total_predicted_demand"]
            )

            predicted_demand_7_days += demand

            # Find matching live inventory
            product_inventory = live_data[
                (live_data["blood_group"] == group)
                & (live_data["component"] == component)
            ]

            # Missing inventory record is treated as a shortage
            if product_inventory.empty:
                critical_shortages += 1
                continue

            current_stock = float(
                product_inventory["current_stock"].sum()
            )

            stock_as_of_date = (
                product_inventory["stock_as_of_date"].max()
            )

            if stock_as_of_date is None:
                raise ValueError(
                    f"Missing inventory date for {group} {component}."
                )

            # Run the same ML risk assessment used by /risk
            risk_result = generate_inventory_risk(
                inventory_data=historical_data,
                blood_group=group,
                component=component,
                forecast_demand_7_days=demand,
                current_stock=current_stock,
                stock_as_of_date=stock_as_of_date
            )

            assessment = risk_result.get("risk_assessment", {})

            if not isinstance(assessment, dict):
                raise ValueError(
                    f"Invalid risk assessment for {group} {component}."
                )

            shortage_gap = float(
                assessment.get("shortage_gap", 0)
            )

            if shortage_gap > 0:
                critical_shortages += 1

        # 6. Calculate near-expiry units
        # Only available batches expiring within 30 days
        today = date.today()
        expiry_limit = today + timedelta(days=30)

        near_expiry_query = text("""
            SELECT COALESCE(SUM(units), 0)
            FROM inventory_batches
            WHERE status = 'available'
              AND expiry_date >= :today
              AND expiry_date <= :expiry_limit
        """)

        near_expiry_units = db.execute(
            near_expiry_query,
            {
                "today": today,
                "expiry_limit": expiry_limit
            }
        ).scalar()


        inventory_date = None

        if not live_data.empty:
            latest_inventory_date = live_data["stock_as_of_date"].max()

            if latest_inventory_date is not None:
                inventory_date = str(latest_inventory_date)

        # 7. Return dashboard statistics
        return {
            "inventory_date": inventory_date,
            "total_inventory": total_inventory,
            "predicted_demand_7_days": round(
                predicted_demand_7_days, 2
            ),
            "critical_shortages": critical_shortages,
            "near_expiry_units": int(
                near_expiry_units or 0
            ),
            "metadata": {
                "inventory_source": "live_inventory",
                "shortage_rule": (
                    "ML risk engine shortage gap greater than zero"
                ),
                "expiry_window_days": 30,
                "forecast_products": len(combinations)
            }
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Dashboard data retrieval failed: {str(error)}"
        )


# =========================================================
# HOME ENDPOINT
# =========================================================

@app.get("/")
def home():
    return {
        "message": "Welcome to SmartBlood API",
        "status": "Running"
    }
