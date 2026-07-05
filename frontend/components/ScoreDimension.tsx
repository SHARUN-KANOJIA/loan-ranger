import { DimensionScore } from "@/lib/api";

interface Props {
  dimension: DimensionScore;
}

export default function ScoreDimension({ dimension }: Props) {
  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-semibold text-white">{dimension.name}</span>
        <span
          className="text-xs font-bold px-2 py-0.5 rounded-full"
          style={{ backgroundColor: dimension.color + "22", color: dimension.color }}
        >
          {dimension.label}
        </span>
      </div>
      <div className="w-full bg-slate-700 rounded-full h-2 mb-3">
        <div
          className="h-2 rounded-full transition-all duration-700"
          style={{ width: `${dimension.score}%`, backgroundColor: dimension.color }}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-400 mb-2">
        <span>Score</span>
        <span className="font-bold" style={{ color: dimension.color }}>{dimension.score}/100</span>
      </div>
      <ul className="space-y-1">
        {dimension.insights.map((insight, i) => (
          <li key={i} className="text-xs text-gray-400 flex items-start gap-1">
            <span className="mt-0.5" style={{ color: dimension.color }}>•</span>
            {insight}
          </li>
        ))}
      </ul>
    </div>
  );
}
