"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getPortfolioData, PortfolioEntry } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip,
} from "recharts";

const RISK_COLORS: Record<string, string> = { LOW: "#22c55e", MEDIUM: "#f59e0b", HIGH: "#f97316", "VERY HIGH": "#ef4444" };
const RISK_PD: Record<string, number> = { LOW: 0.01, MEDIUM: 0.05, HIGH: 0.15, "VERY HIGH": 0.35 };

// PAN lookup so we can navigate to /portfolio/[pan] instead of by GSTIN
const GSTIN_TO_PAN: Record<string, string> = {
  "06AACFG4823P1ZM": "AACFG4823P",
  "27AABCU9603R1ZX": "AABCU9603R",
  "33AAKFR8421M1ZP": "AAKFR8421M",
  "29AALCP5784N1ZK": "AALCP5784N",
  "24AABPM3421K1ZR": "AABPM3421K",
};

function fmt(n: number) {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${(n / 1000).toFixed(0)}K`;
}

function RiskBadge({ level }: { level: string }) {
  const colors: Record<string, string> = {
    LOW: "bg-green-900/50 text-green-300 border-green-700",
    MEDIUM: "bg-yellow-900/50 text-yellow-300 border-yellow-700",
    HIGH: "bg-orange-900/50 text-orange-300 border-orange-700",
    "VERY HIGH": "bg-red-900/50 text-red-300 border-red-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${colors[level] ?? "bg-slate-700 text-gray-300"}`}>
      {level}
    </span>
  );
}

const STATUS_LABELS: Record<string, string> = {
  Creditworthy: "Approved",
  "Moderate Risk": "Conditional",
  "High Risk": "Inclusion Band",
  "Very High Risk": "Rejected",
};

export default function PortfolioPage() {
  const router = useRouter();
  const [data, setData] = useState<PortfolioEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMsme, setFilterMsme] = useState("all");
  const [filterRisk, setFilterRisk] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    getPortfolioData().then((d) => { setData(d); setLoading(false); });
  }, []);

  const filtered = data
    .filter(e => filterMsme === "all" || e.msme_type === filterMsme)
    .filter(e => filterRisk === "all" || e.risk_level === filterRisk)
    .filter(e => filterStatus === "all" || STATUS_LABELS[e.overall_label] === filterStatus)
    .sort((a, b) => sortAsc ? a.overall_score - b.overall_score : b.overall_score - a.overall_score);

  const approved = data.filter(e => e.overall_label === "Creditworthy").length;
  const conditional = data.filter(e => e.overall_label === "Moderate Risk").length;
  const inclusion = data.filter(e => e.overall_label === "High Risk").length;
  const rejected = data.filter(e => e.overall_label === "Very High Risk").length;
  const totalCredit = data.filter(e => e.loan_eligibility.eligible).reduce((s, e) => s + e.loan_eligibility.max_amount, 0);
  const expectedLoss = data.reduce((s, e) => s + (e.loan_eligibility.max_amount || 0) * (RISK_PD[e.risk_level] ?? 0.05), 0);
  const inclusionExposure = data.filter(e => e.risk_level === "HIGH").reduce((s, e) => s + (e.loan_eligibility.max_amount || 0), 0);

  // Aggregate radar — average dimension scores across all profiles
  const dimNames = data[0]?.dimensions.map(d => d.name) ?? [];
  const radarData = dimNames.map(name => {
    const avg = data.length
      ? Math.round(data.reduce((s, e) => s + (e.dimensions.find(d => d.name === name)?.score ?? 0), 0) / data.length)
      : 0;
    const abbrev: Record<string, string> = {
      "Revenue Health": "Revenue", "Cash Flow": "Cash Flow", "Employment Stability": "Employment",
      "Financial Behaviour": "Behaviour", "Credit Readiness": "Credit", "Risk Flag Index": "Risk",
    };
    return { subject: abbrev[name] ?? name, score: avg, fullMark: 100 };
  });

  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center">
        <div className="text-blue-300 animate-pulse text-sm">Loading portfolio...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-400 text-xs font-bold uppercase tracking-widest">Credit Manager · Portfolio Dashboard</p>
            <h1 className="text-white text-2xl font-extrabold mt-1">MSME Application Portfolio</h1>
            <p className="text-gray-400 text-sm mt-0.5">{data.length} applications · Alternate data assessment</p>
          </div>
          <Button variant="ghost" onClick={() => router.push("/")} className="text-blue-300 hover:text-white text-xs">
            ← Loan Officer
          </Button>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { label: "Total Applications", value: data.length, sub: "All profiles", accent: "text-blue-400" },
            { label: "Approved", value: approved, sub: "Creditworthy (≥700)", accent: "text-green-400" },
            { label: "Conditional", value: conditional, sub: "Moderate Risk (550–699)", accent: "text-yellow-400" },
            { label: "Inclusion Band", value: inclusion, sub: "High Risk (480–549) · ₹10L OD", accent: "text-orange-400" },
            { label: "Rejected", value: rejected, sub: "Very High Risk (<480)", accent: "text-red-400" },
          ].map((k) => (
            <div key={k.label} className="bg-slate-800/60 rounded-xl border border-slate-700 p-4">
              <p className="text-gray-400 text-xs mb-1">{k.label}</p>
              <p className={`text-3xl font-bold ${k.accent}`}>{k.value}</p>
              <p className="text-gray-500 text-xs mt-0.5">{k.sub}</p>
            </div>
          ))}
        </div>

        {/* Charts + radar row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Aggregate radar */}
          <div className="bg-slate-800/60 rounded-xl border border-slate-700 p-4">
            <p className="text-white text-sm font-semibold mb-1">Portfolio Average — Dimension Radar</p>
            <p className="text-gray-500 text-xs mb-3">Average score per dimension across all {data.length} applications</p>
            <ResponsiveContainer width="100%" height={230}>
              <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#475569", fontSize: 9 }} tickCount={4} />
                <Radar name="Avg Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} dot={{ fill: "#818cf8", r: 3 }} />
                <Tooltip
                  contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
                  labelStyle={{ color: "#e2e8f0", fontSize: 12 }}
                  formatter={(v) => [`${v}/100`, "Avg Score"]}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Portfolio stats */}
          <div className="bg-slate-800/60 rounded-xl border border-slate-700 p-4 flex flex-col gap-4">
            <p className="text-white text-sm font-semibold">Portfolio Economics</p>
            <div className="space-y-3">
              {[
                { label: "Total Sanctionable Credit", value: fmt(totalCredit), color: "text-green-400" },
                { label: "Expected Portfolio Loss", value: fmt(expectedLoss), color: "text-yellow-400" },
                { label: "Inclusion Band Exposure", value: inclusionExposure > 0 ? fmt(inclusionExposure) : "₹0", color: "text-orange-400" },
                { label: "EL / Portfolio", value: totalCredit > 0 ? `${((expectedLoss / totalCredit) * 100).toFixed(1)}%` : "—", color: "text-yellow-300" },
                { label: "Approval Rate", value: `${Math.round((approved + conditional) / data.length * 100)}%`, color: "text-blue-400" },
              ].map(r => (
                <div key={r.label} className="flex justify-between items-center border-b border-slate-700/50 pb-2 last:border-0">
                  <span className="text-gray-400 text-sm">{r.label}</span>
                  <span className={`font-bold text-lg ${r.color}`}>{r.value}</span>
                </div>
              ))}
            </div>
            <div className="mt-auto space-y-2">
              <div className="bg-blue-950/50 border border-blue-700/40 rounded-lg px-4 py-3">
                <p className="text-blue-200 text-xs leading-relaxed">
                  <strong>{approved + conditional + inclusion} of {data.length}</strong> profiles eligible via alternate data — no CIBIL score required.
                  Unlocks <strong>{fmt(totalCredit)}</strong> in credit to previously underserved MSMEs.
                </p>
              </div>
              <div className="bg-indigo-950/50 border border-indigo-700/40 rounded-lg px-4 py-3">
                <p className="text-indigo-300 text-xs font-bold uppercase tracking-widest mb-1">Financial Inclusion Impact</p>
                <p className="text-indigo-200 text-xs leading-relaxed">
                  <strong>{inclusion + (data.filter(e => e.overall_label === "Moderate Risk" && e.msme_type === "Micro").length)} of {data.length}</strong> applicants are credit-invisible — no CIBIL bureau score.
                  Approved via alternate data alone. This is the inclusion thesis.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap gap-3 items-center">
          <p className="text-gray-400 text-xs uppercase tracking-widest font-semibold">Filter:</p>
          <Select value={filterMsme} onValueChange={(v) => { if (v) setFilterMsme(v); }}>
            <SelectTrigger className="w-36 h-8 text-xs bg-slate-800 border-slate-600 text-gray-300">
              <SelectValue placeholder="MSME Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Micro">Micro</SelectItem>
              <SelectItem value="Small">Small</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterRisk} onValueChange={(v) => { if (v) setFilterRisk(v); }}>
            <SelectTrigger className="w-36 h-8 text-xs bg-slate-800 border-slate-600 text-gray-300">
              <SelectValue placeholder="Risk Level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Risk</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={(v) => { if (v) setFilterStatus(v); }}>
            <SelectTrigger className="w-36 h-8 text-xs bg-slate-800 border-slate-600 text-gray-300">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Approved">Approved</SelectItem>
              <SelectItem value="Conditional">Conditional</SelectItem>
              <SelectItem value="Inclusion Band">Inclusion Band</SelectItem>
              <SelectItem value="Rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-gray-500 text-xs ml-auto">{filtered.length} of {data.length} shown</p>
        </div>

        {/* Application table */}
        <div className="bg-slate-800/60 rounded-xl border border-slate-700 overflow-hidden">
          {/* Table header */}
          <div className="px-5 py-3 bg-slate-700/40 border-b border-slate-700 grid grid-cols-12 gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            <div className="col-span-4">Business</div>
            <div className="col-span-1 text-center">Type</div>
            <div className="col-span-1 text-center">Risk</div>
            <div
              className="col-span-1 text-center cursor-pointer hover:text-white select-none"
              onClick={() => setSortAsc(s => !s)}
            >
              Score {sortAsc ? "↑" : "↓"}
            </div>
            <div className="col-span-1 text-center">Status</div>
            <div className="col-span-2 text-right">Loan Amount</div>
            <div className="col-span-2 text-right">Action</div>
          </div>

          {filtered.map((entry) => {
            const el = entry.loan_eligibility;
            const pan = GSTIN_TO_PAN[entry.gstin] ?? entry.gstin;
            const status = STATUS_LABELS[entry.overall_label] ?? "—";
            const statusColor =
              status === "Approved" ? "text-green-400" :
              status === "Conditional" ? "text-yellow-400" :
              status === "Inclusion Band" ? "text-orange-400" :
              "text-red-400";

            return (
              <div
                key={entry.gstin}
                className="px-5 py-4 grid grid-cols-12 gap-2 items-center border-b border-slate-700/60 last:border-0 hover:bg-slate-700/20 cursor-pointer transition-colors"
                onClick={() => router.push(`/portfolio/${encodeURIComponent(pan)}`)}
              >
                <div className="col-span-4 min-w-0">
                  <p className="text-white text-sm font-semibold truncate">{entry.business_name}</p>
                  <p className="text-gray-500 text-xs font-mono truncate">{entry.gstin}</p>
                </div>
                <div className="col-span-1 text-center">
                  <span className="text-gray-400 text-xs">{entry.msme_type}</span>
                </div>
                <div className="col-span-1 flex justify-center">
                  <RiskBadge level={entry.risk_level} />
                </div>
                <div className="col-span-1 text-center">
                  <p className="text-xl font-bold" style={{ color: RISK_COLORS[entry.risk_level] }}>
                    {entry.overall_score}
                  </p>
                </div>
                <div className="col-span-1 text-center">
                  <span className={`text-xs font-semibold ${statusColor}`}>{status}</span>
                </div>
                <div className="col-span-2 text-right">
                  {el.eligible ? (
                    <>
                      <p className="text-green-400 text-sm font-semibold">{fmt(el.max_amount)}</p>
                      <p className="text-gray-500 text-xs truncate">{el.rllr_band?.split("(")[0]}</p>
                    </>
                  ) : (
                    <p className="text-red-400 text-sm font-semibold">Ineligible</p>
                  )}
                </div>
                <div className="col-span-2 flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => { e.stopPropagation(); router.push(`/portfolio/${encodeURIComponent(pan)}`); }}
                    className="text-blue-400 hover:text-white text-xs"
                  >
                    Review File →
                  </Button>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="px-5 py-8 text-center text-gray-500 text-sm">No profiles match current filters.</div>
          )}
        </div>

      </div>
    </main>
  );
}
