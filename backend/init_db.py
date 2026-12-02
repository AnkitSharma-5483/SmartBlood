
from database import engine, Base

# Import all database models so SQLAlchemy registers them.
import db_models


def initialize_database():
    print("Initializing SmartBlood database...")

    try:
        Base.metadata.create_all(bind=engine)

        print("Database tables created successfully!")

        print("\nRegistered tables:")

        for table_name in Base.metadata.tables:
            print(f"- {table_name}")

    except Exception as error:
        print("Database initialization failed.")
        print(f"Error: {error}")


if __name__ == "__main__":
    initialize_database()
