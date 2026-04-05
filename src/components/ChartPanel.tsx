"use client";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { ChartConfig } from "@/lib/types";

const COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#06b6d4",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#14b8a6",
];

const TOOLTIP_STYLE = {
  background: "#1f2937",
  border: "1px solid #374151",
  borderRadius: "8px",
  fontSize: "12px",
};

function formatLabel(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

function formatValue(value: number, key?: string): string {
  const isCurrency = key
    ? /rev|revenue|sales|amount/i.test(key)
    : false;
  const prefix = isCurrency ? "$" : "";
  if (Math.abs(value) >= 1e9) return `${prefix}${(value / 1e9).toFixed(1)}B`;
  if (Math.abs(value) >= 1e6) return `${prefix}${(value / 1e6).toFixed(1)}M`;
  if (Math.abs(value) >= 1e3) return `${prefix}${(value / 1e3).toFixed(1)}K`;
  return isCurrency ? `${prefix}${value.toLocaleString()}` : value.toLocaleString();
}

function renderChart(config: ChartConfig) {
  const { type, data, xKey, yKey } = config;

  switch (type) {
    case "bar":
      return (
        <BarChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis
            dataKey={xKey}
            stroke="#6b7280"
            fontSize={11}
            tickLine={false}
          />
          <YAxis
            stroke="#6b7280"
            fontSize={11}
            tickLine={false}
            tickFormatter={(v: number) => formatValue(v, yKey)}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(v: number) => [formatValue(v, yKey), formatLabel(yKey)]}
            labelFormatter={(l) => formatLabel(String(l))}
          />
          <Bar
            dataKey={yKey}
            fill="#3b82f6"
            radius={[4, 4, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      );

    case "line":
      return (
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis
            dataKey={xKey}
            stroke="#6b7280"
            fontSize={11}
            tickLine={false}
          />
          <YAxis
            stroke="#6b7280"
            fontSize={11}
            tickLine={false}
            tickFormatter={(v: number) => formatValue(v, yKey)}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(v: number) => [formatValue(v, yKey), formatLabel(yKey)]}
          />
          <Line
            type="monotone"
            dataKey={yKey}
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ fill: "#3b82f6", strokeWidth: 0, r: 4 }}
            activeDot={{ r: 6, fill: "#60a5fa" }}
          />
        </LineChart>
      );

    case "pie":
      return (
        <PieChart>
          <Pie
            data={data}
            dataKey={yKey}
            nameKey={xKey}
            cx="50%"
            cy="50%"
            outerRadius={85}
            innerRadius={40}
            strokeWidth={0}
            paddingAngle={2}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(v: number) => [formatValue(v, yKey), formatLabel(yKey)]}
          />
          <Legend
            wrapperStyle={{ fontSize: "11px", color: "#9ca3af" }}
          />
        </PieChart>
      );

    default:
      if (!data || data.length === 0) {
        return <div className="text-xs text-gray-500 p-4 text-center">No data to display</div>;
      }
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-800">
                {Object.keys(data[0] || {}).map((key) => (
                  <th
                    key={key}
                    className="text-left py-2 px-3 text-gray-400 font-medium"
                  >
                    {formatLabel(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={i} className="border-b border-gray-800/50">
                  {Object.values(row).map((val, j) => (
                    <td key={j} className="py-1.5 px-3 text-gray-300">
                      {typeof val === "number" ? formatValue(val, Object.keys(row)[j]) : String(val)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

interface ChartPanelProps {
  config: ChartConfig | null;
}

export default function ChartPanel({ config }: ChartPanelProps) {
  if (!config) {
    return (
      <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 p-8 text-center">
        <BarChart3 className="w-8 h-8 text-gray-700 mx-auto mb-2" />
        <p className="text-sm text-gray-600">
          Visualization will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-800/40 border-b border-gray-800/60">
        <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
        <span className="text-xs font-medium text-gray-300">
          {config.title}
        </span>
        <span className="text-[10px] text-gray-600 ml-auto uppercase tracking-wider">
          {config.type}
        </span>
      </div>
      <div className={config.type === "table" ? "p-2" : "p-4 h-72"}>
        {config.type === "table" ? (
          renderChart(config)
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {renderChart(config)}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
