
import joblib
import shap
import pandas as pd

from src.config import MODEL_PATH, FEATURE_PATH


# Load trained model and feature configuration
model = joblib.load(MODEL_PATH)
feature_names = joblib.load(FEATURE_PATH)

# Create SHAP explainer
explainer = shap.TreeExplainer(model)


def explain_prediction(input_data):
    """
    Generate SHAP explanations for a model prediction.

    Parameters:
        input_data: pandas DataFrame containing one or more
                    rows with the exact trained model features.

    Returns:
        Dictionary containing base values and feature contributions.
    """

    if not isinstance(input_data, pd.DataFrame):
        raise TypeError("input_data must be a pandas DataFrame.")

    if list(input_data.columns) != feature_names:
        raise ValueError(
            "Input features do not match the trained model feature order."
        )

    if input_data.isnull().any().any():
        raise ValueError("Input data contains missing values.")

    shap_values = explainer(input_data)

    results = []

    for i in range(len(input_data)):
        contributions = []

        for j, feature in enumerate(feature_names):
            contributions.append({
                "feature": feature,
                "feature_value": float(input_data.iloc[i, j]),
                "shap_value": float(shap_values.values[i, j]),
                "absolute_shap": float(abs(shap_values.values[i, j]))
            })

        contributions.sort(
            key=lambda item: item["absolute_shap"],
            reverse=True
        )

        results.append({
            "base_value": float(shap_values.base_values[i]),
            "contributions": contributions
        })

    return results
