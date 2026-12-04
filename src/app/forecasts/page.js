
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";

import {
  TrendingUp,
  CalendarDays,
  Activity,
  BrainCircuit,
  RefreshCw,
  Droplet,
} from "lucide-react";

import { apiRequest } from "@/services/api";

import StatCard from "@/components/ui/statcard";
import DataTable from "@/components/ui/datatable";
import LoadingState from "@/components/ui/loadingstate";
import ErrorState from "@/components/ui/errorstate";
import EmptyState from "@/components/ui/emptystate";

const bloodGroups = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

const components = ["RBC", "Platelets", "Plasma"];

function formatDate(dateString) {
  if (!dateString) return "N/A";

  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatUnits(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
}

export default function ForecastPage() {
  const [component, setComponent] = useState("RBC");
  const [selectedGroup, setSelectedGroup] = useState("O+");

  const [forecast, setForecast] = useState([]);
  const [forecastData, setForecastData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch predictions from FastAPI
  const fetchForecast = useCallback(async () => {
    try {
      setLoading(true);
      setError(false);

      const query = new URLSearchParams({
        group: selectedGroup,
        component,
      });

      const data = await apiRequest(`/forecast?${query.toString()}`);

      const forecastRecords = Array.isArray(data.forecast)
        ? data.forecast
        : [];

      setForecastData(data);
      setForecast(forecastRecords);
    } catch (err) {
      console.error("Forecast loading error:", err);

      setForecast([]);
      setForecastData(null);
      setError(true);

      toast.error(
        err.message || "Unable to load forecast data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedGroup, component]);

  // Load forecast whenever blood group or component changes
  useEffect(() => {
    fetchForecast();
  }, [fetchForecast]);

  // Calculate forecast statistics
  const totalDemand = useMemo(() => {
    if (typeof forecastData?.total_predicted_demand === "number") {
      return forecastData.total_predicted_demand;
    }

    return forecast.reduce(
      (sum, item) => sum + Number(item.predicted_demand || 0),
      0
    );
  }, [forecast, forecastData]);

  const averageDemand =
    forecast.length > 0 ? totalDemand / forecast.length : 0;

  const peakDay = useMemo(() => {
    if (forecast.length === 0) return null;

    return forecast.reduce((max, item) =>
      Number(item.predicted_demand || 0) >
      Number(max.predicted_demand || 0)
        ? item
        : max
    );
  }, [forecast]);

  const maxValue = Math.max(
    1,
    ...forecast.map((item) => Number(item.predicted_demand || 0))
  );

  // Refresh forecast
  async function generateForecast() {
    if (isGenerating || loading) return;

    setIsGenerating(true);

    try {
      await fetchForecast();

      // fetchForecast handles its own errors and displays an error state.
      toast.success("Forecast data refreshed.");
    } finally {
      setIsGenerating(false);
    }
  }

  // Statistics cards
  const stats = [
    {
      title: "Predicted Demand",
      value: `${formatUnits(totalDemand)} Units`,
      change: "Total for next 7 days",
      icon: TrendingUp,
      color: "text-red-600",
      bg: "bg-red-50",
    },
    {
      title: "Forecast Horizon",
      value: `${forecastData?.forecast_horizon_days ?? forecast.length} Days`,
      change: "Prediction period",
      icon: CalendarDays,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Average Daily Demand",
      value: `${formatUnits(averageDemand)} Units`,
      change: "Average predicted demand",
      icon: Activity,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
    {
      title: "Peak Demand",
      value: peakDay
        ? `${formatUnits(peakDay.predicted_demand)} Units`
        : "N/A",
      change: peakDay
        ? formatDate(peakDay.date)
        : "No forecast available",
      icon: BrainCircuit,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
  ];

  // Prepare table records
  const tableData = forecast.map((item, index) => ({
    id: `${item.date}-${item.blood_group}-${item.component}-${index}`,
    date: formatDate(item.date),
    group: item.blood_group || selectedGroup,
    component: item.component || component,
    demand: Number(item.predicted_demand || 0),
  }));

  const tableHeadings = [
    "Date",
    "Blood Group",
    "Component",
    "Predicted Demand",
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <main className="space-y-7 p-5 md:p-8">

        {/* Header */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Demand Forecasting
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              ML-powered blood demand prediction and analytics.
            </p>
          </div>

          <button
            onClick={generateForecast}
            disabled={isGenerating || loading}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={isGenerating ? "animate-spin" : ""}
            />

            {isGenerating ? "Refreshing..." : "Refresh Forecast"}
          </button>
        </section>

        {/* Loading and Error States */}
        {loading ? (
          <LoadingState message="Generating ML forecast..." />
        ) : error ? (
          <ErrorState
            title="Forecast Loading Failed"
            message="Unable to retrieve predictions from the backend."
            onRetry={fetchForecast}
          />
        ) : (
          <>
            {/* Filters */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <CalendarDays size={18} className="text-gray-500" />
                  Forecast Horizon: Next{" "}
                  {forecastData?.forecast_horizon_days ?? forecast.length} Days
                </div>

                <p className="mt-1 text-xs text-gray-500">
                  Select a blood group and component to view predictions.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm shadow-sm outline-none"
                >
                  {bloodGroups.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>

                <select
                  value={component}
                  onChange={(e) => setComponent(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm shadow-sm outline-none"
                >
                  {components.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Overview Cards */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <StatCard
                  key={stat.title}
                  title={stat.title}
                  value={stat.value}
                  change={stat.change}
                  icon={stat.icon}
                  color={stat.color}
                  bg={stat.bg}
                />
              ))}
            </section>

            {forecast.length === 0 ? (
              <EmptyState
                title="No Forecast Records Found"
                message="The backend did not return any prediction records for this selection."
              />
            ) : (
              <>
                {/* Predicted Demand Chart */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-bold">
                        Predicted Daily Demand
                      </h2>

                      <p className="mt-1 text-sm text-gray-500">
                        {selectedGroup} - {component} demand forecast
                      </p>
                    </div>

                    <span className="flex items-center gap-2 text-xs text-gray-500">
                      <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                      Predicted Demand
                    </span>
                  </div>

                  <div className="flex h-64 items-end justify-around gap-3 border-b border-l px-3 pb-2">
                    {forecast.map((item, index) => {
                      const value = Number(item.predicted_demand || 0);

                      return (
                        <div
                          key={`${item.date}-${index}`}
                          className="relative flex h-full min-w-0 flex-1 items-end justify-center"
                        >
                          <div
                            title={`${formatDate(item.date)}: ${formatUnits(value)} units`}
                            className="w-full max-w-12 rounded-t bg-red-500 transition-all hover:bg-red-600"
                            style={{
                              height: `${Math.max(
                                (value / maxValue) * 85,
                                2
                              )}%`,
                            }}
                          />

                          <span className="absolute -bottom-7 whitespace-nowrap text-xs text-gray-500">
                            {new Date(
                              `${item.date}T00:00:00`
                            ).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                            })}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-9 text-xs text-gray-400">
                    Values are generated by the integrated XGBoost forecasting model.
                  </p>
                </section>

                {/* Detailed Forecast Table */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-5">
                    <h2 className="font-bold">
                      Detailed Forecast
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      Daily predicted {component} requirements for {selectedGroup}.
                    </p>
                  </div>

                  <DataTable
                    columns={tableHeadings}
                    data={tableData}
                    minWidth="650px"
                    emptyMessage="No forecast records found."
                    renderRow={(item) => (
                      <tr key={item.id} className="border-t">
                        <td className="px-5 py-4">
                          {item.date}
                        </td>

                        <td className="px-5 py-4 font-semibold">
                          {item.group}
                        </td>

                        <td className="px-5 py-4">
                          {item.component}
                        </td>

                        <td className="px-5 py-4 font-semibold">
                          {formatUnits(item.demand)} Units
                        </td>
                      </tr>
                    )}
                  />
                </section>
              </>
            )}

            {/* Model Information */}
            <section className="rounded-xl border border-red-100 bg-red-50 p-5">
              <div className="flex gap-3">
                <BrainCircuit
                  className="mt-1 shrink-0 text-red-600"
                  size={22}
                />

                <div>
                  <h3 className="font-bold text-red-800">
                    Model Information
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-red-700">
                    SmartBlood uses an XGBoost regression model to estimate
                    future blood demand using historical demand patterns,
                    lag features, rolling statistics and temporal features.
                    The model generates a recursive 7-day forecast to support
                    hospital inventory planning and decision-making.
                  </p>

                  <p className="mt-2 text-xs leading-5 text-red-600">
                    Note: The historical dataset currently ends on
                    31 December 2024. Forecast dates are based on that
                    dataset and should be treated as prototype predictions,
                    not current hospital demand estimates.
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
