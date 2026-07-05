interface Props {
  source: string;
  status: "verified" | "partial" | "unavailable";
}

const statusConfig = {
  verified:    { color: "#22c55e", label: "Verified" },
  partial:     { color: "#f59e0b", label: "Partial" },
  unavailable: { color: "#6b7280", label: "N/A" },
};

export default function DataSourceBadge({ source, status }: Props) {
  const cfg = statusConfig[status];
  return (
    <div className="flex items-center gap-2 bg-slate-800 rounded-lg px-2 sm:px-3 py-2 border border-slate-700 min-w-0">
      <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cfg.color }} />
      <div className="min-w-0">
        <p className="text-xs font-bold text-white truncate">{source}</p>
        <p className="text-xs truncate" style={{ color: cfg.color }}>{cfg.label}</p>
      </div>
    </div>
  );
}
