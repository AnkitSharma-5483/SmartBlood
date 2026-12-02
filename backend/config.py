
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL

# Backend directory
BASE_DIR = Path(__file__).resolve().parent

# Project root directory
PROJECT_ROOT = BASE_DIR.parent

# Load environment variables
load_dotenv(BASE_DIR / ".env")

# Database configuration
DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_PORT = int(os.getenv("DB_PORT", "3306"))
DB_NAME = os.getenv("DB_NAME", "smartblood")
DB_USER = os.getenv("DB_USER", "smartblood_app")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")

# Safely construct SQLAlchemy database URL
DATABASE_URL = URL.create(
    drivername="mysql+pymysql",
    username=DB_USER,
    password=DB_PASSWORD,
    host=DB_HOST,
    port=DB_PORT,
    database=DB_NAME
)
