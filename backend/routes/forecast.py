
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from services.data_service import get_historical_blood_data
from services.forecast_service import generate_forecast


router = APIRouter()


# =========================================================
# SEVEN-DAY BLOOD DEMAND FORECAST ENDPOINT
# =========================================================

@router.get("/forecast")
def get_forecast(
    group: str,
    component: str = "RBC",
    db: Session = Depends(get_db)
):
    try:
        # 1. Fetch historical records from MySQL
        historical_data = get_historical_blood_data(
            db=db,
            blood_group=group,
            component=component
        )

        # 2. Check whether matching records exist
        if historical_data.empty:
            raise HTTPException(
                status_code=404,
                detail="No historical data found for this blood group and component."
            )

        # 3. Generate the seven-day forecast using
        #    the existing verified ML forecasting service
        forecast_result = generate_forecast(
            raw_data=historical_data,
            blood_group=group,
            component=component
        )

        # 4. Return the forecast result
        return forecast_result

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
            detail=f"Forecast prediction failed: {str(error)}"
        )
