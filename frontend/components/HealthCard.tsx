"use client";
import { useState } from "react";
import { ScoreResult } from "@/lib/api";
import ScoreGauge from "./ScoreGauge";
import ScoreDimension from "./ScoreDimension";
import AIInsight from "./AIInsight";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip,
} from "recharts";

interface Props {
  result: ScoreResult;
  pan?: string;
}

function fmtAmount(rupees: number): string {
  if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(rupees % 10000000 === 0 ? 0 : 1)}Cr`;
  if (rupees >= 100000) return `₹${Math.round(rupees / 100000)}L`;
  return `₹${rupees.toLocaleString("en-IN")}`;
}

const DIM_ABBREV: Record<string, string> = {
  "Revenue Health": "Revenue",
  "Cash Flow": "Cash Flow",
  "Employment Stability": "Employment",
  "Financial Behaviour": "Behaviour",
  "Credit Readiness": "Credit",
  "Risk Flag Index": "Risk",
};

export default function HealthCard({ result, pan }: Props) {
  const el = result.loan_eligibility;
  const [dispatched, setDispatched] = useState(false);
  const [dispatching, setDispatching] = useState(false);

  function handleDispatch() {
    setDispatching(true);
    setTimeout(() => { setDispatching(false); setDispatched(true); }, 1800);
  }

  const radarData = result.dimensions.map((d) => ({
    subject: DIM_ABBREV[d.name] ?? d.name,
    score: d.score,
    fullMark: 100,
  }));

  return (
    <div className="w-full max-w-2xl space-y-4">

      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-slate-800 rounded-2xl p-4 sm:p-5 border border-blue-800">
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-blue-300 text-xs font-bold uppercase tracking-widest">Financial Health Card</p>
            <h2 className="text-xl font-extrabold text-white mt-1">{result.business_name}</h2>
            <p className="text-gray-400 text-sm mt-0.5">{result.msme_type} Enterprise</p>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              {pan && pan.length === 10 && (
                <p className="text-gray-500 text-xs font-mono">PAN: {pan}</p>
              )}
              <p className="text-gray-600 text-xs font-mono break-all">{result.gstin}</p>
            </div>
          </div>
          <span className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold ${
            result.risk_level === "LOW"       ? "bg-green-900 text-green-300" :
            result.risk_level === "MEDIUM"    ? "bg-yellow-900 text-yellow-300" :
            result.risk_level === "HIGH"      ? "bg-orange-900 text-orange-300" :
                                               "bg-red-900 text-red-300"
          }`}>
            {result.risk_level} RISK
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative flex flex-col items-center">
            <ScoreGauge score={result.overall_score} label={result.overall_label} riskLevel={result.risk_level} />
            {(() => {
              const ntcCapped = result.dimensions.some(d => d.name === "Credit Readiness" && d.score < 45);
              const dscrCapped = result.dimensions.some(d => d.name === "Cash Flow" && result.overall_score <= 549);
              if (!ntcCapped && !dscrCapped) return null;
              const msg = ntcCapped
                ? "Score capped at 669 — NTC vintage rule (<2 yrs). Strong alternate signals present. Eligible for Prime Band after 12 months clean repayment."
                : "Score capped at 549 — DSCR hard gate triggered. Re-assess after 6 months improved cash flow.";
              return (
                <div className="group relative mt-1">
                  <span className="cursor-help text-amber-400 text-xs border border-amber-700/50 rounded-full px-2 py-0.5 bg-amber-950/40 hover:bg-amber-900/60 transition-colors">
                    {ntcCapped ? "NTC Cap ⓘ" : "DSCR Cap ⓘ"}
                  </span>
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-900 border border-amber-700/50 rounded-lg p-3 text-xs text-amber-200 leading-relaxed shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    {msg}
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="flex-1 w-full bg-slate-900/60 rounded-xl p-4 space-y-2">
            <p className="text-xs text-gray-400 font-semibold uppercase tracking-widest">IDBI ILSS Eligibility</p>

            {/* Verdict stamp */}
            <div className={`flex items-center gap-2 rounded-lg px-3 py-2 ${
              result.overall_label === "Very High Risk"
                ? "bg-red-950/60 border border-red-700/50"
                : result.overall_label === "High Risk"
                ? "bg-orange-950/60 border border-orange-700/50"
                : el.eligible
                ? result.risk_level === "LOW"
                  ? "bg-green-950/60 border border-green-700/50"
                  : "bg-yellow-950/60 border border-yellow-700/50"
                : "bg-red-950/60 border border-red-700/50"
            }`}>
              <span className={`text-lg font-black ${
                result.overall_label === "Very High Risk" ? "text-red-400" :
                result.overall_label === "High Risk" ? "text-orange-400" :
                el.eligible
                  ? result.risk_level === "LOW" ? "text-green-400" : "text-yellow-400"
                  : "text-red-400"
              }`}>
                {result.overall_label === "Very High Risk" ? "✗" :
                 result.overall_label === "High Risk" ? "~" :
                 el.eligible ? (result.risk_level === "LOW" ? "✓" : "~") : "✗"}
              </span>
              <div>
                <p className={`text-sm font-extrabold leading-none ${
                  result.overall_label === "Very High Risk" ? "text-red-300" :
                  result.overall_label === "High Risk" ? "text-orange-300" :
                  el.eligible
                    ? result.risk_level === "LOW" ? "text-green-300" : "text-yellow-300"
                    : "text-red-300"
                }`}>
                  {result.overall_label === "Very High Risk" ? "NOT ELIGIBLE" :
                   result.overall_label === "High Risk" ? "INCLUSION BAND" :
                   el.eligible ? (result.risk_level === "LOW" ? "APPROVED" : "CONDITIONAL") : "NOT ELIGIBLE"}
                </p>
                <p className="text-gray-500 text-xs mt-0.5">
                  {result.overall_label === "Very High Risk" ? "DSCR hard gate — re-assess in 6 months" :
                   result.overall_label === "High Risk" ? "₹10L Micro OD — graduate on clean repayment" :
                   el.eligible ? (result.risk_level === "LOW" ? "Recommended for sanction" : "Subject to conditions") : "Not eligible at this time"}
                </p>
              </div>
            </div>

            {result.overall_label === "High Risk" ? (
              <>
                <p className="text-orange-400 font-extrabold text-2xl leading-tight">
                  ₹10.0L
                </p>
                <p className="text-orange-300 text-xs font-semibold">Inclusion Band — ₹10L Micro OD</p>
                <div className="space-y-1 pt-1 border-t border-slate-700">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Facility</span>
                    <span className="text-orange-300 font-medium">Micro Overdraft</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Tenor</span>
                    <span className="text-gray-300">12 months monitored OD</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Pricing</span>
                    <span className="text-yellow-400 font-medium">RLLR+3.00%</span>
                  </div>
                </div>
                <p className="text-gray-500 text-xs pt-1 border-t border-slate-700/50">
                  Graduation to Standard band on clean repayment.
                </p>
              </>
            ) : el.eligible ? (
              <>
                <p className="text-green-400 font-extrabold text-2xl leading-tight">
                  {fmtAmount(el.max_amount)}
                </p>
                <div className="space-y-1 pt-1 border-t border-slate-700">
                  {el.facility_type && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Facility</span>
                      <span className="text-blue-300 font-medium">{el.facility_type}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Tenor</span>
                    <span className="text-gray-300">{el.suggested_tenure_months} months</span>
                  </div>
                  {el.rllr_band && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Pricing</span>
                      <span className="text-yellow-400 font-medium">{el.rllr_band}</span>
                    </div>
                  )}
                  {el.margin_requirement && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Margin</span>
                      <span className="text-gray-300">{el.margin_requirement}</span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="text-red-400 font-bold text-lg">Not Eligible</p>
                <p className="text-gray-400 text-xs">{el.reason}</p>
              </>
            )}
          </div>
        </div>

        <p className="mt-4 text-gray-300 text-sm leading-relaxed border-t border-slate-700 pt-3">
          {result.recommendation}
        </p>
        <p className="mt-3 text-gray-600 text-xs border-t border-slate-700/50 pt-2">
          AI-generated assessment · Final credit decision rests with the Loan Officer · Human-in-the-loop model
        </p>
      </div>

      {/* Radar chart */}
      <div className="bg-slate-800/60 rounded-2xl border border-slate-700 p-4">
        <p className="text-xs text-gray-400 uppercase tracking-widest mb-3">Dimension Radar</p>
        <ResponsiveContainer width="100%" height={240}>
          <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
            <PolarGrid stroke="#334155" />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fill: "#94a3b8", fontSize: 11 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, 100]}
              tick={{ fill: "#475569", fontSize: 9 }}
              tickCount={4}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke="#3b82f6"
              fill="#3b82f6"
              fillOpacity={0.25}
              dot={{ fill: "#60a5fa", r: 3 }}
            />
            <Tooltip
              contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
              labelStyle={{ color: "#e2e8f0", fontSize: 12 }}
              itemStyle={{ color: "#94a3b8", fontSize: 11 }}
              formatter={(v) => [`${v}/100`, "Score"]}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Score Dimensions */}
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Score Breakdown</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {result.dimensions.map((dim) => (
            <ScoreDimension key={dim.name} dimension={dim} />
          ))}
        </div>
      </div>


      {/* OCEN Offer Dispatch — shown only on approved/conditional */}
      {result.overall_label !== "Very High Risk" && (
        <div className="bg-gradient-to-br from-indigo-950/60 to-slate-900/60 rounded-2xl border border-indigo-800/50 p-5">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-indigo-300 font-bold uppercase tracking-widest">OCEN 4.0 · Loan Offer Dispatch</p>
              <p className="text-white font-extrabold text-lg mt-1">
                {result.overall_label === "High Risk" ? "Inclusion Band Offer Ready" : el.eligible ? "Loan Offer Ready" : "Offer Pending Conditions"}
              </p>
              <p className="text-gray-400 text-xs mt-0.5">
                {result.overall_label === "High Risk" ? "₹10L Micro OD" : `${fmtAmount(el.max_amount ?? 0)} ${el.facility_type ?? ""}`} · {result.overall_label === "High Risk" ? "RLLR+3.00%" : (el.rllr_band ?? "")}
              </p>
            </div>
            <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold border ${
              dispatched ? "bg-green-900/50 text-green-300 border-green-700/50" :
              result.overall_label === "High Risk" ? "bg-orange-900/50 text-orange-300 border-orange-700/50" :
              result.risk_level === "LOW" ? "bg-green-900/50 text-green-300 border-green-700/50" :
              "bg-yellow-900/50 text-yellow-300 border-yellow-700/50"
            }`}>
              {dispatched ? "Dispatched ✓" : result.overall_label === "High Risk" ? "Inclusion Band" : result.risk_level === "LOW" ? "Approved" : "Conditional"}
            </span>
          </div>

          {!dispatched ? (
            <div className="space-y-3">
              <p className="text-gray-400 text-xs leading-relaxed">
                Loan offer is structured and ready. Click below to dispatch to the borrower's registered mobile via the OCEN network — borrower reviews terms and accepts digitally. No branch visit or physical documentation required.
              </p>
              <button
                onClick={handleDispatch}
                disabled={dispatching}
                className="w-full py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 disabled:bg-indigo-900 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
              >
                {dispatching ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Dispatching via OCEN...
                  </>
                ) : (
                  "Send Offer to Borrower via OCEN →"
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-green-950/40 border border-green-700/40 rounded-xl p-3 space-y-1.5">
                <p className="text-green-300 text-xs font-semibold">Offer successfully dispatched via OCEN network</p>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Sent to</span>
                  <span className="text-gray-300 font-mono">+91 ••••••7842</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Offer ref</span>
                  <span className="text-gray-300 font-mono">OCEN-{result.gstin.slice(-6).toUpperCase()}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Valid until</span>
                  <span className="text-gray-300">30 days from today</span>
                </div>
              </div>
              <p className="text-gray-500 text-xs">Borrower will receive an SMS + app notification. On acceptance, funds are credited to their AA-linked account. No branch visit required.</p>
            </div>
          )}

          <div className="border-t border-indigo-800/40 pt-3 mt-3 flex flex-wrap gap-1.5">
            {["OCEN 4.0", "ULI v1.2", "AA Framework", "No Branch Visit", "No Physical Docs"].map((tag) => (
              <span key={tag} className="px-2 py-0.5 bg-indigo-900/40 text-indigo-400 text-xs rounded-full border border-indigo-800/50">{tag}</span>
            ))}
          </div>
        </div>
      )}

      {/* AI Narrative */}
      {result.ai_narrative && (
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">AI Credit Analyst</p>
          <AIInsight narrative={result.ai_narrative} />
        </div>
      )}
    </div>
  );
}
