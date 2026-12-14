# SmartBlood

### An Explainable Machine Learning Framework for Blood Demand Forecasting and Multi-Risk Inventory Decision Support

SmartBlood is a machine learning-based blood bank inventory decision-support system designed to forecast blood demand and identify potential inventory risks. It combines demand forecasting, explainable AI, and inventory risk assessment through a web-based dashboard.

The system uses historical blood data to predict future demand for different blood groups and blood components. It also provides SHAP-based explanations to help users understand the factors influencing predictions and evaluates inventory conditions for shortage, excess stock, and expiry risks.

## Key Features

- **Blood Demand Forecasting:** Predicts blood demand for different blood groups and components over a 7-day forecast horizon.
- **Explainable AI:** Uses SHAP (SHapley Additive exPlanations) to explain model predictions and identify influential features.
- **Inventory Risk Assessment:** Evaluates shortage, excess inventory, and expiry-related risks.
- **Inventory Management:** Displays current stock information and supports inventory updates through fulfilled blood requests.
- **Blood Request Management:** Supports creating, reviewing, approving, rejecting, and fulfilling blood requests.
- **Dashboard:** Presents inventory statistics, predicted demand, shortages, and near-expiry information.
- **Data-Driven Insights:** Connects machine learning outputs with backend services and a MySQL database.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, Tailwind CSS |
| Charts and Visualization | Recharts |
| Backend | Python, FastAPI |
| Machine Learning | Pandas, NumPy, Scikit-learn, XGBoost |
| Explainability | SHAP |
| Database | MySQL |
| Database Integration | SQLAlchemy, PyMySQL |
| Configuration | Python-dotenv |

## Project Structure

```text
SmartBlood/
│
├── backend/
│   ├── routes/
│   ├── schemas/
│   ├── services/
│   ├── tests/
│   ├── config.py
│   ├── database.py
│   ├── db_models.py
│   ├── import_historical_data.py
│   ├── init_db.py
│   ├── seed_live_inventory.py
│   ├── main.py
│   └── requirements.txt
│
├── docs/
│   ├── screenshots/
│   │   ├── dashboard.png
│   │   ├── forecast.png
│   │   ├── risk-analysis.png
│   │   ├── explainability.png
│   │   ├── inventory.png
│   │   └── requests.png
│   │
│   ├── architecture.md
│   ├── api-contract.md
│   └── ML_Methodology.md
│
├── ml/
│   ├── data/
│   │   ├── raw/
│   │   ├── processed/
│   │   └── features/
│   ├── notebook/
│   ├── outputs/
│   │   ├── models/
│   │   ├── reports/
│   │   ├── results/
│   │   └── risk_engine/
│   ├── src/
│   ├── readme.md
│   └── requirements.txt
│
├── src/
│   ├── app/
│   ├── components/
│   └── services/
│
├── public/
├── package.json
├── package-lock.json
└── README.md
```

## System Architecture

The following diagram illustrates the interaction between the
frontend, backend, machine learning module, and database.

![SmartBlood System Architecture](docs/screenshots/architecture.png)

For detailed information, see
[System Architecture Documentation](docs/architecture.md).


## Machine Learning Workflow

The machine learning component uses historical blood demand and inventory data to develop a forecasting and risk assessment workflow.

1. **Exploratory Data Analysis:** Examines historical blood demand, collection, issued units, stock, expiry, and emergency request patterns.
2. **Feature Engineering:** Creates lag-based, rolling-window, date-based, and categorical features for forecasting.
3. **Model Training:** Uses an XGBoost regression model to predict blood demand.
4. **Model Evaluation:** Evaluates forecasting performance using metrics such as MAE, RMSE, MAPE, and WAPE.
5. **Explainability:** Uses SHAP to explain individual predictions and overall feature importance.
6. **Inventory Risk Assessment:** Evaluates potential shortage, excess stock, and expiry-related risks using forecast and inventory information.

The trained model and feature configuration are saved in:

```text
ml/outputs/models/
├── smartblood_xgboost_model.pkl
└── smartblood_xgboost_features.pkl
```

The backend loads these saved artifacts to generate forecasts. It does not independently retrain or reimplement the forecasting model for normal API requests.

## Backend API

The FastAPI backend connects the frontend, machine learning services, and MySQL database.

The main API endpoints include:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | API status |
| GET | `/dashboard` | Dashboard statistics |
| GET | `/forecast` | Blood demand forecasting |
| GET | `/risk` | Inventory risk assessment |
| GET | `/explanation` | SHAP-based prediction explanation |
| GET | `/inventory/summary` | Inventory summary |
| GET | `/requests` | Retrieve blood requests |
| POST | `/requests` | Create a blood request |
| PATCH | `/requests/{id}/status` | Update request status |

Interactive API documentation is available through FastAPI's Swagger UI:

```text
http://127.0.0.1:8000/docs
```

## Database

SmartBlood uses MySQL to store:

- Historical blood data
- Live inventory
- Inventory batches
- Blood requests
- Inventory transactions

SQLAlchemy is used for database interaction, with PyMySQL as the MySQL driver.

### Database Configuration

Create a MySQL database named:

```sql
CREATE DATABASE smartblood;
```

Create a `backend/.env` file with your database connection settings:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=smartblood
DB_USER=smartblood_app
DB_PASSWORD=your_password
```

Replace `your_password` with your actual MySQL database password.

Do not commit the actual `.env` file or database credentials to GitHub.

## Getting Started

### Prerequisites

Install the following before running the project:

- Node.js and npm
- Python
- MySQL Server
- Git

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd SmartBlood
```

Replace `<your-repository-url>` with your GitHub repository URL.

### 2. Install Python Dependencies

From the project root, install the machine learning and backend dependencies:

```bash
pip install -r ml/requirements.txt
pip install -r backend/requirements.txt
```

The ML requirements include notebook and visualization dependencies, while the backend requirements include API, database, and machine learning runtime dependencies.

### 3. Set Up the Database

Create the MySQL database and configure the connection settings in `backend/.env` as described above.

Navigate to the backend directory:

```bash
cd backend
```

Initialize the database tables:

```bash
python init_db.py
```

This creates the database tables defined by the SQLAlchemy models. It does not import historical CSV records or populate initial live inventory.

### 4. Import Historical Data

From the `backend/` directory, run:

```bash
python import_historical_data.py --execute
```

The script reads the historical dataset from:

```text
ml/data/raw/smartblood_dataset_2023_2024.csv
```

Before importing, it asks for confirmation. Enter the exact uppercase text:

```text
IMPORT
```

The importer checks existing records and skips duplicates rather than inserting them again.

The script reports:

- Total CSV records
- Inserted records
- Skipped records

**Note:** This script imports historical records into `historical_blood_data` only. It does not populate `live_inventory` or `inventory_batches`.

After importing historical data, initialize the live inventory by running:

```bash
python seed_live_inventory.py
```

### 5. Start the Backend

From the `backend/` directory, run:

```bash
uvicorn main:app --reload
```

The backend will be available at:

```text
http://127.0.0.1:8000
```

### 6. Start the Frontend

Open a separate terminal and navigate to the project root:

```bash
cd SmartBlood
```

Install frontend dependencies:

```bash
npm install
```

Start the Next.js development server:

```bash
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

## Frontend Pages

The SmartBlood dashboard provides the following main sections:

- **Dashboard:** Overview of blood inventory and demand statistics.
- **Inventory:** Current stock information for blood groups and components.
- **Forecast:** Visualizes predicted blood demand.
- **Risk Analysis:** Displays inventory risk assessments and recommended actions.
- **Explainability:** Presents SHAP-based explanations of model predictions.
- **Requests:** Manages blood requests and their fulfilment status.

## Application Screenshots

### 1. Dashboard

Provides an overview of blood inventory, predicted demand, shortage statistics, and near-expiry information.

![SmartBlood Dashboard](docs/screenshots/dashboard.png)

### 2. Blood Demand Forecasting

Displays machine learning-based blood demand predictions for different blood groups and components over a 7-day forecast horizon.

![Blood Demand Forecast](docs/screenshots/forecast.png)

### 3. Inventory Risk Analysis

Presents shortage, excess inventory, and expiry risk assessments along with recommended inventory actions.

![Inventory Risk Analysis](docs/screenshots/risk-analysis.png)

### 4. Explainable AI

Displays SHAP-based explanations to illustrate the features influencing blood demand predictions.

![SHAP Explainability](docs/screenshots/explainability.png)

### 5. Inventory Management

Displays current blood inventory information across different blood groups and components.

![Blood Inventory](docs/screenshots/inventory.png)

### 6. Blood Request Management

Provides an interface for creating, reviewing, approving, rejecting, and managing blood requests.

![Blood Requests](docs/screenshots/requests.png)

## Project Objective

The objective of SmartBlood is to support better blood inventory planning through machine learning-based demand forecasting and explainable inventory risk assessment.

By combining predictive analytics with inventory information, the system aims to help identify potential shortages, excess stock, and expiry-related risks, supporting more informed inventory management decisions.

## Disclaimer

SmartBlood is an academic project and a decision-support prototype. Its forecasts and risk assessments are intended to support inventory planning and should not replace professional medical judgment or established blood bank procedures.