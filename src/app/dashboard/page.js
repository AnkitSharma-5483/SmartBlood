
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";

import {
  Droplet,
  TrendingUp,
  AlertTriangle,
  Clock,
  RefreshCw,
} from "lucide-react";

import { apiRequest } from "@/services/api";

import StatCard from "@/components/ui/statcard";
import DemandChart from "@/components/charts/demandchart";
import LoadingState from "@/components/ui/loadingstate";
import ErrorState from "@/components/ui/errorstate";
import EmptyState from "@/components/ui/emptystate";

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dashboardData, setDashboardData] = useState(null);
  const [forecastChartData, setForecastChartData] = useState([]);
  const [chartLoading, setChartLoading] = useState(true);
  const [chartError, setChartError] = useState("");

  // Fetch actual dashboard data from FastAPI
  const fetchDashboardData = useCallback(async (showSuccess = false) => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/dashboard");

      setDashboardData(data);

      if (showSuccess) {
        toast.success("Dashboard data refreshed successfully!");
      }

    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(err.message || "Unable to load dashboard data.");

      toast.error("Failed to load dashboard data. Please try again.");

    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch and aggregate forecasts for all 24 blood group/component combinations
  const fetchForecastChartData = useCallback(async () => {
    const bloodGroups = [
      "A+", "A-", "B+", "B-",
      "AB+", "AB-", "O+", "O-",
    ];

    const components = ["RBC", "Platelets", "Plasma"];

    const combinations = bloodGroups.flatMap((group) =>
      components.map((component) => ({ group, component }))
    );

    try {
      setChartLoading(true);
      setChartError("");

      const forecastResults = [];

      // Fetch in batches of four to avoid sending 24 requests simultaneously
      for (let i = 0; i < combinations.length; i += 4) {
        const batch = combinations.slice(i, i + 4);

        const batchResults = await Promise.all(
          batch.map(async ({ group, component }) => {
            const query = new URLSearchParams({ group, component });
            const response = await apiRequest(`/forecast?${query.toString()}`);

            if (!Array.isArray(response.forecast) || response.forecast.length === 0) {
              throw new Error(`No forecast returned for ${group} ${component}.`);
            }

            return response.forecast;
          })
        );

        forecastResults.push(...batchResults);
      }

      // Aggregate predicted demand by forecast date
      const dailyTotals = {};

      forecastResults.flat().forEach((item) => {
        const date = item.date;
        const predictedDemand = Number(item.predicted_demand);

        if (!date || !Number.isFinite(predictedDemand)) {
          throw new Error("The forecast API returned invalid forecast records.");
        }

        dailyTotals[date] = (dailyTotals[date] || 0) + predictedDemand;
      });

      const chartData = Object.entries(dailyTotals)
        .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
        .map(([date, predicted]) => ({
          date,
          predicted: Number(predicted.toFixed(2)),
        }));

      if (chartData.length === 0) {
        throw new Error("No aggregated forecast data is available.");
      }

      setForecastChartData(chartData);
    } catch (err) {
      console.error("Forecast chart loading error:", err);
      setForecastChartData([]);
      setChartError(
        err.message || "Unable to load the demand forecast chart."
      );
    } finally {
      setChartLoading(false);
    }
  }, []);

  // Load dashboard when page opens
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Load forecast chart independently from dashboard statistics
  useEffect(() => {
    fetchForecastChartData();
  }, [fetchForecastChartData]);

  // Manual refresh
  const handleRefresh = () => {
    toast.info("Refreshing dashboard data...");
    fetchDashboardData(true);
    fetchForecastChartData();
  };

  // Format numbers
  const formatNumber = (value) => {
    return Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });
  };

  // Dynamic statistics
  const stats = dashboardData
    ? [
        {
          title: "Total Blood Units",
          value: formatNumber(dashboardData.total_inventory),
          change: dashboardData.inventory_date
            ? `Snapshot: ${dashboardData.inventory_date}`
            : "Inventory available",
          icon: Droplet,
          color: "text-red-600",
          bg: "bg-red-50",
        },
        {
          title: "Predicted Demand",
          value: formatNumber(dashboardData.predicted_demand_7_days),
          change: "Next 7 days",
          icon: TrendingUp,
          color: "text-blue-600",
          bg: "bg-blue-50",
        },
        {
          title: "Critical Shortages",
          value: formatNumber(dashboardData.critical_shortages),
          change: "Products flagged",
          icon: AlertTriangle,
          color: "text-orange-600",
          bg: "bg-orange-50",
        },
        {
          title: "Near Expiry Units",
          value: formatNumber(dashboardData.near_expiry_units),
          change: "Based on recorded batches expiring within 30 days",
          icon: Clock,
          color: "text-purple-600",
          bg: "bg-purple-50",
        },
      ]
    : [];

  // Generate alerts from actual API values
  const alerts = dashboardData
    ? [
        ...(dashboardData.critical_shortages > 0
          ? [
              {
                title: "Critical Shortages Detected",
                description: `${dashboardData.critical_shortages} blood group/component combinations have stock below predicted 7-day demand.`,
                type: "critical",
              },
            ]
          : []),

        ...(dashboardData.near_expiry_units > 0
          ? [
              {
                title: "Near-Expiry Inventory",
                description: `${formatNumber(dashboardData.near_expiry_units)} units are in batches expiring within 30 days.`,
                type: "warning",
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="space-y-7">

      {/* Welcome */}
      <section className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h2 className="text-2xl font-bold">
            Welcome back, Admin
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Here's what's happening with your blood inventory.
          </p>
        </div>

        {/* Refresh Button */}
        <button
          onClick={handleRefresh}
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

      {/* Loading, Error and Dashboard Content */}
      {loading ? (

        <LoadingState message="Loading dashboard data..." />

      ) : error ? (

        <ErrorState
          title="Dashboard Loading Failed"
          message={error}
          onRetry={handleRefresh}
        />

      ) : dashboardData ? (

        <>

          {/* Statistics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            {stats.map((item) => (
              <StatCard
                key={item.title}
                title={item.title}
                value={item.value}
                change={item.change}
                icon={item.icon}
                color={item.color}
                bg={item.bg}
              />
            ))}

          </section>

          {/* Analytics Charts */}
          <section className="grid grid-cols-1 gap-6">
            <DemandChart
              data={forecastChartData}
              loading={chartLoading}
              error={chartError}
            />
          </section>

          {/* Risk Summary and Alerts */}
          <section className="grid gap-5 xl:grid-cols-2">

            {/* Risk Summary */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <h3 className="font-bold">
                Inventory Risk Summary
              </h3>

              <p className="mb-5 mt-1 text-sm text-gray-500">
                Dashboard-level inventory indicators
              </p>

              <Link
                href="/risk-alerts"
                className="mb-4 flex items-center justify-between rounded-lg bg-gray-50 p-4 transition hover:bg-red-50"
              >
                <span className="text-sm text-gray-600">
                  Critical Shortages
                </span>

                <span className="text-sm font-bold text-red-600">
                  {formatNumber(dashboardData.critical_shortages)} Products
                </span>
              </Link>

              <div className="flex items-center justify-between rounded-lg bg-gray-50 p-4">
                <span className="text-sm text-gray-600">
                  Near-Expiry Units
                </span>

                <span className="text-sm font-bold text-purple-600">
                  {formatNumber(dashboardData.near_expiry_units)} Units
                </span>
              </div>

              <p className="mt-4 text-xs text-gray-400">
                Detailed shortage, excess and expiry assessments are available
                in Risk Analysis.
              </p>

            </div>

            {/* Alerts */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="mb-5 flex items-center justify-between">

                <div>
                  <h3 className="font-bold">
                    Critical Alerts
                  </h3>

                  <p className="text-sm text-gray-500">
                    Notifications based on dashboard data
                  </p>
                </div>

                <AlertTriangle className="text-red-500" />

              </div>

              {alerts.length === 0 ? (

                <EmptyState
                  title="No Critical Alerts"
                  message="No shortages or near-expiry batches were reported by the dashboard."
                />

              ) : (

                <div className="space-y-5">

                  {alerts.map((alert) => (

                    <Link
                      key={alert.title}
                      href="/risk-alerts"
                      className="flex gap-3 rounded-lg p-2 transition hover:bg-slate-50"
                    >

                      <div
                        className={`mt-1 h-9 w-9 shrink-0 rounded-lg p-2 ${
                          alert.type === "critical"
                            ? "bg-red-50 text-red-600"
                            : "bg-orange-50 text-orange-600"
                        }`}
                      >
                        <AlertTriangle size={20} />
                      </div>

                      <div>

                        <h4 className="text-sm font-semibold">
                          {alert.title}
                        </h4>

                        <p className="mt-1 text-xs text-gray-500">
                          {alert.description}
                        </p>

                      </div>

                    </Link>

                  ))}

                </div>

              )}

            </div>

          </section>

          {/* Data Information */}
          <div className="rounded-lg bg-blue-50 p-4 text-xs text-blue-800">
            Inventory snapshot: {dashboardData.inventory_date || "Not available"}.
            Forecast and inventory figures reflect the data currently stored
            in the backend.
          </div>

          {/* Footer */}
          <footer className="flex flex-wrap justify-between gap-2 border-t pt-5 text-xs text-gray-400">

            <p>SmartBlood - Blood Bank Intelligence System</p>

            <p>ML-powered decision support</p>

          </footer>

        </>

      ) : (

        <EmptyState
          title="No Dashboard Data"
          message="The backend did not return dashboard information."
        />

      )}

    </div>
  );
}
