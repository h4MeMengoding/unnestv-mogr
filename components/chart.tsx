"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMetric, formatTime } from "../lib/ui";

export type Point = { at: number; value: number | null };

/** Split on nulls and time gaps so missing data stays visible. */
function graphSeries(points: Point[], maxGap: number) {
  const segments: Point[][] = [];
  let current: Point[] = [];
  const flush = () => {
    if (current.length) segments.push(current);
    current = [];
  };
  for (const point of points) {
    if (point.value == null) {
      flush();
      continue;
    }
    if (current.length && point.at - current[current.length - 1].at > maxGap)
      flush();
    current.push(point);
  }
  flush();
  return segments.flatMap((segment, index) =>
    segment.map((point) => ({
      at: point.at,
      segment: index,
      [`value_${index}`]: point.value,
    })),
  );
}

export const chartHeights = {
  large: "h-52 sm:h-60 lg:h-[300px]",
  compact: "h-44 sm:h-48 lg:h-64",
  default: "h-48 sm:h-56",
  combined: "h-56 sm:h-64",
} as const;

const axisTick = { fill: "#75758a", fontSize: 11 };

/** Single-series line chart. Wrap in a padded div with `text-[#003c33]`. */
export function Chart({
  points,
  label,
  unit,
  dark = false,
  gap = 2_500,
  size = "default",
}: {
  label: string;
  unit: string;
  points: Point[];
  dark?: boolean;
  gap?: number;
  size?: "default" | "compact" | "large";
}) {
  const data = graphSeries(points, gap);

  if (!data.length) {
    return (
      <div
        className={`grid place-items-center border-t border-current/20 text-sm text-current/60 ${chartHeights[size]}`}
      >
        -
      </div>
    );
  }

  const segments = [...new Set(data.map((point) => point.segment))];

  return (
    <div
      className={`border-t border-current/20 pt-3 sm:pt-4 ${chartHeights[size]}`}
      aria-label={`${label} chart; data gaps preserved`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 4, right: 2, left: -8, bottom: 0 }}
        >
          <CartesianGrid
            stroke={dark ? "#ffffff20" : "#d9d9dd"}
            strokeDasharray="2 6"
            vertical={false}
          />
          <XAxis
            dataKey="at"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(value) => formatTime(value)}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
            tick={{ fill: dark ? "#ffffff99" : "#75758a", fontSize: 11 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={36}
            tick={{ fill: dark ? "#ffffff99" : "#75758a", fontSize: 11 }}
          />
          <Tooltip
            labelFormatter={(value) => formatTime(Number(value))}
            formatter={(
              value: number | string | readonly (number | string)[] | undefined,
            ) => {
              const metric = Array.isArray(value) ? value[0] : value;
              return [
                `${Number(metric ?? 0).toLocaleString("en-US", { maximumFractionDigits: 1 })} ${unit}`,
                label,
              ];
            }}
            contentStyle={{
              background: dark ? "#17171c" : "#ffffff",
              border: `1px solid ${dark ? "#ffffff33" : "#d9d9dd"}`,
              borderRadius: "8px",
              color: dark ? "#ffffff" : "#212121",
              fontSize: "12px",
            }}
          />
          {segments.map((segment) => (
            <Line
              key={segment}
              dataKey={`value_${segment}`}
              type="linear"
              stroke={dark ? "#edfce9" : "#003c33"}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export type Series = {
  id: string;
  label: string;
  color: string;
  unit: string;
};

/** Series colors used on multi-series charts. */
export const seriesColors = ["#2563eb", "#f97316", "#8b5cf6"];

/**
 * Multi-series chart. Each series has its own Y axis: first on the left,
 * second on the right, the rest hidden.
 */
export function CombinedChart({
  data,
  series,
}: {
  data: Array<{ at: number } & Record<string, number | null>>;
  series: Series[];
}) {
  if (!data.length || !series.length)
    return (
      <div className="grid h-56 place-items-center border-t border-[#e8ebed] text-sm text-[#93939f] sm:h-64">
        -
      </div>
    );

  return (
    <div className="h-56 border-t border-[#e8ebed] pt-3 sm:h-64 sm:pt-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 6, right: 10, left: -14, bottom: 0 }}
        >
          <CartesianGrid
            stroke="#d9d9dd"
            strokeDasharray="2 6"
            vertical={false}
          />
          <XAxis
            dataKey="at"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(value) => formatTime(value)}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
            tick={axisTick}
          />
          {series.map((item, index) => (
            <YAxis
              key={item.id}
              yAxisId={item.id}
              orientation={index === 0 ? "left" : "right"}
              hide={index > 1}
              width={index === 0 ? 42 : 36}
              tickLine={false}
              axisLine={false}
              tick={index === 0 ? axisTick : { fill: item.color, fontSize: 11 }}
            />
          ))}
          <Tooltip
            labelFormatter={(value) => formatTime(Number(value))}
            formatter={(value, name) => [
              formatMetric(
                typeof value === "number" ? value : null,
                series.find((item) => item.label === name)?.unit,
                1,
              ),
              name,
            ]}
            contentStyle={{
              border: "1px solid #d9d9dd",
              borderRadius: "8px",
              fontSize: "12px",
            }}
          />
          <Legend
            iconType="circle"
            iconSize={7}
            wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }}
          />
          {series.map((item) => (
            <Line
              key={item.id}
              yAxisId={item.id}
              dataKey={item.id}
              name={item.label}
              type="linear"
              stroke={item.color}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Circular gauge. */
export function Gauge({
  label,
  value,
  unit,
  max,
  detail,
}: {
  label: string;
  value?: number | null;
  unit: string;
  max?: number | null;
  detail?: string;
}) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const ratio =
    value == null || !max ? 0 : Math.min(1, Math.max(0, value / max));
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="relative size-[116px] sm:size-[128px]"
        role="img"
        aria-label={`${label} ${value == null ? "unavailable" : `${Math.round(value)} ${unit}`}`}
      >
        <svg viewBox="0 0 100 100" className="size-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#e8ebed"
            strokeWidth="8"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#003c33"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${circumference * ratio} ${circumference}`}
          />
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="font-[Space_Grotesk,Inter,sans-serif] text-[22px] font-medium tabular-nums tracking-[-0.03em] text-[#17171c]">
            {value == null ? "-" : Math.round(value).toLocaleString("en-US")}
          </span>
          <span className="text-[11px] text-[#69737c]">{unit}</span>
        </div>
      </div>
      <p className="text-[13px] text-[#69737c]">{label}</p>
      {detail && <p className="-mt-1 text-[12px] text-[#8b959c]">{detail}</p>}
    </div>
  );
}
