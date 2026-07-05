"use client";
import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";

interface Props {
  score: number;
  label: string;
  riskLevel: string;
}

const riskColors: Record<string, string> = {
  LOW:    "#22c55e",
  MEDIUM: "#f59e0b",
  HIGH:   "#ef4444",
};

export default function ScoreGauge({ score, label, riskLevel }: Props) {
  const pct = ((score - 300) / 600) * 100;
  const color = riskColors[riskLevel] || "#3b82f6";
  const data = [{ value: pct }];

  return (
    <div className="flex flex-col items-center shrink-0">
      <div className="relative">
        <RadialBarChart
          width={160}
          height={160}
          cx={80}
          cy={80}
          innerRadius={52}
          outerRadius={74}
          barSize={16}
          data={data}
          startAngle={90}
          endAngle={-270}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar
            dataKey="value"
            cornerRadius={10}
            fill={color}
            background={{ fill: "#1e3a5f" }}
          />
        </RadialBarChart>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-white">{score}</span>
          <span className="text-xs text-gray-400">/ 900</span>
        </div>
      </div>
      <span
        className="mt-1 px-3 py-0.5 rounded-full text-xs font-bold"
        style={{ backgroundColor: color + "22", color }}
      >
        {label}
      </span>
    </div>
  );
}
