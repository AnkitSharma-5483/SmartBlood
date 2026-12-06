# SmartBlood — Machine Learning Module

The `ml/` directory contains the machine learning workflow for SmartBlood. It covers historical blood data analysis, feature engineering, demand forecasting, SHAP explainability, inventory risk assessment, and integration of the trained model with the backend.

The module provides the forecasting and analytical logic used by the SmartBlood application.

## 1. Machine Learning Workflow

The ML workflow is organized into the following stages:

### 1.1 Exploratory Data Analysis

The historical dataset is examined to understand blood demand, collection, issued units, inventory levels, expiry and emergency patterns.

Notebook:

```text
notebook/01_EDA_SmartBlood_Final.ipynb
```

### 1.2 Feature Engineering

Time-series and categorical features are prepared for the forecasting model. These include lag-based demand features, rolling demand statistics, calendar features, blood groups and blood components.

Notebook:

```text
notebook/02_Feature_Engineering_SmartBlood.ipynb
```

### 1.3 Demand Forecasting

An XGBoost regression model is trained to predict blood demand for different blood group and component combinations.

The workflow also compares forecasting performance against baseline models.

Notebook:

```text
notebook/03_Forecasting_xgboost_SmartBlood.ipynb
```

### 1.4 Model Explainability

SHAP is used to explain model predictions and understand how input features contribute to predicted blood demand.

The explainability workflow includes global feature importance and individual prediction explanations.

Notebook:

```text
notebook/04_SHAP.ipynb
```

### 1.5 Multi-Risk Inventory Assessment

The risk engine evaluates three inventory risk categories:

- **Shortage Risk:** Identifies potential insufficient stock relative to forecast demand and safety-stock requirements.
- **Excess Risk:** Identifies inventory levels that are substantially higher than forecast requirements.
- **Expiry Risk:** Estimates expiry-wastage exposure using historical expiry patterns.

The expiry assessment is an aggregate historical-wastage proxy. The available dataset does not provide individual batch expiry dates, so the output should not be interpreted as an exact count of units nearing expiry.

Notebook:

```text
notebook/05_Risk_Engine_Fixed.ipynb
```

### 1.6 Backend Integration Preparation

Prepares the machine learning outputs and logic for integration with the backend.

Notebook:

```text
notebook/06_Backend_Integration_preparation.ipynb
```

### 1.7 Final Integration Validation

Validates the complete machine learning workflow across blood group and component combinations.

Notebook:

```text
notebook/07_Final_ML_Integration_Test.ipynb
```

### 1.8 Model Artifact Verification

Verifies the saved model and feature configuration artifacts used by the forecasting implementation.

Notebook:

```text
notebook/08_Model_Artifact_Verification.ipynb
```

## 2. Dataset Structure

The ML module uses three main datasets:

| Dataset | Location | Purpose |
|---|---|---|
| Raw dataset | `data/raw/smartblood_dataset_2023_2024.csv` | Original historical blood data |
| Processed dataset | `data/processed/smartblood_dataset_2023_2024_eda_ready.csv` | Cleaned and prepared historical data |
| Feature dataset | `data/features/blood_demand_features.csv` | Feature-engineered data used for forecasting |

### Historical Dataset Columns

The historical dataset contains:

- `date`
- `blood_group`
- `component`
- `demand`
- `collected`
- `issued`
- `opening_stock`
- `closing_stock`
- `expired`
- `emergency`

The dataset covers eight blood groups and three blood components:

**Blood groups:** A+, A-, AB+, AB-, B+, B-, O+, O-

**Components:** Plasma, Platelets, RBC

## 3. Model and Forecast Configuration

SmartBlood uses a trained XGBoost regression model for demand forecasting.

The current forecasting configuration includes:

| Parameter | Value |
|---|---:|
| Forecast horizon | 7 days |
| Replenishment lead time | 2 days |
| Z-score | 1.645 |

The model uses historical demand, lag features, rolling statistics, calendar information, emergency-related information, blood group encoding and component encoding.

The forecasting module generates recursive multi-day predictions, using previous predicted demand values when constructing subsequent forecast inputs.

Future emergency values are unknown and are carried forward using the latest observed emergency value as a persistence assumption.

## 4. Model Evaluation

The trained model was evaluated using forecasting error metrics.

| Metric | XGBoost Result |
|---|---:|
| MAE | 4.184 |
| RMSE | 5.577 |
| MAPE | 62.012% |
| WAPE | 20.372% |

WAPE is included to provide an aggregate view of forecasting error across observations. MAPE can be sensitive to observations with very small actual demand.

## 5. SHAP Explainability

SHAP is used to explain the contribution of individual features to model predictions.

The generated reports include:

- Global feature importance
- Global beeswarm visualization
- Local SHAP explanations
- Local waterfall visualization

The reports are stored under:

```text
outputs/reports/shap/
```

## 6. Inventory Risk Engine

The risk engine evaluates inventory using forecast demand and available inventory information.

The three risk categories are combined into an overall risk classification.

Current prototype configuration:

| Parameter | Value |
|---|---:|
| Shortage threshold | 15 |
| Excess threshold | 50 |
| Expiry threshold | 20 |

These are configurable prototype thresholds, not universal medical standards.

The risk engine also generates explanations and structured outputs for use by the application.

Risk outputs are stored under:

```text
outputs/risk_engine/
```

## 7. ML Source Code

The reusable Python implementation is located in:

```text
src/
├── config.py
├── forecasting.py
├── explainability.py
├── risk_engine.py
└── integration.py
```

| File | Responsibility |
|---|---|
| `config.py` | Model paths and forecasting configuration |
| `forecasting.py` | Loads the trained model and generates forecasts |
| `explainability.py` | Generates SHAP explanations |
| `risk_engine.py` | Assesses shortage, excess and expiry risks |
| `integration.py` | Connects forecasting, risk assessment and explainability |

The backend imports the existing ML integration functions rather than maintaining a separate implementation of the forecasting and risk logic.

## 8. Saved Model Artifacts

The trained model and its feature configuration are stored in:

```text
outputs/models/
├── smartblood_xgboost_model.pkl
└── smartblood_xgboost_features.pkl
```

Both files are required by the forecasting module.

The model artifact contains the trained XGBoost model, while the feature artifact preserves the expected input feature order.

## 9. Output Directories

```text
outputs/
├── models/
├── reports/
│   ├── integration/
│   └── shap/
├── results/
└── risk_engine/
```

- `models/` contains trained model artifacts and feature configuration.
- `reports/integration/` contains integration validation reports.
- `reports/shap/` contains explainability reports and visualizations.
- `results/` contains forecasting predictions and model evaluation results.
- `risk_engine/` contains generated inventory risk assessments and explanations.

## 10. Integration with the Backend

The backend uses the reusable ML functions from `src/integration.py`.

The main integration functions are:

```python
forecast_blood_demand()
assess_blood_inventory()
explain_prediction()
run_smartblood_analysis()
```

These functions provide forecasting, inventory risk assessment and SHAP explanations to the FastAPI services.

The backend loads historical data from MySQL and passes the relevant data to the ML functions. The trained model and feature configuration are loaded from the saved artifacts.

The model is not retrained for every API request.

## 11. Important Notes

- The trained model and feature configuration must be available before importing the forecasting module.
- The forecasting implementation expects sufficient historical records to construct lag and rolling-window features.
- The current forecast horizon is seven days.
- Future emergency demand is unknown and uses a persistence assumption.
- Expiry risk is an estimated historical-wastage exposure proxy, not batch-level expiry prediction.
- Inventory risk thresholds are configurable prototype assumptions.
- The ML module is part of an academic decision-support prototype and is not intended to replace professional blood-bank inventory management or clinical decisions.