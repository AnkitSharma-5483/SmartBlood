
"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

const data = [
  { name: "Shortage Risk", value: 12 },
  { name: "Excess Stock Risk", value: 8 },
  { name: "Expiry Risk", value: 15 },
];

const COLORS = ["#dc2626", "#f59e0b", "#2563eb"];

export default function RiskChart() {
  return (
    <div className="w-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

      <div className="mb-5">
        <h2 className="text-lg font-semibold text-slate-800">
          Inventory Risk Analysis
        </h2>

        <p className="text-sm text-slate-500">
          Distribution of identified inventory risks
        </p>
      </div>

      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>

            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={95}
              innerRadius={55}
              paddingAngle={4}
              label
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index]}
                />
              ))}
            </Pie>

            <Tooltip />

            <Legend />

          </PieChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
}
