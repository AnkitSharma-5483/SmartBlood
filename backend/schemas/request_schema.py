
from datetime import datetime, date
from typing import Optional, Literal

from pydantic import BaseModel, Field, ConfigDict


BloodGroup = Literal[
    "A+", "A-", "B+", "B-",
    "AB+", "AB-", "O+", "O-"
]

Component = Literal[
    "RBC", "Platelets", "Plasma"
]

Priority = Literal[
    "Normal", "Urgent", "Emergency"
]


class BloodRequestCreate(BaseModel):

    patient_name: str = Field(min_length=2, max_length=100)

    hospital_name: str = Field(min_length=2, max_length=150)

    blood_group: BloodGroup

    component: Component

    requested_units: int = Field(gt=0)

    priority: Priority = "Normal"

    contact: str = Field(min_length=5, max_length=30)

    required_date: date

    notes: Optional[str] = None


class BloodRequestResponse(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_name: str
    hospital_name: str
    blood_group: str
    component: str
    requested_units: int
    priority: str
    contact: str
    status: str
    request_date: datetime
    required_date: date
    notes: Optional[str] = None


class BloodRequestStatusUpdate(BaseModel):

    status: Literal[
        "approved",
        "rejected",
        "fulfilled"
    ]
