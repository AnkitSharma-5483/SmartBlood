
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

import StatCard from "@/components/ui/statcard";
import DemandChart from "@/components/charts/demandchart";
import LoadingState from "@/components/ui/loadingstate";
import ErrorState from "@/components/ui/errorstate";
import EmptyState from "@/components/ui/emptystate";

const stats = [
  {
    title: "Total Blood Units",
    value: "2,450",
    change: "+12.5%",
    icon: Droplet,
    color: "text-red-600",
    bg: "bg-red-50",
  },
  {
    title: "Predicted Demand",
    value: "384",
    change: "Next 7 days",
    icon: TrendingUp,
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    title: "Critical Shortages",
    value: "03",
    change: "Needs attention",
    icon: AlertTriangle,
    color: "text-orange-600",
    bg: "bg-orange-50",
  },
  {
    title: "Near Expiry Units",
    value: "28",
    change: "Within 7 days",
    icon: Clock,
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
];

const alerts = [
  {
    title: "Critical O- Blood Shortage",
    description: "Current stock is below safety stock level.",
    time: "10 minutes ago",
    type: "critical",
  },
  {
    title: "AB+ Stock Running Low",
    description: "Predicted demand exceeds available inventory.",
    time: "35 minutes ago",
    type: "warning",
  },
  {
    title: "Expiry Risk Detected",
    description: "12 units are approaching their expiry date.",
    time: "1 hour ago",
    type: "warning",
  },
];

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Fetch dashboard data
  const fetchDashboardData = useCallback(async (showSuccess = false) => {
    try {
      setLoading(true);
      setError(false);

      // Simulate API loading
      await new Promise((resolve) => setTimeout(resolve, 1200));

      // Demo data is already available above.
      // Replace this section with your actual API request later.

      if (showSuccess) {
        toast.success("Dashboard data refreshed successfully!");
      }

    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(true);

      toast.error("Failed to load dashboard data. Please try again.");

    } finally {
      setLoading(false);
    }
  }, []);

  // Load dashboard when page opens
  useEffect(() => {
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  // Manual refresh
  const handleRefresh = () => {
    toast.info("Refreshing dashboard data...");
    fetchDashboardData(true);
  };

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
          message="Unable to load dashboard data. Please try again."
          onRetry={handleRefresh}
        />

      ) : (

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
            <DemandChart />
          </section>

          {/* Risk Summary and Alerts */}
          <section className="grid gap-5 xl:grid-cols-2">

            {/* Risk Summary */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <h3 className="font-bold">
                Inventory Risk Summary
              </h3>

              <p className="mb-5 mt-1 text-sm text-gray-500">
                Current inventory risk assessment
              </p>

              {[
                ["Shortage Risk", "03 Groups", "text-red-600"],
                ["Excess Stock Risk", "02 Groups", "text-orange-600"],
                ["Expiry Risk", "28 Units", "text-purple-600"],
              ].length === 0 ? (

                <EmptyState
                  title="No Risk Data Available"
                  message="Risk assessment data will appear here."
                />

              ) : (

                [
                  ["Shortage Risk", "03 Groups", "text-red-600"],
                  ["Excess Stock Risk", "02 Groups", "text-orange-600"],
                  ["Expiry Risk", "28 Units", "text-purple-600"],
                ].map(([title, value, color]) => (

                  <Link
                    key={title}
                    href="/risk-analysis"
                    className="mb-4 flex items-center justify-between rounded-lg bg-gray-50 p-4 transition hover:bg-red-50"
                  >

                    <span className="text-sm text-gray-600">
                      {title}
                    </span>

                    <span className={`text-sm font-bold ${color}`}>
                      {value}
                    </span>

                  </Link>

                ))

              )}

            </div>

            {/* Alerts */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="mb-5 flex items-center justify-between">

                <div>
                  <h3 className="font-bold">
                    Critical Alerts
                  </h3>

                  <p className="text-sm text-gray-500">
                    Important notifications
                  </p>
                </div>

                <AlertTriangle className="text-red-500" />

              </div>

              {alerts.length === 0 ? (

                <EmptyState
                  title="No Critical Alerts"
                  message="There are currently no important notifications."
                />

              ) : (

                <div className="space-y-5">

                  {alerts.map((alert) => (

                    <Link
                      key={alert.title}
                      href="/risk-analysis"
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

                        <p className="mt-2 text-xs text-gray-400">
                          {alert.time}
                        </p>

                      </div>

                    </Link>

                  ))}

                </div>

              )}

            </div>

          </section>

          {/* Footer */}
          <footer className="flex flex-wrap justify-between gap-2 border-t pt-5 text-xs text-gray-400">

            <p>SmartBlood - Blood Bank Intelligence System</p>

            <p>ML-powered decision support</p>

          </footer>

        </>

      )}

    </div>
  );
}
