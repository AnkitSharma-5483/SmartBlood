
import pandas as pd

from sqlalchemy import text
from sqlalchemy.orm import Session
from pathlib import Path

from config import PROJECT_ROOT


# =========================================================
# 1. FETCH HISTORICAL BLOOD DATA
# =========================================================

def get_historical_blood_data(
    db: Session,
    blood_group: str = None,
    component: str = None
):
    """
    Fetch historical blood records from MySQL.

    Returns:
        Pandas DataFrame containing historical records.
    """

    query = """
        SELECT
            date,
            blood_group,
            component,
            demand,
            collected,
            issued,
            opening_stock,
            closing_stock,
            expired,
            emergency
        FROM historical_blood_data
    """

    conditions = []
    params = {}

    if blood_group:
        conditions.append("blood_group = :blood_group")
        params["blood_group"] = blood_group

    if component:
        conditions.append("component = :component")
        params["component"] = component

    if conditions:
        query += " WHERE " + " AND ".join(conditions)

    query += " ORDER BY date ASC"

    result = pd.read_sql_query(
        text(query),
        db.connection(),
        params=params
    )

    return result


# =========================================================
# 2. FETCH CURRENT INVENTORY
# =========================================================

def get_live_inventory_data(
    db: Session,
    blood_group: str = None,
    component: str = None
):
    """
    Fetch current blood inventory from MySQL.

    Returns:
        Pandas DataFrame containing current stock.
    """

    query = """
        SELECT
            blood_group,
            component,
            current_stock,
            stock_as_of_date,
            updated_at
        FROM live_inventory
    """

    conditions = []
    params = {}

    if blood_group:
        conditions.append("blood_group = :blood_group")
        params["blood_group"] = blood_group

    if component:
        conditions.append("component = :component")
        params["component"] = component

    if conditions:
        query += " WHERE " + " AND ".join(conditions)

    query += " ORDER BY blood_group, component"

    result = pd.read_sql_query(
        text(query),
        db.connection(),
        params=params
    )

    return result



def import_historical_csv(db: Session, csv_path=None):
    """Import historical blood data from CSV without duplicating records."""

    if csv_path is None:
        csv_path = (
            PROJECT_ROOT
            / "ml"
            / "data"
            / "raw"
            / "smartblood_dataset_2023_2024.csv"
        )

    csv_path = Path(csv_path)

    if not csv_path.exists():
        raise FileNotFoundError(f"CSV file not found: {csv_path}")

    data = pd.read_csv(csv_path)

    # Normalize column names
    data.columns = data.columns.str.strip().str.lower()

    required_columns = [
        "date", "blood_group", "component", "demand",
        "collected", "issued", "opening_stock",
        "closing_stock", "expired", "emergency"
    ]

    missing = [
        col for col in required_columns
        if col not in data.columns
    ]

    if missing:
        raise ValueError(f"Missing CSV columns: {missing}")

    data = data[required_columns].copy()

    # Clean and validate blood group and component values
    data["blood_group"] = data["blood_group"].astype("string").str.strip()
    data["component"] = data["component"].astype("string").str.strip()

    if (
        data["blood_group"].isna().any()
        or data["component"].isna().any()
        or data["blood_group"].eq("").any()
        or data["component"].eq("").any()
    ):
        raise ValueError("CSV contains empty blood group or component values.")

    # Validate dates
    data["date"] = pd.to_datetime(
        data["date"], errors="coerce"
    )

    # Validate numeric columns
    numeric_columns = [
        "demand", "collected", "issued",
        "opening_stock", "closing_stock",
        "expired", "emergency"
    ]

    for col in numeric_columns:
        data[col] = pd.to_numeric(
            data[col], errors="coerce"
        )

    if data.isnull().any().any():
        raise ValueError("CSV contains missing or invalid values.")

    if (data[numeric_columns] < 0).any().any():
        raise ValueError("CSV contains negative inventory values.")

    # Convert dates to Python date objects
    data["date"] = data["date"].dt.date

    # Prevent duplicates within the CSV
    if data.duplicated(
        subset=["date", "blood_group", "component"]
    ).any():
        raise ValueError("CSV contains duplicate historical records.")

    # Retrieve existing database keys
    existing = db.execute(
        text("""
            SELECT date, blood_group, component
            FROM historical_blood_data
        """)
    ).fetchall()

    existing_keys = {
        (row.date, row.blood_group, row.component)
        for row in existing
    }

    # Select only records not already in the database
    new_records = []

    for record in data.to_dict(orient="records"):
        key = (
            record["date"],
            record["blood_group"],
            record["component"]
        )

        if key not in existing_keys:
            new_records.append({
                col: (
                    float(record[col])
                    if col in numeric_columns
                    else record[col]
                )
                for col in required_columns
            })

    # Insert new records
    if new_records:
        db.execute(
            text("""
                INSERT INTO historical_blood_data (
                    date, blood_group, component,
                    demand, collected, issued,
                    opening_stock, closing_stock,
                    expired, emergency
                )
                VALUES (
                    :date, :blood_group, :component,
                    :demand, :collected, :issued,
                    :opening_stock, :closing_stock,
                    :expired, :emergency
                )
            """),
            new_records
        )

    db.commit()

    return {
        "total_csv_records": len(data),
        "inserted_records": len(new_records),
        "skipped_records": len(data) - len(new_records)
    }
