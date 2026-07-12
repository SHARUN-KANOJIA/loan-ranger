"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { assessMSME, ScoreResult } from "@/lib/api";
import { getStaticProfile, LOAN_OFFICER_NOTES } from "@/lib/profiles";
import { Button } from "@/components/ui/button";
import HealthCard from "@/components/HealthCard";
import ScoreSimulator from "@/components/ScoreSimulator";

type Decision = "approve" | "conditional" | "inclusion" | "reject" | null;

function fmtAmount(rupees: number): string {
  if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(1)}Cr`;
  if (rupees >= 100000) return `₹${Math.round(rupees / 100000)}L`;
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export default function CmFilePage() {
  const { pan } = useParams<{ pan: string }>();
  const router = useRouter();
  const identifier = decodeURIComponent(pan);

  const [result, setResult] = useState<ScoreResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [decision, setDecision] = useState<Decision>(null);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [dispatched, setDispatched] = useState(false);
  const [dispatching, setDispatching] = useState(false);

  function handleDispatch() {
    setDispatching(true);
    setTimeout(() => { setDispatching(false); setDispatched(true); }, 1800);
  }

  const profile = getStaticProfile(identifier);
  const resolvedGstin = identifier.length === 15 ? identifier : (profile?.gstin ?? identifier);
  const loNotes = LOAN_OFFICER_NOTES[identifier.toUpperCase()] ?? LOAN_OFFICER_NOTES[identifier] ?? null;

  useEffect(() => {
    assessMSME(resolvedGstin)
      .then((r) => setTimeout(() => {
        setResult(r);
        setLoading(false);
        // Pre-select inclusion band decision when engine recommends it
        if (r.overall_label === "High Risk") {
          setDecision("inclusion");
        }
      }, 800))
      .catch((e: unknown) => { setError(e instanceof Error ? e.message : "Failed"); setLoading(false); });
  }, [resolvedGstin]);

  function handleDecision() {
    setSubmitted(true);
  }

  const decisionConfig: Record<NonNullable<Decision>, { label: string; color: string; icon: string }> = {
    approve: { label: "Approved", color: "bg-green-700 hover:bg-green-600 text-white", icon: "✓" },
    conditional: { label: "Override — Conditional", color: "bg-yellow-700 hover:bg-yellow-600 text-white", icon: "⚠" },
    inclusion: { label: "Inclusion Band — ₹10L OD", color: "bg-orange-700 hover:bg-orange-600 text-white", icon: "◈" },
    reject: { label: "Override — Reject", color: "bg-red-700 hover:bg-red-600 text-white", icon: "✕" },
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4">
      <div className="max-w-2xl mx-auto space-y-4">

        {/* Top bar */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.push("/portfolio")} className="text-blue-300 hover:text-white text-xs px-0">
            ← Portfolio
          </Button>
          <span className="text-gray-500 text-xs font-mono">{identifier}</span>
        </div>

        {/* CM header — gradient shifts by risk level */}
        {(() => {
          const riskLevel = result?.risk_level;
          const fromGradient =
            riskLevel === "VERY HIGH" ? "from-red-900" :
            riskLevel === "HIGH" ? "from-orange-900" :
            "from-indigo-900";
          const borderColor =
            riskLevel === "VERY HIGH" ? "border-red-800" :
            riskLevel === "HIGH" ? "border-orange-800" :
            "border-indigo-800";
          const labelColor =
            riskLevel === "VERY HIGH" ? "text-red-300" :
            riskLevel === "HIGH" ? "text-orange-300" :
            "text-indigo-300";
          return (
            <div className={`bg-gradient-to-r ${fromGradient} to-slate-800 rounded-2xl px-5 py-4 border ${borderColor}`}>
              <p className={`${labelColor} text-xs font-bold uppercase tracking-widest mb-1`}>Credit Manager · File Review</p>
              <h2 className="text-xl font-extrabold text-white">{profile?.business_name ?? identifier}</h2>
              <p className="text-gray-400 text-sm mt-0.5">Review loan officer assessment and issue final decision</p>
            </div>
          );
        })()}

        {/* Loan Officer Notes */}
        {loNotes && (
          <div className="bg-slate-800/60 rounded-2xl border border-slate-700 p-4">
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-2">Loan Officer Notes</p>
            <p className="text-gray-300 text-sm leading-relaxed">{loNotes}</p>
          </div>
        )}

        {error && (
          <div className="bg-red-900/50 border border-red-700 rounded-xl p-5 text-center">
            <p className="text-red-300 mb-3">{error}</p>
            <Button onClick={() => router.push("/portfolio")}>← Back to Portfolio</Button>
          </div>
        )}

        {loading && !error && (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-blue-800 border-t-blue-400 rounded-full animate-spin" />
          </div>
        )}

        {!loading && !error && result && (
          <>
            <HealthCard result={result} pan={identifier} />

            <ScoreSimulator baseResult={result} mode="credit-manager" />

            {/* Override Panel */}
            <div className="bg-slate-800/60 rounded-2xl border border-indigo-800/50 p-5 space-y-4">
              <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold">Final Decision</p>

              {submitted ? (
                <div className="space-y-4">
                  <div className="bg-green-950/50 border border-green-700/50 rounded-xl px-5 py-4">
                    <p className="text-green-300 font-semibold text-sm">
                      {decisionConfig[decision!]?.icon} Decision recorded: {decisionConfig[decision!]?.label}
                    </p>
                    {reason && <p className="text-green-200/70 text-xs mt-1">{reason}</p>}
                  </div>

                  {/* OCEN Dispatch — only for approve/conditional/inclusion */}
                  {decision !== "reject" && result && (
                    <div className="bg-gradient-to-br from-indigo-950/60 to-slate-900/60 rounded-2xl border border-indigo-800/50 p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="text-xs text-indigo-300 font-bold uppercase tracking-widest">OCEN 4.0 · Loan Offer Dispatch</p>
                          <p className="text-white font-extrabold text-lg mt-1">
                            {decision === "inclusion" ? "Inclusion Band Offer Ready" : "Loan Offer Ready"}
                          </p>
                          <p className="text-gray-400 text-xs mt-0.5">
                            {decision === "inclusion"
                              ? "₹10L Micro OD · RLLR+3.00%"
                              : `${fmtAmount(result.loan_eligibility.max_amount ?? 0)} ${result.loan_eligibility.facility_type ?? ""} · ${result.loan_eligibility.rllr_band ?? ""}`}
                          </p>
                        </div>
                        <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold border ${
                          dispatched ? "bg-green-900/50 text-green-300 border-green-700/50" :
                          decision === "inclusion" ? "bg-orange-900/50 text-orange-300 border-orange-700/50" :
                          decision === "approve" ? "bg-green-900/50 text-green-300 border-green-700/50" :
                          "bg-yellow-900/50 text-yellow-300 border-yellow-700/50"
                        }`}>
                          {dispatched ? "Dispatched ✓" : decision === "inclusion" ? "Inclusion Band" : decision === "approve" ? "Approved" : "Conditional"}
                        </span>
                      </div>

                      {!dispatched ? (
                        <div className="space-y-3">
                          <p className="text-gray-400 text-xs leading-relaxed">
                            CM decision recorded. Click below to dispatch the loan offer to the borrower via OCEN network — borrower reviews and accepts digitally. No branch visit required.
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
                          <p className="text-gray-500 text-xs">Borrower will receive SMS + app notification. On acceptance, funds credited to AA-linked account.</p>
                        </div>
                      )}

                      <div className="border-t border-indigo-800/40 pt-3 mt-3 flex flex-wrap gap-1.5">
                        {["OCEN 4.0", "ULI v1.2", "AA Framework", "No Branch Visit", "No Physical Docs"].map((tag) => (
                          <span key={tag} className="px-2 py-0.5 bg-indigo-900/40 text-indigo-400 text-xs rounded-full border border-indigo-800/50">{tag}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {(["approve", "conditional", "inclusion", "reject"] as const).map((d) => (
                      <button
                        key={d}
                        onClick={() => setDecision(d)}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
                          decision === d
                            ? d === "approve" ? "bg-green-700 text-white border-green-600" :
                              d === "conditional" ? "bg-yellow-700 text-white border-yellow-600" :
                              d === "inclusion" ? "bg-orange-700 text-white border-orange-600" :
                              "bg-red-700 text-white border-red-600"
                            : "bg-slate-700/50 text-gray-300 border-slate-600 hover:border-slate-500"
                        }`}
                      >
                        {decisionConfig[d].icon} {decisionConfig[d].label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-gray-400 font-semibold">Reason / Notes</label>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Add override rationale or approval conditions..."
                      className="w-full bg-slate-700/50 border border-slate-600 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
                      rows={3}
                    />
                  </div>

                  <Button
                    disabled={!decision}
                    onClick={handleDecision}
                    className="w-full bg-indigo-700 hover:bg-indigo-600 text-white font-semibold"
                  >
                    Record Decision
                  </Button>
                </>
              )}
            </div>

            <div className="h-8" />
          </>
        )}
      </div>
    </main>
  );
}
