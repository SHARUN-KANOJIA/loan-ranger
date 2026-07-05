"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { assessMSME, ScoreResult } from "@/lib/api";
import { getStaticProfile, LOAN_OFFICER_NOTES } from "@/lib/profiles";
import { Button } from "@/components/ui/button";
import HealthCard from "@/components/HealthCard";
import ScoreSimulator from "@/components/ScoreSimulator";

type Decision = "approve" | "conditional" | "inclusion" | "reject" | null;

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
                <div className="bg-green-950/50 border border-green-700/50 rounded-xl px-5 py-4">
                  <p className="text-green-300 font-semibold text-sm">
                    {decisionConfig[decision!]?.icon} Decision recorded: {decisionConfig[decision!]?.label}
                  </p>
                  {reason && <p className="text-green-200/70 text-xs mt-1">{reason}</p>}
                  <p className="text-gray-500 text-xs mt-2">In production, this would trigger the loan origination system.</p>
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
