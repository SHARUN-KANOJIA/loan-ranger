"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { assessMSME, ScoreResult } from "@/lib/api";
import { getStaticProfile } from "@/lib/profiles";
import { Button } from "@/components/ui/button";
import HealthCard from "@/components/HealthCard";
import ScoreSimulator from "@/components/ScoreSimulator";
import Link from "next/link";

function LoadingState() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 600);
    return () => clearInterval(id);
  }, []);
  const steps = ["Computing Revenue Health...", "Analysing Cash Flow...", "Checking Financial Behaviour...", "Scoring Credit Readiness...", "Computing Risk Flags...", "Finalising score..."];
  return (
    <div className="flex flex-col items-center gap-6 mt-16 max-w-sm w-full">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-blue-800 border-t-blue-400 rounded-full animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-blue-300 rounded-full animate-spin [animation-direction:reverse]" />
        </div>
      </div>
      <div className="text-center">
        <p className="text-white font-semibold text-sm">Running alternate data assessment</p>
        <p className="text-gray-500 text-xs mt-1">{steps[Math.min(tick, steps.length - 1)]}</p>
      </div>
    </div>
  );
}

export default function HealthCardPage() {
  const { pan } = useParams<{ pan: string }>();
  const router = useRouter();
  const identifier = decodeURIComponent(pan);

  const [result, setResult] = useState<ScoreResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Resolve identifier to GSTIN via static profiles if needed
  const resolvedGstin = (() => {
    if (identifier.length === 15) return identifier;
    const profile = getStaticProfile(identifier);
    return profile?.gstin ?? identifier;
  })();

  // DSCR from dimensions insights
  const getDscr = (r: ScoreResult): number | null => {
    const cf = r.dimensions.find(d => d.name === "Cash Flow");
    const m = cf?.insights.find(i => i.includes("DSCR"))?.match(/([\d.]+)x/);
    return m ? parseFloat(m[1]) : null;
  };

  const isNtc = (r: ScoreResult): boolean => {
    const cr = r.dimensions.find(d => d.name === "Credit Readiness");
    return cr?.insights.some(i => i.toLowerCase().includes("new-to-credit") || i.includes("NTC")) ?? false;
  };

  const applyRequestedAmountLogic = (r: ScoreResult): ScoreResult => {
    const raw = typeof window !== "undefined" ? sessionStorage.getItem("requested_loan_amount") : null;
    if (!raw) return r;
    const requested = parseFloat(raw);
    if (!requested || !r.loan_eligibility.eligible) return r;

    const el = r.loan_eligibility;
    const backendMax = el.max_amount ?? 0;

    // Show the lesser of what was requested vs what the profile supports
    const adjustedMax = Math.min(requested, backendMax);

    return { ...r, loan_eligibility: { ...el, max_amount: adjustedMax } };
  };

  useEffect(() => {
    assessMSME(resolvedGstin)
      .then((r) => setTimeout(() => { setResult(applyRequestedAmountLogic(r)); setLoading(false); }, 2000))
      .catch((e: unknown) => { setError(e instanceof Error ? e.message : "Assessment failed"); setLoading(false); });
  }, [resolvedGstin]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4 flex flex-col items-center">
      <div className="w-full max-w-2xl mb-4 flex justify-between items-center gap-2 print-hide">
        <Button
          variant="ghost"
          onClick={() => router.push(`/report/${encodeURIComponent(identifier)}`)}
          className="text-blue-300 hover:text-white text-xs px-0"
        >
          ← Data View
        </Button>
        <Link href="/portfolio" className="text-blue-400 hover:text-white text-xs font-semibold transition-colors">
          📊 Portfolio →
        </Link>
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-700 rounded-xl p-6 text-center w-full max-w-2xl">
          <p className="text-red-300 mb-3">{error}</p>
          <Button onClick={() => router.push("/")}>Go Back</Button>
        </div>
      )}

      {!error && loading && <LoadingState />}

      {!error && !loading && result && (
        <div className="w-full max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-0">

          {/* Step indicator */}
          <div className="bg-blue-900/30 border border-blue-800/40 rounded-xl px-4 py-2.5 mb-4 flex items-center justify-between">
            <p className="text-blue-300 text-xs font-semibold uppercase tracking-widest">Step 3 of 3 — Financial Health Card</p>
            <span className="text-gray-500 text-xs font-mono">{identifier}</span>
          </div>

          {/* DSCR + NTC + NTB + risk-level badges */}
          {(() => {
            const dscr = getDscr(result);
            const ntc = isNtc(result);
            const staticProfile = getStaticProfile(identifier.length === 10 ? identifier : identifier.slice(2, 12));
            const ntb = staticProfile?.ntb_flag ?? false;
            const ntbBank = staticProfile?.ntb_primary_bank ?? "";
            const isVeryHigh = result.risk_level === "VERY HIGH" || result.overall_label === "Very High Risk";
            const isHighInclusion = result.risk_level === "HIGH" || result.overall_label === "High Risk";
            const showBadges = dscr !== null || ntc || ntb || isVeryHigh || isHighInclusion;
            if (!showBadges) return null;
            return (
              <div className="flex flex-wrap gap-2 mb-4">
                {dscr !== null && (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    dscr <= 1.0 ? "bg-red-900/60 text-red-300 border-red-700" :
                    dscr < 1.25 ? "bg-amber-900/60 text-amber-300 border-amber-700" :
                    "bg-green-900/60 text-green-300 border-green-700"
                  }`}>
                    DSCR {dscr}x — {dscr <= 1.0 ? "Hard Gate Triggered" : dscr < 1.25 ? "Below Threshold" : "Adequate"}
                  </span>
                )}
                {ntc && !isVeryHigh && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-900/60 text-amber-300 border border-amber-700">
                    New-to-Credit — Vintage Cap Applied
                  </span>
                )}
                {ntb && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-900/60 text-purple-300 border border-purple-700">
                    NTB — New-to-IDBI · Primary Bank: {ntbBank}
                  </span>
                )}
                {isVeryHigh && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-900/60 text-red-300 border border-red-700">
                    Very High Risk — Inclusion Band
                  </span>
                )}
                {isHighInclusion && !isVeryHigh && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-900/60 text-orange-300 border border-orange-700">
                    High Risk — Inclusion Band
                  </span>
                )}
              </div>
            );
          })()}

          <HealthCard result={result} pan={identifier} />

          <div className="print-hide">
            <ScoreSimulator baseResult={result} mode="loan-officer" />
          </div>

          {/* Submit to Credit Manager */}
          <div className="mt-4 bg-slate-800/60 rounded-2xl border border-blue-800/40 p-5 flex flex-col sm:flex-row items-center gap-4 print-hide">
            <div className="flex-1">
              <p className="text-white font-semibold text-sm">Assessment complete</p>
              <p className="text-gray-400 text-xs mt-0.5">Submit this file to the Credit Manager for final decision.</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                className="text-xs text-gray-400 border border-slate-600"
                onClick={() => window.print()}
              >
                Download PDF
              </Button>
              <Button
                onClick={() => router.push("/portfolio")}
                className="bg-green-700 hover:bg-green-600 text-white font-semibold text-sm"
              >
                Submit to CM →
              </Button>
            </div>
          </div>

          <div className="h-8" />
        </div>
      )}
    </main>
  );
}
