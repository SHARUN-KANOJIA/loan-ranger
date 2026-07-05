"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { simulateScore, ScoreResult, SimulateParams } from "@/lib/api";

interface Props {
  baseResult: ScoreResult;
  mode?: "loan-officer" | "credit-manager";
}

interface SliderConfig {
  key: keyof SimulateParams;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  format: (v: number) => string;
  invert?: boolean; // lower = better (bounce rate, DPD)
}

const SLIDERS: SliderConfig[] = [
  {
    key: "gst_consistency",
    label: "GST Filing Consistency",
    min: 50, max: 100, step: 1, unit: "%",
    format: (v) => `${v}%`,
  },
  {
    key: "upi_bounce_rate",
    label: "UPI Bounce Rate",
    min: 0, max: 20, step: 0.5, unit: "%",
    format: (v) => `${v}%`,
    invert: true,
  },
  {
    key: "avg_monthly_surplus",
    label: "Avg Monthly Surplus",
    min: 0, max: 1000000, step: 5000, unit: "₹",
    format: (v) => v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${(v / 1000).toFixed(0)}K`,
  },
  {
    key: "employee_count",
    label: "Employee Count",
    min: 0, max: 100, step: 1, unit: "",
    format: (v) => `${v}`,
  },
  {
    key: "years_in_business",
    label: "Business Vintage",
    min: 1, max: 10, step: 1, unit: "yrs",
    format: (v) => `${v} yr${v !== 1 ? "s" : ""}`,
  },
  {
    key: "existing_loan_dpd",
    label: "Loan DPD (Days Past Due)",
    min: 0, max: 90, step: 1, unit: "days",
    format: (v) => v === 0 ? "0 (Clean)" : `${v} days`,
    invert: true,
  },
];

function getImprovementGuidance(dimensions: ScoreResult["dimensions"]): string[] {
  const tips: string[] = [];
  for (const d of dimensions) {
    if (d.name === "Revenue Health" && d.score < 60) {
      tips.push("File GST returns on time for 3 consecutive months to improve Revenue Health.");
    }
    if (d.name === "Cash Flow" && d.score < 50) {
      tips.push("Reduce UPI bounce rate below 5% by maintaining adequate account balance.");
    }
    if (d.name === "Employment Stability" && d.score < 40) {
      tips.push("Register with EPFO if you have 20+ employees — increases workforce credibility.");
    }
    if (d.name === "Financial Behaviour" && d.score < 60) {
      tips.push("Avoid overdrafts and min-balance breaches — banks flag these as liquidity risk.");
    }
    if (d.name === "Credit Readiness" && d.score < 40) {
      tips.push("A small loan with clean repayment history significantly boosts Credit Readiness.");
    }
    if (d.name === "Risk Flag Index" && d.score < 70) {
      tips.push("Resolve missed GST filings and ensure consistent cash surplus to clear risk flags.");
    }
  }
  return tips;
}

function getLoanDelta(base: ScoreResult, sim: ScoreResult): string | null {
  const bAmt = base.loan_eligibility?.max_amount ?? 0;
  const sAmt = sim.loan_eligibility?.max_amount ?? 0;
  const bBand = base.loan_eligibility?.rllr_band;
  const sBand = sim.loan_eligibility?.rllr_band;

  const lines: string[] = [];

  if (sAmt > bAmt) {
    const diff = sAmt - bAmt;
    const fmt = (n: number) => n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${(n / 1000).toFixed(0)}K`;
    lines.push(`Loan eligibility: ${fmt(bAmt)} → ${fmt(sAmt)} (+${fmt(diff)})`);
  }
  if (!base.loan_eligibility?.eligible && sim.loan_eligibility?.eligible) {
    lines.push("Unlocks loan eligibility — previously ineligible!");
  }
  if (sBand && sBand !== bBand && base.overall_score < 700 && sim.overall_score >= 700) {
    lines.push(`Rate band: RLLR+1.50% → RLLR+0.50% (Prime Band unlocked)`);
  }

  return lines.length > 0 ? lines.join(" · ") : null;
}

export default function ScoreSimulator({ baseResult, mode = "loan-officer" }: Props) {
  const [open, setOpen] = useState(false);

  const hideEmployeeSlider = (baseResult.dimensions.find(d => d.name === "Employment Stability")?.score ?? 100) <= 40 &&
    baseResult.dimensions.find(d => d.name === "Employment Stability")?.insights.some(i => i.includes("not applicable") || i.includes("EPFO")) === true;

  const heading = mode === "credit-manager" ? "Risk Mitigation Scenarios" : "Score Improvement Simulator";
  const subheading = mode === "credit-manager"
    ? "Adjust inputs to find conditions that unlock approval"
    : "Adjust inputs to see how your score could change";

  // Derive initial slider values from the base result's dimensions
  const getInitialParams = (): SimulateParams => {
    const revDim = baseResult.dimensions.find(d => d.name === "Revenue Health");
    const cfDim = baseResult.dimensions.find(d => d.name === "Cash Flow");
    const empDim = baseResult.dimensions.find(d => d.name === "Employment Stability");
    const crDim = baseResult.dimensions.find(d => d.name === "Credit Readiness");
    const fbDim = baseResult.dimensions.find(d => d.name === "Financial Behaviour");

    // Parse vintage from Credit Readiness insight
    const vintageMatch = crDim?.insights.find(i => i.includes("Business vintage"))?.match(/(\d+) year/);
    const years = vintageMatch ? parseInt(vintageMatch[1]) : 3;

    // Parse DSCR from Cash Flow insight
    const dscrMatch = cfDim?.insights.find(i => i.includes("DSCR"))?.match(/([\d.]+)x/);
    const dscr = dscrMatch ? parseFloat(dscrMatch[1]) : 1.5;

    // GST consistency from revenue insight
    const gstMatch = revDim?.insights.find(i => i.includes("filing consistency"))?.match(/([\d.]+)%/);
    const gstCons = gstMatch ? parseFloat(gstMatch[1]) : 90;

    // Bounce rate from cash flow insight
    const bounceMatch = cfDim?.insights.find(i => i.includes("bounce rate"))?.match(/([\d.]+)%/);
    const bounce = bounceMatch ? parseFloat(bounceMatch[1]) : 5;

    // Employees from employment stability
    const empMatch = empDim?.insights.find(i => i.includes("employees covered") || i.includes("Employees"))?.match(/(\d+)/);
    const employees = empMatch ? parseInt(empMatch[1]) : 0;

    // DPD from financial behaviour
    const dpdMatch = fbDim?.insights.find(i => i.includes("Days Past Due"))?.match(/max\): (\d+)/);
    const dpd = dpdMatch ? parseInt(dpdMatch[1]) : 0;

    // Surplus estimate: from loan eligibility max_amount
    const rawSurplus = baseResult.loan_eligibility?.max_amount
      ? baseResult.loan_eligibility.max_amount / (12 * (baseResult.msme_type === "Medium" ? 24 : baseResult.msme_type === "Small" ? 18 : 12))
      : 50000;
    const surplus = Math.max(10000, Math.round(rawSurplus / 5000) * 5000);
    const inflow = Math.round(surplus * dscr * (1 / (1 - 1 / dscr)) / 5000) * 5000 || surplus * 2;

    return {
      msme_type: baseResult.msme_type,
      gst_consistency: gstCons,
      upi_bounce_rate: bounce,
      avg_monthly_surplus: surplus,
      avg_monthly_inflow: Math.max(inflow, surplus * 2),
      employee_count: employees,
      years_in_business: Math.max(1, years),
      existing_loan_dpd: dpd,
    };
  };

  const [params, setParams] = useState<SimulateParams>(getInitialParams);
  const [simResult, setSimResult] = useState<ScoreResult | null>(null);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSimulation = useCallback(async (p: SimulateParams) => {
    setLoading(true);
    try {
      const r = await simulateScore(p);
      setSimResult(r);
    } catch {
      // silently ignore — show stale result
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced simulation on param change
  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSimulation(params), 120);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [params, open, runSimulation]);

  // Run once on open
  useEffect(() => {
    if (open && !simResult) runSimulation(params);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const baseScore = baseResult.overall_score;
  const simScore = simResult?.overall_score ?? baseScore;
  const delta = simScore - baseScore;

  const deltaColor = delta > 0 ? "text-green-400" : delta < 0 ? "text-red-400" : "text-gray-400";
  const deltaSign = delta > 0 ? "+" : "";

  const tips = simResult ? getImprovementGuidance(simResult.dimensions) : [];
  const loanDelta = simResult ? getLoanDelta(baseResult, simResult) : null;

  // Score bar progress
  const barPct = Math.max(0, Math.min(100, ((simScore - 300) / 600) * 100));
  const barColor = simScore >= 700 ? "bg-green-500" : simScore >= 550 ? "bg-yellow-500" : "bg-red-500";

  return (
    <div className="mt-4 rounded-2xl border border-blue-800/60 bg-slate-900/70 overflow-hidden">
      {/* Header toggle */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-lg">{mode === "credit-manager" ? "🔍" : "🎯"}</span>
          <div className="text-left">
            <p className="text-white font-semibold text-sm">{heading}</p>
            <p className="text-gray-400 text-xs">{subheading}</p>
          </div>
        </div>
        <span className="text-gray-400 text-lg">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="px-5 pb-6 space-y-6 border-t border-blue-900/50">

          {/* Score delta display */}
          <div className="mt-4 bg-slate-800/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <p className="text-gray-400 text-xs mb-1">Simulated Score</p>
              <div className="flex items-baseline gap-2">
                <span className={`text-4xl font-bold ${loading ? "opacity-50" : ""} ${simScore >= 700 ? "text-green-400" : simScore >= 550 ? "text-yellow-400" : "text-red-400"}`}>
                  {simScore}
                </span>
                <span className={`text-lg font-semibold ${deltaColor}`}>
                  {delta !== 0 && `${deltaSign}${delta}`}
                </span>
              </div>
              <p className="text-gray-400 text-xs mt-0.5">
                Base: {baseScore} · {simResult?.overall_label ?? baseResult.overall_label}
              </p>
            </div>

            {/* Progress bar */}
            <div className="flex-1">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>300</span><span>600</span><span>900</span>
              </div>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden relative">
                {/* Base score marker */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/40 z-10"
                  style={{ left: `${Math.max(0, Math.min(100, ((baseScore - 300) / 600) * 100))}%` }}
                />
                {/* Simulated fill */}
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor} ${loading ? "opacity-50" : ""}`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>High Risk</span><span>Moderate</span><span>Creditworthy</span>
              </div>
            </div>
          </div>

          {/* Loan delta callout */}
          {loanDelta && (
            <div className="bg-green-950/40 border border-green-700/50 rounded-xl px-4 py-3">
              <p className="text-green-300 text-xs font-medium">💰 {loanDelta}</p>
            </div>
          )}

          {/* Sliders */}
          <div className="space-y-4">
            <p className="text-gray-400 text-xs uppercase tracking-wider font-semibold">Adjust Inputs</p>
            {SLIDERS.filter(s => !(s.key === "employee_count" && hideEmployeeSlider)).map((s) => {
              const val = params[s.key] as number;
              const pct = ((val - s.min) / (s.max - s.min)) * 100;
              const isGood = s.invert ? val <= s.min + (s.max - s.min) * 0.3 : val >= s.min + (s.max - s.min) * 0.6;
              return (
                <div key={s.key} className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-gray-300 text-sm">{s.label}</label>
                    <span className={`text-sm font-semibold tabular-nums ${isGood ? "text-green-400" : "text-yellow-400"}`}>
                      {s.format(val)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={val}
                    onChange={(e) => {
                      const newVal = s.key === "employee_count" || s.key === "years_in_business" || s.key === "existing_loan_dpd"
                        ? parseInt(e.target.value)
                        : parseFloat(e.target.value);
                      setParams(p => ({ ...p, [s.key]: newVal }));
                    }}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer bg-slate-700
                      [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                      [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-400
                      [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:border-2
                      [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:shadow-lg"
                    style={{
                      background: `linear-gradient(to right, #3b82f6 ${pct}%, #334155 ${pct}%)`,
                    }}
                  />
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>{s.format(s.min)}</span>
                    <span>{s.format(s.max)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actionable guidance */}
          {tips.length > 0 && (
            <div className="space-y-2">
              <p className="text-gray-400 text-xs uppercase tracking-wider font-semibold">Actionable Steps</p>
              <div className="space-y-2">
                {tips.map((tip, i) => (
                  <div key={i} className="flex gap-2 bg-blue-950/30 border border-blue-900/40 rounded-lg px-3 py-2.5">
                    <span className="text-blue-400 shrink-0 text-sm">→</span>
                    <p className="text-blue-200 text-xs leading-relaxed">{tip}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* All-green state */}
          {tips.length === 0 && simResult && (
            <div className="bg-green-950/30 border border-green-800/40 rounded-lg px-4 py-3">
              <p className="text-green-300 text-xs">✓ No failing dimensions at current settings — strong credit profile.</p>
            </div>
          )}

          {/* Reset */}
          <button
            onClick={() => { setParams(getInitialParams()); setSimResult(null); }}
            className="text-xs text-gray-500 hover:text-gray-300 underline underline-offset-2 transition-colors"
          >
            Reset to actual values
          </button>
        </div>
      )}
    </div>
  );
}
