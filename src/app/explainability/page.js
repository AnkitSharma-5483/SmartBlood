
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";

import {
  BrainCircuit,
  Activity,
  Target,
  ChartColumn,
  Lightbulb,
  RefreshCw,
} from "lucide-react";

import StatCard from "@/components/ui/statcard";
import LoadingState from "@/components/ui/loadingstate";
import ErrorState from "@/components/ui/errorstate";
import EmptyState from "@/components/ui/emptystate";
import { apiRequest } from "@/services/api";

const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const components = ["RBC", "Platelets", "Plasma"];

function formatNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return number.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
}

function formatFeatureName(name) {
  return String(name || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatFeatureValue(value) {
  if (value === null || value === undefined) return "—";

  if (typeof value === "number") {
    return formatNumber(value);
  }

  return String(value);
}

function getImpact(shapValue) {
  const value = Number(shapValue);

  if (!Number.isFinite(value) || value === 0) {
    return {
      label: "Neutral",
      color: "text-slate-600",
      background: "bg-slate-100",
      description: "No meaningful directional contribution",
    };
  }

  if (value > 0) {
    return {
      label: "Increases demand",
      color: "text-red-700",
      background: "bg-red-100",
      description: "Pushes predicted demand higher",
    };
  }

  return {
    label: "Decreases demand",
    color: "text-green-700",
    background: "bg-green-100",
    description: "Pushes predicted demand lower",
  };
}

export default function ExplainabilityPage() {
  const [selectedGroup, setSelectedGroup] = useState("O+");
  const [selectedComponent, setSelectedComponent] = useState("RBC");
  const [selectedFeature, setSelectedFeature] = useState(null);

  const [explanationData, setExplanationData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchExplanation = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setExplanationData(null);

      const endpoint =
        `/explanation?group=${encodeURIComponent(selectedGroup)}` +
        `&component=${encodeURIComponent(selectedComponent)}`;

      const response = await apiRequest(endpoint);

      // Support a direct response or a wrapped response.
      const result =
        response?.explanation_result ??
        response?.data ??
        response;

      // Backend returns SHAP values in the "contributions" array.
      const shapFeatures = result?.contributions ?? result?.top_features;

      if (!result || !Array.isArray(shapFeatures)) {
        throw new Error(
          "The API response does not contain valid SHAP feature contributions."
        );
      }

      // Normalize the backend response for frontend rendering.
      const normalizedResult = {
        ...result,
        top_features: shapFeatures,
      };

      setExplanationData(normalizedResult);

      if (shapFeatures.length > 0) {
        setSelectedFeature(shapFeatures[0].feature);
      } else {
        setSelectedFeature(null);
      }
    } catch (err) {
      console.error("Explainability API error:", err);

      setError(
        err.message || "Unable to load SHAP explanation data."
      );

      toast.error("Unable to load SHAP explanation data.");
    } finally {
      setLoading(false);
    }
  }, [selectedGroup, selectedComponent]);

  useEffect(() => {
    fetchExplanation();
  }, [fetchExplanation]);

  const features = explanationData?.top_features ?? [];

  const activeFeature = features.find(
    (feature) => feature.feature === selectedFeature
  );

  const maxAbsShap = useMemo(() => {
    if (!features.length) return 1;

    return Math.max(
      ...features.map((feature) =>
        Math.abs(Number(feature.shap_value) || 0)
      ),
      0.000001
    );
  }, [features]);

  const stats = [
    {
      title: "ML Model",
      value: "XGBoost",
      description: "Regression Model",
      icon: BrainCircuit,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      title: "Explainability",
      value: "SHAP",
      description: "TreeExplainer",
      icon: Activity,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Features",
      value: features.length,
      description: "Returned SHAP Contributions",
      icon: ChartColumn,
      color: "text-red-600",
      bg: "bg-red-50",
    },
    {
      title: "Predicted Demand",
      value: `${formatNumber(explanationData?.predicted_demand)} Units`,
      description: explanationData?.forecast_date
        ? `Forecast: ${explanationData.forecast_date}`
        : "Selected prediction",
      icon: Target,
      color: "text-green-600",
      bg: "bg-green-50",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <main className="space-y-7 p-5 md:p-8">

        {/* Header */}
        <section className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Model Explainability
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Understand how SHAP explains SmartBlood demand predictions.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchExplanation}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </section>

        {/* Loading */}
        {loading ? (
          <LoadingState message="Loading SHAP explanation data..." />
        ) : error ? (
          <ErrorState
            title="Failed to Load Explainability Data"
            message={error}
            onRetry={fetchExplanation}
          />
        ) : !explanationData || features.length === 0 ? (
          <EmptyState
            title="No SHAP Explanation Available"
            message="The backend did not return feature contributions for this blood group and component."
          />
        ) : (
          <>
            {/* Model Overview */}
            <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <StatCard
                  key={stat.title}
                  title={stat.title}
                  value={stat.value}
                  change={stat.description}
                  icon={stat.icon}
                  color={stat.color}
                  bg={stat.bg}
                />
              ))}
            </section>

            {/* Prediction Selector */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5">
                <h2 className="font-bold">
                  Individual Prediction Explanation
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Select a blood group and component to retrieve its actual SHAP explanation.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Blood Group
                  </label>

                  <select
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                  >
                    {groups.map((group) => (
                      <option key={group} value={group}>
                        {group}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Blood Component
                  </label>

                  <select
                    value={selectedComponent}
                    onChange={(e) => setSelectedComponent(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                  >
                    {components.map((component) => (
                      <option key={component} value={component}>
                        {component}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="mt-4 text-xs text-gray-400">
                Selected: {selectedGroup} {selectedComponent}
              </p>
            </section>

            {/* SHAP Contributions */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-6">
                <h2 className="font-bold">
                  SHAP Feature Contributions
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Actual feature contributions returned by the trained model for this prediction.
                </p>
              </div>

              <div className="space-y-5">
                {features.map((feature, index) => {
                  const shapValue = Number(feature.shap_value) || 0;
                  const impact = getImpact(shapValue);
                  const barWidth =
                    (Math.abs(shapValue) / maxAbsShap) * 100;

                  return (
                    <button
                      key={`${feature.feature}-${index}`}
                      type="button"
                      onClick={() =>
                        setSelectedFeature(feature.feature)
                      }
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        selectedFeature === feature.feature
                          ? "border-blue-300 bg-blue-50"
                          : "border-transparent hover:bg-slate-50"
                      }`}
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="font-medium">
                          {index + 1}. {formatFeatureName(feature.feature)}
                        </span>

                        <span className={`font-semibold ${impact.color}`}>
                          {shapValue > 0 ? "+" : ""}
                          {formatNumber(shapValue)}
                        </span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            shapValue > 0
                              ? "bg-red-500"
                              : shapValue < 0
                                ? "bg-green-500"
                                : "bg-slate-400"
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>

                      <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-gray-400">
                        <span>
                          Feature value: {formatFeatureValue(feature.feature_value)}
                        </span>

                        <span>{impact.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                  Increases predicted demand
                </span>

                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                  Decreases predicted demand
                </span>
              </div>
            </section>

            {/* Prediction Breakdown */}
            <section className="grid gap-5 lg:grid-cols-2">

              {/* Selected Feature Details */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-bold">
                  Feature Impact Analysis
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Inspect the contribution of an individual feature.
                </p>

                {activeFeature ? (
                  <div className="mt-6 space-y-5">
                    <div>
                      <p className="text-sm text-gray-500">
                        Selected Feature
                      </p>

                      <h3 className="mt-1 text-lg font-bold">
                        {formatFeatureName(activeFeature.feature)}
                      </h3>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-sm text-gray-500">
                        Actual feature value
                      </p>

                      <p className="mt-1 text-xl font-bold">
                        {formatFeatureValue(activeFeature.feature_value)}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-sm text-gray-500">
                        SHAP contribution
                      </p>

                      <p
                        className={`mt-1 text-2xl font-bold ${
                          Number(activeFeature.shap_value) > 0
                            ? "text-red-600"
                            : Number(activeFeature.shap_value) < 0
                              ? "text-green-600"
                              : "text-slate-600"
                        }`}
                      >
                        {Number(activeFeature.shap_value) > 0 ? "+" : ""}
                        {formatNumber(activeFeature.shap_value)}
                      </p>

                      <p className="mt-2 text-sm text-gray-500">
                        {getImpact(activeFeature.shap_value).description}
                      </p>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    title="Select a Feature"
                    message="Choose a feature contribution to inspect its details."
                  />
                )}
              </div>

              {/* Prediction Values */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-bold">
                  Prediction Breakdown
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Values returned by the SHAP explanation endpoint.
                </p>

                <div className="mt-6 space-y-5">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm text-gray-500">
                      SHAP Base Value
                    </p>

                    <p className="mt-1 text-2xl font-bold">
                      {formatNumber(explanationData.base_value)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-red-50 p-4">
                    <p className="text-sm text-red-700">
                      Predicted Demand
                    </p>

                    <p className="mt-1 text-3xl font-bold text-red-700">
                      {formatNumber(explanationData.predicted_demand)}
                      <span className="ml-2 text-sm font-medium">
                        Units
                      </span>
                    </p>

                    {explanationData.forecast_date && (
                      <p className="mt-2 text-xs text-red-600">
                        Forecast date: {explanationData.forecast_date}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                    <div className="flex gap-3">
                      <Lightbulb className="shrink-0 text-blue-600" />

                      <div>
                        <h3 className="font-semibold text-blue-800">
                          Model Explanation
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-blue-700">
                          {explanationData.explanation ||
                            "The SHAP contributions describe how the input features influence the model prediction relative to its base value."}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Methodology */}
            <section className="rounded-xl border border-purple-100 bg-purple-50 p-5">
              <div className="flex gap-3">
                <BrainCircuit
                  className="mt-1 shrink-0 text-purple-600"
                  size={22}
                />

                <div>
                  <h3 className="font-bold text-purple-800">
                    How SmartBlood Explainability Works
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-purple-700">
                    SmartBlood uses SHAP with the trained XGBoost regression
                    model. Each SHAP value represents a feature's contribution
                    to the selected prediction relative to the model's base
                    value. A positive contribution pushes predicted demand
                    higher, while a negative contribution pushes it lower.
                  </p>

                  <p className="mt-2 text-sm leading-6 text-purple-700">
                    The displayed feature values and contributions are retrieved
                    from the backend for the selected blood group and component.
                    They are not manually assigned demo values.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
