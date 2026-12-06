
import argparse

from database import SessionLocal
from services.data_service import import_historical_csv


def main():
    parser = argparse.ArgumentParser(
        description="Import historical SmartBlood CSV data into MySQL."
    )

    parser.add_argument(
        "--execute",
        action="store_true",
        help="Confirm that the database import should be executed."
    )

    args = parser.parse_args()

    if not args.execute:
        print("Import not started.")
        print(
            "To import historical data, run: "
            "python import_historical_data.py --execute"
        )
        return

    print("SmartBlood Historical Data Import")
    print("---------------------------------")
    print("This operation may insert records into MySQL.")
    print("Existing records will be skipped.")

    confirmation = input(
        "\nType IMPORT to continue: "
    ).strip()

    if confirmation != "IMPORT":
        print("Import cancelled.")
        return

    try:
        with SessionLocal() as db:
            result = import_historical_csv(db)

        print("\nImport completed successfully.")
        print(f"CSV records: {result['total_csv_records']}")
        print(f"Inserted records: {result['inserted_records']}")
        print(f"Skipped records: {result['skipped_records']}")

    except Exception as error:
        print("\nHistorical data import failed.")
        print(f"Error: {error}")
        raise


if __name__ == "__main__":
    main()
