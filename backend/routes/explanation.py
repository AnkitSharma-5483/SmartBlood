
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db

from services.data_service import get_historical_blood_data
from services.explanation_service import generate_explanation


router = APIRouter()


# =========================================================
# SHAP EXPLAINABILITY ENDPOINT
# =========================================================

@router.get("/explanation")
def get_explanation(
    group: str,
    component: str = "RBC",
    db: Session = Depends(get_db)
):
    try:
        # 1. Retrieve historical data from MySQL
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

        # 2. Generate SHAP explanation using existing ML service
        explanation_result = generate_explanation(
            raw_data=historical_data,
            blood_group=group,
            component=component
        )

        # 3. Return explanation
        return explanation_result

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
            detail=f"SHAP explanation failed: {str(error)}"
        )
