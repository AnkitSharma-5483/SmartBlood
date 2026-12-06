
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from services.data_service import (
    get_historical_blood_data,
    get_live_inventory_data
)
from services.forecast_service import generate_forecast
from services.risk_service import generate_inventory_risk

router = APIRouter()


@router.get("/risk")
def get_inventory_risk(
    group: str,
    component: str = "RBC",
    db: Session = Depends(get_db)
):
    try:
        historical_data = get_historical_blood_data(
            db=db,
            blood_group=group,
            component=component
        )

        if historical_data.empty:
            raise HTTPException(
                status_code=404,
                detail="No historical data found for this blood group and component."
            )

        live_data = get_live_inventory_data(
            db=db,
            blood_group=group,
            component=component
        )

        if live_data.empty:
            raise HTTPException(
                status_code=404,
                detail="No live inventory found for this blood group and component."
            )

        current_stock = float(live_data["current_stock"].sum())

        stock_as_of_date = live_data["stock_as_of_date"].max()

        if stock_as_of_date is None:
            raise HTTPException(
                status_code=422,
                detail="Live inventory stock date is missing."
            )

        forecast_result = generate_forecast(
            raw_data=historical_data,
            blood_group=group,
            component=component
        )

        forecast_demand = float(
            forecast_result["total_predicted_demand"]
        )

        risk_result = generate_inventory_risk(
            inventory_data=historical_data,
            blood_group=group,
            component=component,
            forecast_demand_7_days=forecast_demand,
            current_stock=current_stock,
            stock_as_of_date=stock_as_of_date
        )

        return risk_result

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Inventory risk assessment failed: {str(error)}"
        )
