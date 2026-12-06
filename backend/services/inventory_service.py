
import pandas as pd


# =========================================================
# 1. PREPARE INVENTORY DATA
# =========================================================

def prepare_inventory_summary(inventory_data: pd.DataFrame):
    """
    Prepare a summary of current blood inventory.

    Parameters:
        inventory_data:
            DataFrame containing inventory records.

    Returns:
        Dictionary containing inventory summary.
    """

    if not isinstance(inventory_data, pd.DataFrame):
        raise TypeError(
            "Inventory data must be a Pandas DataFrame."
        )

    if inventory_data.empty:
        return {
            "total_units": 0,
            "blood_groups": [],
            "total_records": 0,
            "inventory": []
        }

    required_columns = [
        "blood_group",
        "component",
        "current_stock"
    ]

    missing_columns = [
        column
        for column in required_columns
        if column not in inventory_data.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing inventory columns: {missing_columns}"
        )

    data = inventory_data.copy()

    data["current_stock"] = pd.to_numeric(
        data["current_stock"],
        errors="coerce"
    ).fillna(0)

    data["current_stock"] = data["current_stock"].clip(lower=0)

    # ---------------------------------------------
    # Group inventory by blood group and component
    # ---------------------------------------------

    grouped = (
        data.groupby(
            ["blood_group", "component"],
            as_index=False
        )["current_stock"]
        .sum()
    )

    # ---------------------------------------------
    # Calculate inventory summary
    # ---------------------------------------------

    total_units = int(
        grouped["current_stock"].sum()
    )

    blood_groups = sorted(
        grouped["blood_group"].dropna().unique().tolist()
    )

    inventory = grouped.to_dict(orient="records")

    return {
        "total_units": total_units,
        "blood_groups": blood_groups,
        "total_records": len(inventory),
        "inventory": inventory
    }
