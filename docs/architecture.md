# SmartBlood — System Architecture

## 1. Overview

SmartBlood follows a layered architecture that connects a Next.js frontend, a FastAPI backend, a MySQL database, and a Python-based machine learning module.

The system combines blood demand forecasting, SHAP-based explainability, and multi-risk inventory assessment to support blood bank inventory decision-making.

The frontend communicates with the backend through REST APIs. The backend retrieves data from MySQL, invokes the existing machine learning functions, processes the results, and returns structured responses to the frontend.

## 2. High-Level Architecture

```text
                         USER
                           |
                           v
                +----------------------+
                |   Next.js Frontend   |
                |                      |
                | Dashboard            |
                | Inventory            |
                | Forecast             |
                | Risk Analysis        |
                | Explainability       |
                | Requests             |
                +----------------------+
                           |
                           | HTTP / REST API
                           v
                +----------------------+
                |    FastAPI Backend   |
                |                      |
                | API Routes           |
                | Request Validation   |
                | Backend Services     |
                +----------------------+
                      |           |
                      |           |
                      v           v
             +----------------+  +----------------------+
             |    MySQL DB    |  | Machine Learning     |
             |                |  | Module               |
             | Historical     |  |                      |
             | Blood Data     |  | XGBoost Forecasting  |
             | Live Inventory |  | SHAP Explainability  |
             | Inventory      |  | Multi-Risk Engine    |
             | Batches        |  |                      |
             | Blood Requests |  +----------------------+
             | Transactions   |
             +----------------+
                           |
                           v
                  Structured API
                     Responses
                           |
                           v
                   Next.js Frontend
```

## 3. Frontend Layer

**Technology:** Next.js, React, JavaScript and Tailwind CSS.

The frontend provides the user interface for accessing SmartBlood features.

Main application pages:

| Page | Responsibility |
|---|---|
| Dashboard | Displays inventory statistics, predicted demand, shortage counts and near-expiry information |
| Inventory | Displays available stock by blood group and component |
| Forecast | Presents predicted blood demand |
| Risk Analysis | Displays shortage, excess and expiry risk assessments with recommended actions |
| Explainability | Presents SHAP-based explanations of model predictions |
| Requests | Supports creating, reviewing and fulfilling blood requests |

The frontend uses the API service layer to communicate with FastAPI rather than implementing machine learning or database operations directly.

## 4. Backend Layer

**Technology:** Python and FastAPI.

The backend acts as the application and integration layer between the frontend, database and machine learning module.

### 4.1 API Routes

The route modules are located in:

```text
backend/routes/
├── forecast.py
├── risk.py
├── explanation.py
├── inventory.py
└── requests.py
```

Responsibilities:

- `forecast.py`: Handles blood demand forecasting requests.
- `risk.py`: Handles inventory risk assessment requests.
- `explanation.py`: Provides SHAP-based prediction explanations.
- `inventory.py`: Provides inventory summary information.
- `requests.py`: Handles blood request creation and status updates.

The dashboard endpoint is implemented in `backend/main.py`.

### 4.2 Backend Services

The service modules are located in:

```text
backend/services/
├── data_service.py
├── forecast_service.py
├── risk_service.py
├── explanation_service.py
└── inventory_service.py
```

These services separate data retrieval and application logic from the API route definitions.

Their responsibilities include:

- Retrieving historical blood data and live inventory from MySQL.
- Preparing input data for machine learning operations.
- Calling the existing forecasting and risk assessment functions.
- Preparing SHAP explanation responses.
- Calculating inventory summaries.

### 4.3 Database Connection

The backend uses SQLAlchemy for database interaction and PyMySQL as the MySQL driver.

Database connection settings are loaded from environment variables using Python-dotenv.

The connection and session configuration are implemented in:

```text
backend/config.py
backend/database.py
```

## 5. Machine Learning Layer

**Technology:** Python, Pandas, NumPy, XGBoost and SHAP.

The machine learning module is located in:

```text
ml/src/
├── config.py
├── forecasting.py
├── explainability.py
├── risk_engine.py
└── integration.py
```

### 5.1 Demand Forecasting

The forecasting module loads the previously trained XGBoost model and its feature configuration.

It generates seven-day demand forecasts for the selected blood group and component.

### 5.2 SHAP Explainability

The explainability module uses SHAP to calculate feature contributions to model predictions.

The backend exposes these explanations through the explanation API.

### 5.3 Multi-Risk Inventory Assessment

The risk engine evaluates:

- Shortage risk
- Excess inventory risk
- Expiry-related risk

The assessment uses forecast demand, inventory information and historical inventory patterns.

Expiry exposure is an aggregate historical-wastage estimate because the historical dataset does not contain individual batch expiry information.

### 5.4 ML Integration

The integration module coordinates forecasting, risk assessment and explainability.

The main functions include:

```python
forecast_blood_demand()
assess_blood_inventory()
explain_prediction()
run_smartblood_analysis()
```

The backend reuses this existing ML implementation instead of maintaining a separate forecasting model or duplicating the machine learning logic.

## 6. Database Layer

**Technology:** MySQL.

SmartBlood uses the following database tables:

| Table | Purpose |
|---|---|
| `historical_blood_data` | Stores historical demand, collection, issue, stock, expiry and emergency information |
| `live_inventory` | Stores current stock by blood group and component |
| `inventory_batches` | Stores batch quantities, collection dates, expiry dates and batch status |
| `blood_requests` | Stores blood requests and their approval or fulfilment status |
| `inventory_transactions` | Records collection, issue, expiry and adjustment transactions |

Database models are defined in:

```text
backend/db_models.py
```

### Inventory Updates Through Requests

When an approved blood request is fulfilled:

1. The backend retrieves and locks the request record.
2. It verifies that the request is approved.
3. It retrieves and locks the matching inventory records.
4. It checks whether sufficient stock is available.
5. It deducts the requested units from live inventory.
6. It records an issue transaction.
7. It updates the request status to fulfilled.
8. It commits the database transaction.

If sufficient stock is unavailable, fulfilment is rejected and the database changes are rolled back.

This ensures that successful request fulfilment is reflected in both inventory and transaction records.

## 7. Main Data Flows

### 7.1 Forecasting Flow

```text
User selects blood group and component
                 |
                 v
        Frontend sends API request
                 |
                 v
        FastAPI forecast route
                 |
                 v
        Backend retrieves historical data
                 |
                 v
        Forecast service
                 |
                 v
        ML integration module
                 |
                 v
        Trained XGBoost model
                 |
                 v
        Seven-day demand forecast
                 |
                 v
        Structured API response
                 |
                 v
        Frontend forecast visualization
```

### 7.2 Inventory Risk Assessment Flow

```text
User requests risk assessment
                 |
                 v
        FastAPI risk route
                 |
                 v
        Retrieve historical data
        and current inventory
                 |
                 v
        Backend risk service
                 |
                 v
        ML multi-risk engine
                 |
                 v
        Shortage / Excess / Expiry
                 |
                 v
        Overall risk and explanations
                 |
                 v
        Frontend risk dashboard
```

### 7.3 Explainability Flow

```text
User selects blood group and component
                 |
                 v
        Explanation API
                 |
                 v
        Retrieve historical data
                 |
                 v
        Explanation service
                 |
                 v
        ML forecasting and SHAP modules
                 |
                 v
        Feature contributions
                 |
                 v
        Frontend explanation view
```

### 7.4 Blood Request Flow

```text
User creates blood request
                 |
                 v
        POST /requests
                 |
                 v
        Store request in MySQL
                 |
                 v
        Request is reviewed
                 |
          +------+------+
          |             |
          v             v
       Approve        Reject
          |
          v
       Fulfil request
          |
          v
       Check available stock
          |
       +--+----------+
       |             |
       v             v
   Sufficient     Insufficient
     stock          stock
       |             |
       v             v
   Deduct stock   Reject fulfilment
       |
       v
   Record issue transaction
       |
       v
   Update request status
```

## 8. API Communication

The frontend communicates with the FastAPI backend using HTTP requests.

Main API operations include:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard` | Retrieves dashboard statistics |
| GET | `/forecast` | Generates blood demand forecasts |
| GET | `/risk` | Retrieves inventory risk assessments |
| GET | `/explanation` | Retrieves SHAP explanations |
| GET | `/inventory/summary` | Retrieves inventory summaries |
| GET | `/requests` | Retrieves blood requests |
| POST | `/requests` | Creates a blood request |
| PATCH | `/requests/{id}/status` | Updates a request's status |

The backend also provides interactive API documentation through FastAPI Swagger UI.

## 9. Configuration and Security

- Database credentials are stored in environment variables.
- The actual `.env` file must not be committed to GitHub.
- The frontend communicates with the backend through a configurable API base URL.
- CORS is configured for the local frontend development origins.
- The trained model and feature configuration are loaded from saved artifacts.

## 10. Architecture Summary

SmartBlood separates its responsibilities into four main layers:

1. **Frontend:** User interface and data visualization.
2. **Backend:** API handling, validation, database access and integration.
3. **Machine Learning:** Demand forecasting, SHAP explainability and inventory risk assessment.
4. **Database:** Historical data, current inventory, batches, requests and transactions.

This separation allows the machine learning logic to remain reusable while the backend manages application data and the frontend presents the resulting information.