
from sqlalchemy import text

from database import SessionLocal


def seed_live_inventory():

    print("Initializing live inventory from historical data...")

    try:
        with SessionLocal() as db:

            historical_count = db.execute(
                text("SELECT COUNT(*) FROM historical_blood_data")
            ).scalar_one()

            if historical_count == 0:
                raise ValueError(
                    "No historical data found. Import historical data first."
                )

            result = db.execute(
                text("""
                    INSERT INTO live_inventory (
                        blood_group,
                        component,
                        current_stock,
                        stock_as_of_date
                    )
                    SELECT
                        h.blood_group,
                        h.component,
                        CAST(ROUND(h.closing_stock) AS SIGNED),
                        h.date
                    FROM historical_blood_data h
                    INNER JOIN (
                        SELECT
                            blood_group,
                            component,
                            MAX(date) AS latest_date
                        FROM historical_blood_data
                        GROUP BY blood_group, component
                    ) latest
                        ON h.blood_group = latest.blood_group
                        AND h.component = latest.component
                        AND h.date = latest.latest_date
                    WHERE NOT EXISTS (
                        SELECT 1
                        FROM live_inventory li
                        WHERE li.blood_group = h.blood_group
                          AND li.component = h.component
                    )
                """)
            )

            db.commit()

            total_records = db.execute(
                text("SELECT COUNT(*) FROM live_inventory")
            ).scalar_one()

            print("\\nLive inventory initialization completed.")
            print(f"New records inserted: {result.rowcount}")
            print(f"Total inventory records: {total_records}")

    except Exception as error:
        print("\\nLive inventory initialization failed.")
        print(f"Error: {error}")
        raise


if __name__ == "__main__":
    seed_live_inventory()
