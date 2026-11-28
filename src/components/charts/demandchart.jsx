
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

const data = [
  { day: "Mon", actual: 120, predicted: 125 },
  { day: "Tue", actual: 135, predicted: 130 },
  { day: "Wed", actual: 110, predicted: 115 },
  { day: "Thu", actual: 150, predicted: 145 },
  { day: "Fri", actual: 160, predicted: 155 },
  { day: "Sat", actual: 140, predicted: 145 },
  { day: "Sun", actual: 170, predicted: 165 },
];

export default function DemandChart() {
  return (
    <div className="w-full min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">

      {/* Chart Header */}
      <div className="mb-4 sm:mb-5">
        <h2 className="text-base sm:text-lg font-semibold text-slate-800">
          Blood Demand Forecast
        </h2>

        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Actual vs predicted blood demand
        </p>
      </div>

      {/* Responsive Chart */}
      <div className="w-full min-w-0 h-[240px] sm:h-[300px] lg:h-[320px]">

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
              dataKey="day"
              tick={{ fontSize: 11 }}
              tickMargin={8}
              interval="preserveStartEnd"
            />

            <YAxis
              tick={{ fontSize: 11 }}
              width={40}
              tickMargin={5}
            />

            <Tooltip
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
              dataKey="actual"
              name="Actual Demand"
              stroke="#2563eb"
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />

            <Line
              type="monotone"
              dataKey="predicted"
              name="Predicted Demand"
              stroke="#dc2626"
              strokeWidth={2.5}
              strokeDasharray="5 5"
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />

          </LineChart>
        </ResponsiveContainer>

      </div>
    </div>
  );
}
