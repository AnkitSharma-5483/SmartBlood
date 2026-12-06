
import pandas as pd

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db

from services.data_service import (
    get_historical_blood_data,
    get_live_inventory_data
)

from services.inventory_service import prepare_inventory_summary


router = APIRouter()


# =========================================================
# INVENTORY SUMMARY ENDPOINT
# =========================================================

@router.get("/inventory/summary")
def get_inventory_summary(
    group: str = None,
    db: Session = Depends(get_db)
):
    try:
        # 1. Retrieve current inventory from MySQL
        live_data = get_live_inventory_data(
            db=db,
            blood_group=group
        )

        # 2. Retrieve historical records for activity summary
        historical_data = get_historical_blood_data(
            db=db,
            blood_group=group
        )

        # 3. Prepare current inventory summary
        inventory_summary = prepare_inventory_summary(
            live_data
        )

        # 4. Calculate stock by component
        if live_data.empty:
            component_summary = {}
            inventory_date = None

        else:
            component_summary = (
                live_data.groupby("component")["current_stock"]
                .sum()
                .to_dict()
            )

            latest_stock_date = live_data["stock_as_of_date"].max()

            inventory_date = (
                str(latest_stock_date)
                if pd.notna(latest_stock_date)
                else None
            )

        component_summary = {
            key: round(float(value), 2)
            for key, value in component_summary.items()
        }

        # 5. Calculate historical activity summary
        activity_summary = {
            "period": "Last 7 calendar days in historical dataset",
            "start_date": None,
            "end_date": None,
            "collected_units": 0,
            "issued_units": 0,
            "expired_units": 0
        }

        if not historical_data.empty:

            historical_data["date"] = pd.to_datetime(
                historical_data["date"],
                errors="coerce"
            )

            historical_data = historical_data.dropna(
                subset=["date"]
            )

            if not historical_data.empty:

                latest_date = historical_data["date"].max()

                start_date = (
                    latest_date - pd.Timedelta(days=6)
                )

                recent_data = historical_data[
                    historical_data["date"] >= start_date
                ]

                activity_summary = {
                    "period": "Last 7 calendar days in historical dataset",
                    "start_date": start_date.strftime("%Y-%m-%d"),
                    "end_date": latest_date.strftime("%Y-%m-%d"),
                    "collected_units": round(
                        float(recent_data["collected"].sum()), 2
                    ),
                    "issued_units": round(
                        float(recent_data["issued"].sum()), 2
                    ),
                    "expired_units": round(
                        float(recent_data["expired"].sum()), 2
                    )
                }

        # 6. Return inventory summary
        return {
            "inventory_date": inventory_date,
            "filter_blood_group": group,
            "total_available_stock": inventory_summary["total_units"],
            "component_summary": component_summary,
            "inventory": inventory_summary["inventory"],
            "activity_summary": activity_summary
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Inventory API failed: {str(error)}"
        )
