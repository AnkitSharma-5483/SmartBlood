
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

from database import get_db
from db_models import (
    BloodRequest,
    LiveInventory,
    InventoryTransaction
)

from schemas.request_schema import (
    BloodRequestCreate,
    BloodRequestResponse,
    BloodRequestStatusUpdate
)


router = APIRouter()


# =========================================================
# 1. GET ALL BLOOD REQUESTS
# =========================================================

@router.get(
    "/requests",
    response_model=list[BloodRequestResponse]
)
def get_requests(db: Session = Depends(get_db)):

    try:
        requests = (
            db.query(BloodRequest)
            .order_by(desc(BloodRequest.request_date))
            .all()
        )

        return requests

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch requests: {str(error)}"
        )


# =========================================================
# 2. CREATE A BLOOD REQUEST
# =========================================================

@router.post(
    "/requests",
    response_model=BloodRequestResponse,
    status_code=201
)
async def create_request(
    request: BloodRequestCreate,
    db: Session = Depends(get_db)
):

    try:
        new_request = BloodRequest(
            patient_name=request.patient_name.strip(),
            hospital_name=request.hospital_name.strip(),
            blood_group=request.blood_group,
            component=request.component,
            requested_units=request.requested_units,
            priority=request.priority,
            contact=request.contact.strip(),
            required_date=request.required_date,
            notes=request.notes
        )

        db.add(new_request)
        db.commit()
        db.refresh(new_request)

        return new_request

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Failed to create request: {str(error)}"
        )


# =========================================================
# 3. UPDATE REQUEST STATUS
# =========================================================

@router.patch(
    "/requests/{request_id}/status",
    response_model=BloodRequestResponse
)
def update_request_status(
    request_id: int,
    status_update: BloodRequestStatusUpdate,
    db: Session = Depends(get_db)
):

    try:
        # Lock the request while processing its status.
        blood_request = (
            db.query(BloodRequest)
            .filter(BloodRequest.id == request_id)
            .with_for_update()
            .first()
        )

        if not blood_request:
            raise HTTPException(
                status_code=404,
                detail="Blood request not found."
            )

        new_status = status_update.status
        current_status = blood_request.status

        # ---------------------------------------------
        # APPROVE REQUEST
        # ---------------------------------------------

        if new_status == "approved":

            if current_status != "pending":
                raise HTTPException(
                    status_code=400,
                    detail="Only pending requests can be approved."
                )

            blood_request.status = "approved"

        # ---------------------------------------------
        # REJECT REQUEST
        # ---------------------------------------------

        elif new_status == "rejected":

            if current_status not in ["pending", "approved"]:
                raise HTTPException(
                    status_code=400,
                    detail="This request cannot be rejected."
                )

            blood_request.status = "rejected"

        # ---------------------------------------------
        # FULFIL REQUEST / ISSUE BLOOD
        # ---------------------------------------------

        elif new_status == "fulfilled":

            if current_status != "approved":
                raise HTTPException(
                    status_code=400,
                    detail="Approve the request before issuing blood."
                )

            # Lock matching inventory records.
            inventory_records = (
                db.query(LiveInventory)
                .filter(
                    LiveInventory.blood_group == blood_request.blood_group,
                    LiveInventory.component == blood_request.component
                )
                .order_by(LiveInventory.id)
                .with_for_update()
                .all()
            )

            if not inventory_records:
                raise HTTPException(
                    status_code=404,
                    detail="No inventory record exists for this blood group and component."
                )

            total_stock = sum(
                max(0, record.current_stock)
                for record in inventory_records
            )

            requested_units = blood_request.requested_units

            if total_stock < requested_units:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient stock. Available: {total_stock}, "
                        f"Requested: {requested_units}."
                    )
                )

            # Deduct stock across matching records.
            remaining_units = requested_units

            for record in inventory_records:

                if remaining_units <= 0:
                    break

                available_units = max(0, record.current_stock)

                units_to_deduct = min(
                    available_units,
                    remaining_units
                )

                record.current_stock -= units_to_deduct
                remaining_units -= units_to_deduct

            # Record the issue.
            transaction = InventoryTransaction(
                batch_id=None,
                blood_group=blood_request.blood_group,
                component=blood_request.component,
                transaction_type="issue",
                units=requested_units,
                notes=f"Fulfilled blood request ID: {blood_request.id}"
            )

            db.add(transaction)

            blood_request.status = "fulfilled"

        # ---------------------------------------------
        # COMMIT ALL CHANGES TOGETHER
        # ---------------------------------------------

        db.commit()
        db.refresh(blood_request)

        return blood_request

    except HTTPException:
        db.rollback()
        raise

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Failed to update request: {str(error)}"
        )
