# SmartBlood – ML Methodology

## 1. Project Overview

SmartBlood uses machine learning to forecast blood demand and support inventory risk assessment.

The machine learning module focuses on two related tasks:

1. **Blood Demand Forecasting:** Predict demand for each blood group and blood component for the next seven days.
2. **Inventory Risk Assessment:** Use forecast demand and available inventory information to identify potential shortage, excess-stock, and expiry-wastage exposure.

The framework also integrates Explainable AI (XAI) through SHAP to show how individual input features contribute to model predictions.

The forecasting model is trained using historical blood-related records. Its predictions and the inventory risk calculations are then made available to the backend and dashboard.

## 2. Dataset Description

### Dataset Source

The project uses a historical SmartBlood dataset covering the period from 1 January 2023 to 31 December 2024.

The raw dataset is stored at:

`ml/data/raw/smartblood_dataset_2023_2024.csv`

### Dataset Size

- Total records: 17,544
- Total columns: 10
- Historical period: 2023–2024
- Blood groups: 8
- Blood components: 3
- Blood group and component combinations: 24

Each of the 24 combinations contains 731 daily records.

### Dataset Columns

| Column | Description |
|---|---|
| date | Date of the record |
| blood_group | Blood group |
| component | Blood component |
| demand | Recorded blood demand |
| collected | Units collected |
| issued | Units issued |
| opening_stock | Opening inventory |
| closing_stock | Closing inventory |
| expired | Units expired |
| emergency | Emergency demand or requests recorded |

### Blood Groups

The dataset includes:

- A+
- A-
- AB+
- AB-
- B+
- B-
- O+
- O-

### Blood Components

The three components are:

- Plasma
- Platelets
- RBC

The combination of eight blood groups and three components produces 24 individual forecasting and inventory-assessment combinations.

## 3. Data Preprocessing

The project maintains separate locations for raw, processed, and feature-engineered datasets.

The processed dataset is stored at:

`ml/data/processed/smartblood_dataset_2023_2024_eda_ready.csv`

The feature-engineered dataset is stored at:

`ml/data/features/blood_demand_features.csv`

The raw dataset contains the original historical records, while the processed and feature datasets support subsequent analysis and model development.

The forecasting implementation also performs input validation when constructing future predictions. It checks that:

- The selected blood group and component have historical records.
- At least 31 historical demand records are available for constructing the required lag and rolling features.
- Demand history contains finite numeric values.
- The emergency feature value is finite.
- The input features follow the trained model's expected column order.

The exact preprocessing operations and their individual effects should be interpreted from the corresponding data-preparation notebooks and scripts.

## 4. Exploratory Data Analysis

Exploratory Data Analysis (EDA) is used to understand historical blood demand and inventory patterns before model development.

The project considers the following areas:

### Demand Distribution

Historical demand records provide the basis for understanding demand variation across blood groups and components.

### Blood Group Analysis

Demand can be examined separately for each of the eight blood groups to identify differences in historical demand patterns.

### Component Analysis

Plasma, Platelets, and RBC are considered separately because their historical demand patterns may differ.

### Seasonal and Calendar Patterns

Date-related information is used to investigate possible calendar effects, including:

- Day of the week
- Month
- Quarter
- Weekend status

These calendar attributes are also used as model input features.

## 5. Feature Engineering

Feature engineering converts historical demand and date information into numerical inputs for the forecasting model.

The trained model uses 24 input features.

### Demand Features

| Feature | Description |
|---|---|
| `demand` | Demand on the current historical date |
| `demand_lag_1` | Demand from one previous observation |
| `demand_lag_7` | Demand from seven previous observations |
| `demand_lag_14` | Demand from fourteen previous observations |
| `demand_lag_30` | Demand from thirty previous observations |
| `demand_rolling_7` | Mean demand over the previous seven observations |
| `demand_rolling_14` | Mean demand over the previous fourteen observations |
| `demand_rolling_30` | Mean demand over the previous thirty observations |

Rolling features are constructed using previous observations rather than including the current observation in the rolling window.

### Emergency Feature

`emergency_requests_lag_1` represents the previous emergency-related observation used by the trained model.

For future forecasts, the implementation carries forward the last observed emergency value because future emergency demand is not known.

### Calendar Features

The model uses four calendar-related features:

- `target_day_of_week_num`
- `target_month`
- `target_quarter`
- `target_is_weekend`

These features describe the date for which demand is being predicted.

### Categorical Encoding

Blood groups and components are represented using one-hot encoded features.

Eight blood-group features:

- `blood_group_A+`
- `blood_group_A-`
- `blood_group_AB+`
- `blood_group_AB-`
- `blood_group_B+`
- `blood_group_B-`
- `blood_group_O+`
- `blood_group_O-`

Three component features:

- `component_Plasma`
- `component_Platelets`
- `component_RBC`

The complete feature configuration is saved at:

`ml/outputs/models/smartblood_xgboost_features.pkl`

The forecasting implementation uses this saved feature configuration to maintain the same feature names and order used during training.

## 6. Forecasting Models

The project evaluates baseline forecasting approaches and an XGBoost regression model.

### Naive Baseline

The naive baseline provides a simple reference for evaluating forecasting performance.

### Moving Average Baseline

A moving-average baseline uses recent historical demand to estimate future demand.

The project evaluates a seven-day moving-average baseline.

### XGBoost

XGBoost is used as the primary forecasting model.

The trained model artifact is stored at:

`ml/outputs/models/smartblood_xgboost_model.pkl`

The model predicts demand using the engineered historical demand, emergency, calendar, blood-group, and component features.

### Seven-Day Recursive Forecasting

The configured forecast horizon is seven days.

The implementation generates forecasts recursively:

1. Construct the feature row for the next forecast date.
2. Generate a demand prediction using the trained model.
3. Add the predicted demand to the demand history.
4. Use the updated history to construct the next day's features.
5. Repeat until all seven forecast days are generated.

Because future emergency values are unknown, the last observed emergency value is carried forward as a persistence assumption.

This approach allows the model to generate multiple future predictions, but prediction errors can accumulate across forecast days.

## 7. Model Evaluation

The project evaluates forecasting performance using the following metrics:

### Mean Absolute Error (MAE)

Measures the average absolute difference between actual and predicted demand.

### Root Mean Squared Error (RMSE)

Measures prediction error while giving greater weight to larger errors.

### Mean Absolute Percentage Error (MAPE)

Measures average absolute percentage error. It can become unstable when actual demand values are zero or very small.

### Weighted Absolute Percentage Error (WAPE)

Measures total absolute prediction error relative to total actual demand.

### Model Results

The recorded evaluation results are:

| Model | WAPE |
|---|---:|
| XGBoost | 20.372% |
| Random Forest | 20.561% |
| Seven-day Moving Average | 21.735% |
| Naive Baseline | 29.693% |

The recorded XGBoost metrics are:

| Metric | Result |
|---|---:|
| MAE | 4.184 |
| RMSE | 5.577 |
| MAPE | 62.012% |
| WAPE | 20.372% |

XGBoost achieved the lowest WAPE among the listed approaches.

Although its MAPE is considerably higher than its WAPE, the two metrics measure error differently. MAPE can be strongly affected by observations with low actual demand.

These results describe the evaluated dataset and should not be interpreted as a guarantee of performance on future real-world hospital data.

## 8. Explainable AI

SmartBlood integrates SHAP (SHapley Additive exPlanations) to explain the forecasting model's predictions.

The implementation uses:

`shap.TreeExplainer(model)`

This explainer is suitable for the tree-based XGBoost model.

### Global Feature Importance

Global feature importance helps identify which input features have the greatest influence across the evaluated predictions.

The recorded leading features are:

| Feature | Mean Absolute SHAP Value |
|---|---:|
| `demand_rolling_30` | 8.081 |
| `demand_rolling_14` | 4.799 |
| `demand_rolling_7` | 0.693 |

These results indicate that recent historical demand patterns, particularly longer rolling windows, contribute substantially to the model's predictions.

### Local Explanations

Local explanations describe the contribution of individual features to a particular prediction.

For each prediction, the implementation returns:

- Base value
- Feature name
- Feature value
- SHAP contribution
- Absolute SHAP contribution

Contributions are sorted by their absolute SHAP values to make the most influential features easier to identify.

A positive SHAP contribution increases the prediction relative to the base value, while a negative contribution decreases it.

The implementation also validates that the input is a DataFrame, contains no missing values, and follows the exact trained feature order.

## 9. Inventory Risk Engine

The inventory risk engine combines forecast demand with inventory information to assess three risk categories:

1. Shortage risk
2. Excess-stock risk
3. Expiry-wastage exposure

### Forecast-Based Target Stock

The engine calculates target stock using:

`Target Stock = Seven-Day Forecast Demand + Safety Stock`

### Safety Stock

Safety stock is calculated using a simplified formula:

`Safety Stock = Z × Daily Demand Standard Deviation × √Lead Time`

The current prototype configuration uses:

- Lead time: 2 days
- Z-score: 1.645

These are configurable prototype assumptions, not universal clinical or operational standards.

### Shortage Risk

The shortage gap is calculated as:

`Shortage Gap = max(0, Target Stock − Current Stock)`

The prototype classifies shortage risk as:

- LOW: No shortage gap.
- MEDIUM: A positive shortage gap below the configured high threshold.
- HIGH: A shortage gap at or above the configured high threshold.

The current high threshold is 15 units.

### Excess-Stock Risk

Excess units are calculated as:

`Excess Units = max(0, Current Stock − Target Stock)`

The prototype classifies excess risk as:

- LOW: No excess units.
- MEDIUM: Positive excess below the configured high threshold.
- HIGH: Excess at or above the configured high threshold.

The current high threshold is 50 units.

### Expiry-Wastage Exposure

The engine estimates aggregate expiry exposure using historical expired and collected units.

`Historical Expiry Rate = Total Expired Units / Total Collected Units`

`Estimated Expiry Exposure = Current Stock × Historical Expiry Rate`

The current high threshold for expiry exposure is 20 units.

This calculation is an aggregate historical proxy. It does not predict the expiry of individual blood units or identify batches approaching their expiry dates.

### Overall Risk

The engine combines shortage, excess, and expiry classifications into an overall risk category.

The highest of the three individual risk levels determines the overall risk classification.

The purpose is to provide inventory decision support by highlighting combinations that may require attention.

## 10. Limitations

The current SmartBlood implementation has several limitations:

### Historical Dataset

The forecasting model is trained and evaluated using the available historical dataset. Its performance may differ when applied to new hospitals or real-world operational data.

### Inventory Data

The ML prototype can assess inventory using historical closing-stock information. In the integrated application, the backend also retrieves current stock from the `live_inventory` table for inventory risk assessment.

The quality of inventory assessments therefore depends on the accuracy and freshness of the available inventory records.

### Recursive Forecasting

The seven-day forecasting process uses earlier predictions to construct later forecast inputs. Prediction errors may accumulate across the forecast horizon.

### Emergency Demand Assumption

Future emergency demand is unknown. The forecasting implementation carries forward the last observed emergency value, which may not represent actual future emergency activity.

### Expiry Estimation

Expiry exposure is estimated using an aggregate historical expiry rate. The current calculation does not use individual batch expiry dates to predict which specific units will expire.

### Risk Thresholds

The shortage, excess and expiry thresholds are configurable prototype parameters. They are intended for demonstrating inventory risk classification and should not be treated as universal blood-bank operating standards.

### Model Generalization

The recorded evaluation metrics are based on the available dataset. Additional validation using real-world data from different hospitals and operating conditions would be required to establish broader model generalization.

## 11. Conclusion

SmartBlood combines XGBoost-based blood demand forecasting, SHAP-based explainability, and inventory risk assessment in a unified decision-support framework.

The forecasting module generates seven-day demand predictions for 24 blood group and component combinations. The explainability module provides global feature importance and local SHAP contributions, while the inventory risk engine evaluates potential shortage, excess-stock, and expiry exposure.

The existing ML implementation is integrated with the FastAPI backend and MySQL database, making its outputs available to the Next.js dashboard.

The framework is intended as an academic prototype for demonstrating how machine learning and explainable AI can support blood inventory planning. Its predictions and risk classifications are decision-support outputs and do not replace professional blood-bank management or clinical decisions.