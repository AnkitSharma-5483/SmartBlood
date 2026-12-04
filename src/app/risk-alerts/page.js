
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";

import {
  AlertTriangle,
  Activity,
  TrendingDown,
  Clock,
  RefreshCw,
  Info,
  ShieldAlert,
  Package,
  Droplets,
} from "lucide-react";

import { apiRequest } from "@/services/api";
import SearchBar from "@/components/ui/searchbar";
import LoadingState from "@/components/ui/loadingstate";
import ErrorState from "@/components/ui/errorstate";
import EmptyState from "@/components/ui/emptystate";

// =========================================================
// CONSTANTS
// =========================================================

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "AB+",
  "AB-",
  "B+",
  "B-",
  "O+",
  "O-",
];

const COMPONENTS = [
  "RBC",
  "Platelets",
  "Plasma",
];

const RISK_FILTERS = [
  "All",
  "Shortage",
  "Excess Stock",
  "Expiry",
];

const RISK_COLORS = {
  LOW: "bg-green-100 text-green-700 border-green-200",
  MEDIUM: "bg-amber-100 text-amber-700 border-amber-200",
  HIGH: "bg-red-100 text-red-700 border-red-200",
  UNKNOWN: "bg-slate-100 text-slate-600 border-slate-200",
};

// =========================================================
// HELPERS
// =========================================================

function getNumber(value) {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
}

function formatNumber(value, decimals = 2) {
  return getNumber(value).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

function normalizeRisk(value) {
  const risk = String(value ?? "").trim().toUpperCase();

  if (["LOW", "MEDIUM", "HIGH"].includes(risk)) {
    return risk;
  }

  return "UNKNOWN";
}

function isElevated(risk) {
  return risk === "MEDIUM" || risk === "HIGH";
}

function RiskBadge({ status }) {
  const risk = normalizeRisk(status);

  return (
    <span
      className={`inline-flex min-w-[76px] items-center justify-center rounded-full border px-3 py-1 text-xs font-bold ${RISK_COLORS[risk]}`}
    >
      {risk}
    </span>
  );
}

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-3 text-2xl font-bold text-slate-800">
            {value}
          </h3>

          {subtitle && (
            <p className="mt-2 text-xs text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// =========================================================
// API RESPONSE NORMALIZATION
// =========================================================

function normalizeRiskResponse(response, group, component) {
  // Support the current backend response structure.
  const result =
    response?.risk_result ??
    response?.data ??
    response;

  const assessment =
    result?.risk_assessment ??
    result?.assessment ??
    result;

  if (!assessment || typeof assessment !== "object") {
    throw new Error(`Invalid risk response for ${group} ${component}`);
  }

  const requiredFields = [
    "current_stock",
    "forecast_demand_7_days",
    "shortage_risk",
    "excess_risk",
    "expiry_risk",
    "overall_risk",
  ];

  const missingFields = requiredFields.filter(
    (field) => assessment[field] === undefined || assessment[field] === null
  );

  if (missingFields.length > 0) {
    throw new Error(
      `Missing risk fields for ${group} ${component}: ${missingFields.join(", ")}`
    );
  }

  const explanations =
    result?.risk_explanations ??
    result?.explanations ??
    {};

  return {
    id: `${group}-${component}`,

    group,
    component,

    inventoryDate: assessment.inventory_date ?? null,
    inventorySource: assessment.inventory_source ?? null,
    dataMode: assessment.data_mode ?? null,

    currentStock: getNumber(assessment.current_stock),

    forecastDemand: getNumber(
      assessment.forecast_demand_7_days
    ),

    projectedStock: getNumber(
      assessment.projected_stock_after_forecast
    ),

    safetyStock: getNumber(
      assessment.safety_stock
    ),

    shortageGap: getNumber(
      assessment.shortage_gap
    ),

    excessUnits: getNumber(
      assessment.excess_units
    ),

    expiryExposure: getNumber(
      assessment.estimated_expiry_wastage_exposure
    ),

    shortageRisk: normalizeRisk(
      assessment.shortage_risk
    ),

    excessRisk: normalizeRisk(
      assessment.excess_risk
    ),

    expiryRisk: normalizeRisk(
      assessment.expiry_risk
    ),

    overallRisk: normalizeRisk(
      assessment.overall_risk
    ),

    overallScore: getNumber(
      assessment.overall_score
    ),

    expiryMethod: assessment.expiry_method ?? null,

    expiryLimitation: assessment.expiry_limitation ?? null,

    explanations,
  };
}

// =========================================================
// PAGE
// =========================================================

export default function RiskAnalysisPage() {
  const [risks, setRisks] = useState([]);

  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [failedCount, setFailedCount] = useState(0);

  // -------------------------------------------------------
  // FETCH ALL 24 RISK ASSESSMENTS
  // -------------------------------------------------------

  const fetchRiskData = useCallback(async () => {
    setLoading(true);
    setError(false);
    setFailedCount(0);

    const combinations = BLOOD_GROUPS.flatMap((group) =>
      COMPONENTS.map((component) => ({
        group,
        component,
      }))
    );

    const successfulRecords = [];
    let failures = 0;

    try {
      // Process four requests at a time to avoid
      // overwhelming the backend.
      const batchSize = 4;

      for (
        let index = 0;
        index < combinations.length;
        index += batchSize
      ) {
        const batch = combinations.slice(
          index,
          index + batchSize
        );

        const results = await Promise.allSettled(
          batch.map(async ({ group, component }) => {
            const endpoint =
              `/risk?group=${encodeURIComponent(group)}` +
              `&component=${encodeURIComponent(component)}`;

            const response = await apiRequest(endpoint);

            return normalizeRiskResponse(
              response,
              group,
              component
            );
          })
        );

        results.forEach((result) => {
          if (result.status === "fulfilled") {
            successfulRecords.push(result.value);
          } else {
            failures++;

            console.error(
              "Risk assessment request failed:",
              result.reason
            );
          }
        });
      }

      // Remove any duplicate combinations defensively.
      const uniqueRecords = Array.from(
        new Map(
          successfulRecords.map((item) => [
            item.id,
            item,
          ])
        ).values()
      );

      setRisks(uniqueRecords);
      setFailedCount(failures);

      if (uniqueRecords.length === 0) {
        throw new Error("No risk assessments could be loaded.");
      }

      if (failures > 0) {
        toast.warning(
          `${uniqueRecords.length} combinations loaded. ${failures} requests failed.`
        );
      } else {
        toast.success(
          "All 24 risk assessments loaded successfully."
        );
      }
    } catch (err) {
      console.error("Risk data loading error:", err);

      if (successfulRecords.length === 0) {
        setError(true);
        toast.error("Failed to load risk assessments.");
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRiskData();
  }, [fetchRiskData]);

  function handleRefresh() {
    if (loading || isRefreshing) return;

    setIsRefreshing(true);
    fetchRiskData();
  }

  // -------------------------------------------------------
  // STATISTICS
  // -------------------------------------------------------

  const stats = useMemo(() => {
    const assessedCombinations = risks.length;

    const highOverallRisk = risks.filter(
      (item) => item.overallRisk === "HIGH"
    ).length;

    const shortageExposure = risks.filter(
      (item) => isElevated(item.shortageRisk)
    );

    const expiryExposure = risks.reduce(
      (total, item) => total + item.expiryExposure,
      0
    );

    const expiryRiskCombinations = risks.filter(
      (item) => isElevated(item.expiryRisk)
    ).length;

    const shortageUnits = risks.reduce(
      (total, item) => total + Math.max(0, item.shortageGap),
      0
    );

    return {
      assessedCombinations,
      highOverallRisk,

      shortageRiskCount: shortageExposure.length,
      shortageUnits,

      expiryExposure,
      expiryRiskCombinations,
    };
  }, [risks]);

  // -------------------------------------------------------
  // RISK DISTRIBUTION
  // -------------------------------------------------------

  const distribution = useMemo(() => {
    const categories = [
      {
        title: "Shortage Risk",
        key: "shortageRisk",
        description: "Combinations with MEDIUM or HIGH shortage risk",
        color: "bg-red-500",
      },
      {
        title: "Excess Stock Risk",
        key: "excessRisk",
        description: "Combinations with MEDIUM or HIGH excess risk",
        color: "bg-orange-500",
      },
      {
        title: "Expiry Risk",
        key: "expiryRisk",
        description: "Combinations with MEDIUM or HIGH expiry risk",
        color: "bg-purple-500",
      },
    ];

    return categories.map((category) => {
      const count = risks.filter((item) =>
        isElevated(item[category.key])
      ).length;

      const percentage = risks.length
        ? (count / risks.length) * 100
        : 0;

      return {
        ...category,
        count,
        percentage,
      };
    });
  }, [risks]);

  // -------------------------------------------------------
  // SEARCH AND FILTER
  // -------------------------------------------------------

  const filteredRisks = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return risks.filter((item) => {
      let matchesFilter = true;

      if (filter === "Shortage") {
        matchesFilter = isElevated(item.shortageRisk);
      } else if (filter === "Excess Stock") {
        matchesFilter = isElevated(item.excessRisk);
      } else if (filter === "Expiry") {
        matchesFilter = isElevated(item.expiryRisk);
      }

      const matchesSearch =
        !searchTerm ||
        item.group.toLowerCase().includes(searchTerm) ||
        item.component.toLowerCase().includes(searchTerm) ||
        item.overallRisk.toLowerCase().includes(searchTerm);

      return matchesFilter && matchesSearch;
    });
  }, [risks, filter, search]);

  // -------------------------------------------------------
  // ALERTS
  // -------------------------------------------------------

  const importantAlerts = useMemo(() => {
    return risks
      .filter((item) =>
        ["HIGH", "MEDIUM"].includes(item.overallRisk)
      )
      .sort((a, b) => {
        const priority = {
          HIGH: 2,
          MEDIUM: 1,
          LOW: 0,
          UNKNOWN: -1,
        };

        return (
          priority[b.overallRisk] -
          priority[a.overallRisk]
        );
      })
      .slice(0, 6);
  }, [risks]);

  // -------------------------------------------------------
  // RECOMMENDATIONS FROM ACTUAL RISK RESULTS
  // -------------------------------------------------------

  const recommendations = useMemo(() => {
    const items = [];

    risks.forEach((item) => {
      if (isElevated(item.shortageRisk)) {
        items.push({
          id: `${item.id}-shortage`,
          group: item.group,
          component: item.component,
          type: "Shortage",
          risk: item.shortageRisk,
          value: `${formatNumber(item.shortageGap)} units shortage gap`,
          description:
            "Review replenishment requirements based on the forecast and safety stock.",
        });
      }

      if (isElevated(item.excessRisk)) {
        items.push({
          id: `${item.id}-excess`,
          group: item.group,
          component: item.component,
          type: "Excess Stock",
          risk: item.excessRisk,
          value: `${formatNumber(item.excessUnits)} excess units`,
          description:
            "Review inventory allocation and upcoming collection plans.",
        });
      }

      if (isElevated(item.expiryRisk)) {
        items.push({
          id: `${item.id}-expiry`,
          group: item.group,
          component: item.component,
          type: "Expiry",
          risk: item.expiryRisk,
          value: `${formatNumber(item.expiryExposure)} estimated exposure units`,
          description:
            "Review stock rotation and apply FEFO where batch-level expiry information is available.",
        });
      }
    });

    const priority = {
      HIGH: 2,
      MEDIUM: 1,
      LOW: 0,
      UNKNOWN: -1,
    };

    return items.sort(
      (a, b) => priority[b.risk] - priority[a.risk]
    );
  }, [risks]);

  // -------------------------------------------------------
  // EXPLANATIONS
  // -------------------------------------------------------

  function getExplanation(item, category) {
    const explanations = item.explanations;

    if (!explanations || typeof explanations !== "object") {
      return null;
    }

    const value =
      explanations[category] ??
      explanations[`${category}_explanation`] ??
      explanations[`${category}_risk`];

    if (typeof value === "string") {
      return value;
    }

    if (value && typeof value === "object") {
      return (
        value.explanation ??
        value.description ??
        value.message ??
        null
      );
    }

    return null;
  }

  // -------------------------------------------------------
  // RENDER
  // -------------------------------------------------------

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-5 md:p-8">
        <LoadingState message="Loading all blood inventory risk assessments..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 p-5 md:p-8">
        <ErrorState
          title="Risk Analysis Failed"
          message="Unable to retrieve risk assessments from the backend."
          onRetry={fetchRiskData}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <main className="space-y-7 p-5 md:p-8">

        {/* HEADER */}

        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Risk Analysis
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              ML-based blood inventory risk monitoring and decision support.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={isRefreshing ? "animate-spin" : ""}
            />

            {isRefreshing ? "Refreshing..." : "Refresh Analysis"}
          </button>
        </section>

        {/* DATA STATUS */}

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2 text-sm">
            <Activity size={17} className="text-green-600" />

            <span className="font-medium">
              {stats.assessedCombinations} of 24 combinations assessed
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            {failedCount > 0 && (
              <span className="font-semibold text-amber-600">
                {failedCount} failed requests
              </span>
            )}

            {risks[0]?.inventoryDate && (
              <span>
                Inventory date: {risks[0].inventoryDate}
              </span>
            )}
          </div>
        </section>

        {/* OVERVIEW CARDS */}

        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Assessed Combinations"
            value={`${stats.assessedCombinations}/24`}
            subtitle="Unique blood group and component pairs"
            icon={Droplets}
            color="bg-blue-50 text-blue-600"
          />

          <StatCard
            title="High Overall Risk"
            value={stats.highOverallRisk}
            subtitle="Combinations classified as HIGH"
            icon={ShieldAlert}
            color="bg-red-50 text-red-600"
          />

          <StatCard
            title="Shortage Exposure"
            value={`${formatNumber(stats.shortageUnits)} units`}
            subtitle={`${stats.shortageRiskCount} combinations with MEDIUM or HIGH risk`}
            icon={TrendingDown}
            color="bg-orange-50 text-orange-600"
          />

          <StatCard
            title="Expiry Exposure"
            value={`${formatNumber(stats.expiryExposure)} units`}
            subtitle={`${stats.expiryRiskCombinations} combinations with MEDIUM or HIGH expiry risk`}
            icon={Clock}
            color="bg-purple-50 text-purple-600"
          />
        </section>

        {/* RISK DISTRIBUTION */}

        <section className="grid gap-5 lg:grid-cols-2">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold">
              Risk Distribution
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Number of combinations with elevated risk in each category
            </p>

            <div className="mt-7 space-y-7">
              {distribution.map((item) => (
                <div key={item.key}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">
                        {item.title}
                      </p>

                      <p className="text-xs text-slate-500">
                        {item.description}
                      </p>
                    </div>

                    <span className="font-bold tabular-nums">
                      {item.count}/{risks.length}
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${item.color}`}
                      style={{
                        width: `${item.percentage}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* IMPORTANT ALERTS */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="text-red-600"
                size={21}
              />

              <h2 className="font-bold">
                Important Inventory Alerts
              </h2>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Highest overall risk combinations from the backend
            </p>

            {importantAlerts.length === 0 ? (
              <div className="mt-6">
                <EmptyState
                  title="No Elevated Overall Risks"
                  message="No combinations currently have a MEDIUM or HIGH overall risk."
                />
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {importantAlerts.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                  >
                    <div>
                      <p className="font-semibold">
                        {item.group} - {item.component}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Current stock: {formatNumber(item.currentStock)} units
                        {" · "}
                        7-day demand: {formatNumber(item.forecastDemand)} units
                      </p>
                    </div>

                    <RiskBadge status={item.overallRisk} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* RISK ASSESSMENT TABLE */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="p-5">
            <h2 className="font-bold">
              Inventory Risk Assessment
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Individual shortage, excess stock, expiry and overall risk classifications
            </p>
          </div>

          <div className="flex flex-wrap gap-3 px-5 pb-5">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search blood group or component..."
              iconSize={17}
              inputClassName="focus:border-red-400 focus:ring-red-100"
            />

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-400"
            >
              {RISK_FILTERS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {filteredRisks.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No Matching Risk Records"
                message="Try changing your search term or risk category filter."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1150px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Blood Group</th>
                    <th className="px-5 py-4">Current Stock</th>
                    <th className="px-5 py-4">7-Day Demand</th>
                    <th className="px-5 py-4">Safety Stock</th>
                    <th className="px-5 py-4">Shortage</th>
                    <th className="px-5 py-4">Excess</th>
                    <th className="px-5 py-4">Expiry</th>
                    <th className="px-5 py-4">Overall Risk</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRisks.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-bold">
                        {item.group} {item.component}
                      </td>

                      <td className="px-5 py-4 tabular-nums">
                        {formatNumber(item.currentStock)}
                      </td>

                      <td className="px-5 py-4 tabular-nums">
                        {formatNumber(item.forecastDemand)}
                      </td>

                      <td className="px-5 py-4 tabular-nums">
                        {formatNumber(item.safetyStock)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <RiskBadge status={item.shortageRisk} />

                          <p className="text-xs text-slate-500">
                            Gap: {formatNumber(item.shortageGap)} units
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <RiskBadge status={item.excessRisk} />

                          <p className="text-xs text-slate-500">
                            {formatNumber(item.excessUnits)} units
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <RiskBadge status={item.expiryRisk} />

                          <p className="text-xs text-slate-500">
                            {formatNumber(item.expiryExposure)} units
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <RiskBadge status={item.overallRisk} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Showing {filteredRisks.length} of {risks.length} assessed combinations
          </div>
        </section>

        {/* RECOMMENDED ACTIONS */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="font-bold">
              Risk-Based Recommended Actions
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Suggestions generated from actual backend risk classifications
            </p>
          </div>

          {recommendations.length === 0 ? (
            <EmptyState
              title="No Elevated Risk Actions"
              message="No MEDIUM or HIGH risk categories currently require attention."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {recommendations.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">
                      {item.type}
                    </span>

                    <RiskBadge status={item.risk} />
                  </div>

                  <h3 className="font-semibold">
                    {item.group} - {item.component}
                  </h3>

                  <p className="mt-2 text-sm font-medium text-slate-700">
                    {item.value}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* METHODOLOGY AND DATA LIMITATIONS */}

        <section className="rounded-xl border border-blue-100 bg-blue-50 p-5">
          <div className="flex gap-3">
            <Info
              className="mt-1 shrink-0 text-blue-600"
              size={22}
            />

            <div>
              <h3 className="font-bold text-blue-800">
                Risk Assessment Methodology
              </h3>

              <p className="mt-2 text-sm leading-6 text-blue-700">
                SmartBlood uses the backend risk engine's shortage,
                excess-stock and expiry classifications. The dashboard
                displays the returned risk levels and exposure values;
                it does not independently recalculate ML risk scores.
              </p>

              <p className="mt-2 text-sm leading-6 text-blue-700">
                Expiry exposure is an estimated historical aggregate
                proxy based on expired units and collected units. It is
                not a batch-level expiry prediction because individual
                batch expiry dates are not available in the historical
                dataset.
              </p>

              <p className="mt-2 text-sm leading-6 text-blue-700">
                The overall risk score is an ordinal severity score,
                not a probability or percentage. The backend currently
                returns LOW, MEDIUM and HIGH risk classifications.
              </p>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
