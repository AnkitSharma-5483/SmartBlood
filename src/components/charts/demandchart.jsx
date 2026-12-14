
"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export default function DemandChart({
  data = [],
  loading = false,
  error = "",
}) {
  
const formatDate = (value) => {
  if (!value) return "";

  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) return value;

  // Construct the date in UTC to avoid timezone shifting.
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
};


  return (
    <div className="w-full min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
      <div className="mb-4 sm:mb-5">
        <h2 className="text-base font-semibold text-slate-800 sm:text-lg">
          7-Day Blood Demand Forecast
        </h2>

        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          Aggregated predicted demand across all blood groups and components
        </p>
      </div>

      {loading ? (
        <div className="flex h-[240px] items-center justify-center text-sm text-slate-500 sm:h-[300px]">
          Loading forecast data...
        </div>
      ) : error ? (
        <div className="flex h-[240px] items-center justify-center px-4 text-center text-sm text-red-600 sm:h-[300px]">
          {error}
        </div>
      ) : data.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center text-sm text-slate-500 sm:h-[300px]">
          No forecast data available.
        </div>
      ) : (
        <div className="h-[240px] w-full min-w-0 sm:h-[300px] lg:h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{
                top: 10,
                right: 10,
                left: -15,
                bottom: 5,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                tick={{ fontSize: 11 }}
                tickMargin={8}
                interval="preserveStartEnd"
              />

              <YAxis
                tick={{ fontSize: 11 }}
                width={50}
                tickMargin={5}
              />

              <Tooltip
                labelFormatter={(value) => formatDate(value)}
                formatter={(value) => [
                  Number(value).toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  }),
                  "Predicted Demand",
                ]}
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                }}
              />

              <Legend
                verticalAlign="bottom"
                align="center"
                wrapperStyle={{
                  fontSize: "12px",
                  paddingTop: "12px",
                }}
              />

              <Line
                type="monotone"
                dataKey="predicted"
                name="Predicted Demand"
                stroke="#dc2626"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
