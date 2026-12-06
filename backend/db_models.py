
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Date,
    DateTime,
    ForeignKey,
    Enum,
    Text,
    func
)

from database import Base


# =========================================================
# 1. HISTORICAL BLOOD DATA
# =========================================================

class HistoricalBloodData(Base):

    __tablename__ = "historical_blood_data"

    id = Column(Integer, primary_key=True, index=True)

    date = Column(Date, nullable=False, index=True)

    blood_group = Column(String(5), nullable=False, index=True)

    component = Column(String(30), nullable=False, index=True)

    demand = Column(Float, nullable=False, default=0)

    collected = Column(Float, nullable=False, default=0)

    issued = Column(Float, nullable=False, default=0)

    opening_stock = Column(Float, nullable=False, default=0)

    closing_stock = Column(Float, nullable=False, default=0)

    expired = Column(Float, nullable=False, default=0)

    emergency = Column(Float, nullable=False, default=0)


# =========================================================
# 2. LIVE INVENTORY
# =========================================================


class LiveInventory(Base):

    __tablename__ = "live_inventory"

    id = Column(Integer, primary_key=True, index=True)

    blood_group = Column(String(5), nullable=False, index=True)

    component = Column(String(30), nullable=False, index=True)

    current_stock = Column(Integer, nullable=False, default=0)

    stock_as_of_date = Column(Date, nullable=False)

    updated_at = Column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now()
    )


# =========================================================
# 3. INVENTORY BATCHES
# =========================================================

class InventoryBatch(Base):

    __tablename__ = "inventory_batches"

    id = Column(Integer, primary_key=True, index=True)

    blood_group = Column(String(5), nullable=False, index=True)

    component = Column(String(30), nullable=False, index=True)

    units = Column(Integer, nullable=False)

    collection_date = Column(Date, nullable=False)

    expiry_date = Column(Date, nullable=False, index=True)

    status = Column(
        Enum("available", "issued", "expired"),
        nullable=False,
        default="available"
    )


# =========================================================
# 4. BLOOD REQUESTS
# =========================================================


class BloodRequest(Base):

    __tablename__ = "blood_requests"

    id = Column(Integer, primary_key=True, index=True)

    patient_name = Column(String(100), nullable=False)

    hospital_name = Column(String(150), nullable=False)

    blood_group = Column(String(5), nullable=False, index=True)

    component = Column(String(30), nullable=False, index=True)

    requested_units = Column(Integer, nullable=False)

    priority = Column(
        Enum("Normal", "Urgent", "Emergency"),
        nullable=False,
        default="Normal"
    )

    contact = Column(String(30), nullable=False)

    status = Column(
        Enum("pending", "approved", "rejected", "fulfilled"),
        nullable=False,
        default="pending"
    )

    request_date = Column(DateTime, server_default=func.now(), nullable=False)
    required_date = Column(Date, nullable=False)
    notes = Column(Text, nullable=True)


# =========================================================
# 5. INVENTORY TRANSACTIONS
# =========================================================

class InventoryTransaction(Base):

    __tablename__ = "inventory_transactions"

    id = Column(Integer, primary_key=True, index=True)

    batch_id = Column(
        Integer,
        ForeignKey("inventory_batches.id"),
        nullable=True
    )

    blood_group = Column(String(5), nullable=False)

    component = Column(String(30), nullable=False)

    transaction_type = Column(
        Enum("collection", "issue", "expiry", "adjustment"),
        nullable=False
    )

    units = Column(Integer, nullable=False)

    transaction_date = Column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )

    notes = Column(Text, nullable=True)
