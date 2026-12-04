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
│   ├── services/
│   ├── config.py
│   ├── database.py
│   ├── db_models.py
│   ├── init_db.py
│   ├── main.py
│   └── requirements.txt
│
├── docs/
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
│   └── requirements.txt
│
├── src/
│   ├── app/
│   ├── components/
│   ├── lib/
│   └── services/
│
├── public/
├── package.json
├── package-lock.json
└── README.md
```

## Machine Learning Workflow

The machine learning component uses historical blood demand and inventory data to develop a forecasting and risk assessment workflow.

1. **Exploratory Data Analysis:** Examines historical blood demand, collection, issue, stock, expiry, and emergency request patterns.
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

The backend loads these saved artifacts to generate forecasts. It does not need to independently retrain or reimplement the forecasting model for normal API requests.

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

Interactive API documentation is available through FastAPI's Swagger UI at:

```text
http://127.0.0.1:8000/docs
```

## Database

SmartBlood uses MySQL to store historical blood data, current inventory, inventory batches, blood requests, and inventory transactions.

SQLAlchemy is used for database interaction, with PyMySQL as the MySQL driver.

Database connection settings are supplied through environment variables. Create a `backend/.env` file using the following structure:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=smartblood
DB_USER=smartblood_app
DB_PASSWORD=your_password
```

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

### 2. Set Up the Database

Create a MySQL database named:

```sql
CREATE DATABASE smartblood;
```

Configure the database connection variables in `backend/.env`.

Install backend dependencies:

```bash
cd backend
pip install -r requirements.txt
```

Initialize the database tables:

```bash
python init_db.py
```

The historical data and inventory data must also be imported into the database before using the forecasting and inventory endpoints.

### 3. Start the Backend

From the `backend/` directory, run:

```bash
uvicorn main:app --reload
```

The backend will be available at:

```text
http://127.0.0.1:8000
```

### 4. Start the Frontend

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

## Project Objective

The objective of SmartBlood is to support better blood inventory planning through machine learning-based demand forecasting and explainable inventory risk assessment.

By combining predictive analytics with inventory information, the system aims to help identify potential shortages, excess stock, and expiry-related risks, supporting more informed inventory management decisions.

## Disclaimer

SmartBlood is an academic project and a decision-support prototype. Its forecasts and risk assessments are intended to support inventory planning and should not replace professional medical judgment or established blood bank procedures.