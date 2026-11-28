
"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const data = [
  { group: "A+", available: 120, issued: 80, expired: 5 },
  { group: "A-", available: 70, issued: 45, expired: 3 },
  { group: "B+", available: 150, issued: 90, expired: 7 },
  { group: "B-", available: 60, issued: 35, expired: 2 },
  { group: "AB+", available: 90, issued: 55, expired: 4 },
  { group: "AB-", available: 40, issued: 20, expired: 1 },
  { group: "O+", available: 180, issued: 120, expired: 8 },
  { group: "O-", available: 55, issued: 30, expired: 2 },
];

export default function InventoryChart() {
  return (
    <div className="w-full min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">

      {/* Header */}
      <div className="mb-4">
        <h2 className="text-base sm:text-lg font-semibold text-slate-800">
          Blood Inventory Overview
        </h2>

        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Available, issued and expired blood units
        </p>
      </div>

      {/* Chart */}
      <div className="h-[280px] w-full min-w-0 sm:h-[320px] lg:h-[350px]">

        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{
              top: 10,
              right: 10,
              left: 5,
              bottom: 5,
            }}
            barCategoryGap="20%"
            barGap={2}
          >

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e2e8f0"
            />

            <XAxis
              dataKey="group"
              tick={{ fontSize: 11 }}
              tickMargin={8}
              interval={0}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
            />

            <YAxis
              width={45}
              tick={{ fontSize: 11 }}
              tickMargin={8}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              domain={[0, "auto"]}
            />

            <Tooltip
              formatter={(value, name) => [
                `${value} units`,
                name,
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
                fontSize: "11px",
                paddingTop: "15px",
              }}
            />

            <Bar
              dataKey="available"
              name="Available"
              fill="#16a34a"
              radius={[4, 4, 0, 0]}
            />

            <Bar
              dataKey="issued"
              name="Issued"
              fill="#2563eb"
              radius={[4, 4, 0, 0]}
            />

            <Bar
              dataKey="expired"
              name="Expired"
              fill="#dc2626"
              radius={[4, 4, 0, 0]}
            />

          </BarChart>
        </ResponsiveContainer>

      </div>
    </div>
  );
}
