"use client";

import React from "react";
import type { MonthlyBarPoint } from "@/types/dashboard";

interface AnalyticsBarChartProps {
  data: MonthlyBarPoint[];
  targetThreshold?: number;
}

export function AnalyticsBarChart({ data, targetThreshold = 76 }: AnalyticsBarChartProps) {
  return (
    <div className="relative h-48 pt-4 flex flex-col justify-end">
      <div
        className="absolute left-0 right-0 border-t-[1.5px] border-dashed border-[#D4AC0D] pointer-events-none z-10"
        style={{ bottom: `calc(${targetThreshold}% * 0.78 + 24px)` }}
      />
      <div className="grid grid-cols-12 items-end gap-2 sm:gap-3 h-36 px-2">
        {data.map((bar) => (
          <div key={bar.id} className="flex flex-col items-center h-full justify-end">
            <div
              className="w-2.5 sm:w-3.5 rounded-t-md transition-all duration-300"
              style={{
                height: `${Math.max(4, bar.value)}%`,
                backgroundColor: bar.highlighted ? "#93C4B1" : "#F1F3F5",
              }}
            />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-12 text-center mt-2.5 text-xs font-medium text-gray-500">
        {data.map((bar) => (
          <span key={`${bar.id}-label`} className="col-span-1 whitespace-nowrap">
            {bar.monthLabel ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}

interface SparklineProps {
  points: number[];
  color: string;
}

export function Sparkline({ points, color }: SparklineProps) {
  const width = 120;
  const height = 36;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const pathData = points
    .map((val, idx) => {
      const x = (idx / Math.max(1, points.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 8) - 4;
      return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-9 overflow-visible">
      <path d={pathData} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface DonutGaugeProps {
  percentage: number;
  color: string;
}

export function DonutGauge({ percentage, color }: DonutGaugeProps) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  return (
    <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radius} fill="transparent" stroke="#EEF0F4" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="transparent"
          stroke={color}
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-xs font-bold" style={{ color }}>
        {Math.round(percentage)}%
      </span>
    </div>
  );
}

interface SplineAreaChartProps {
  points: number[];
  labels: string[];
}

export function SplineAreaChart({ points, labels }: SplineAreaChartProps) {
  const width = 260;
  const height = 90;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const coords = points.map((val, idx) => ({
    x: (idx / Math.max(1, points.length - 1)) * width,
    y: height - ((val - min) / range) * (height - 16) - 8,
  }));

  const d = coords.reduce((acc, point, i, arr) => {
    if (i === 0) return `M ${point.x},${point.y}`;
    const prev = arr[i - 1];
    if (!prev) return acc;
    const cpX = (prev.x + point.x) / 2;
    return `${acc} C ${cpX},${prev.y} ${cpX},${point.y} ${point.x},${point.y}`;
  }, "");

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-24 overflow-visible">
        <path d={d} fill="none" stroke="#4A5568" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div className="flex justify-between text-[10px] text-gray-400 mt-2">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}
