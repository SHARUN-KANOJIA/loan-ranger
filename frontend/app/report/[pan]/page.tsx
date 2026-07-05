"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getEnrichedProfile } from "@/lib/api";
import { getStaticProfile, EnrichedProfile } from "@/lib/profiles";
import { Button } from "@/components/ui/button";
import Link from "next/link";

function fmt(n: number): string {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(0)}K`;
  return `₹${n}`;
}

function StatusDot({ ok, warn, na }: { ok?: boolean; warn?: boolean; na?: boolean }) {
  if (na) return <span className="w-2 h-2 rounded-full bg-slate-600 inline-block" />;
  if (warn) return <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />;
  if (ok) return <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />;
  return <span className="w-2 h-2 rounded-full bg-red-400 inline-block" />;
}

function Row({ label, value, flag }: { label: string; value: string; flag?: "warn" | "bad" | "good" | null }) {
  const color = flag === "bad" ? "text-red-400" : flag === "warn" ? "text-amber-400" : flag === "good" ? "text-green-400" : "text-gray-200";
  return (
    <div className="flex justify-between items-center text-xs py-1 border-b border-slate-700/50 last:border-0">
      <span className="text-gray-500">{label}</span>
      <span className={`font-semibold ${color}`}>{value}</span>
    </div>
  );
}

interface SourceCardProps {
  title: string;
  subtitle: string;
  statusLabel: string;
  statusOk?: boolean;
  statusWarn?: boolean;
  statusNa?: boolean;
  children: React.ReactNode;
  borderColor: string;
}

function SourceCard({ title, subtitle, statusLabel, statusOk, statusWarn, statusNa, children, borderColor }: SourceCardProps) {
  return (
    <div className={`rounded-xl border ${borderColor} ${statusNa ? "bg-slate-800/30" : "bg-slate-800/60"} p-4 flex flex-col gap-3`}>
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-sm font-bold ${statusNa ? "text-gray-500" : "text-white"}`}>{title}</p>
          <p className="text-gray-500 text-xs mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <StatusDot ok={statusOk} warn={statusWarn} na={statusNa} />
          <span className={`text-xs font-semibold ${statusNa ? "text-gray-500" : statusWarn ? "text-amber-400" : statusOk ? "text-green-400" : "text-red-400"}`}>
            {statusLabel}
          </span>
        </div>
      </div>
      <div className="space-y-0">{children}</div>
    </div>
  );
}

export default function DataFetchedPage() {
  const { pan } = useParams<{ pan: string }>();
  const router = useRouter();
  const identifier = decodeURIComponent(pan);

  const [profile, setProfile] = useState<EnrichedProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const pan = identifier.length === 10 ? identifier : identifier.slice(2, 12);
    getEnrichedProfile(identifier)
      .then((p) => {
        const staticData = getStaticProfile(pan);
        setProfile({ ...p, electricity: staticData?.electricity ?? p.electricity, ntb_flag: staticData?.ntb_flag, ntb_primary_bank: staticData?.ntb_primary_bank });
        setLoading(false);
      })
      .catch(() => {
        const fallback = getStaticProfile(pan);
        setProfile(fallback);
        setLoading(false);
      });
  }, [identifier]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center">
        <div className="text-blue-300 animate-pulse text-sm">Loading data...</div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-red-300 mb-4">No profile found for {identifier}</p>
          <Button onClick={() => router.push("/")}>← Go Back</Button>
        </div>
      </main>
    );
  }

  const { gst, upi, aa, epfo } = profile;
  const electricity = profile.electricity ?? null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4">
      <div className="max-w-2xl mx-auto space-y-5">

        {/* Top bar */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.push("/")} className="text-blue-300 hover:text-white text-xs px-0">
            ← New Enquiry
          </Button>
          <Link href="/portfolio" className="text-blue-400 hover:text-white text-xs font-semibold transition-colors">
            📊 Portfolio →
          </Link>
        </div>

        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 to-slate-800 rounded-2xl p-5 border border-blue-800">
          <p className="text-blue-300 text-xs font-bold uppercase tracking-widest mb-1">Step 2 of 3 — Data Fetched</p>
          <h2 className="text-xl font-extrabold text-white">{profile.business_name}</h2>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <span className="text-gray-400 text-sm">{profile.msme_type} Enterprise</span>
            <span className="text-gray-500 text-xs font-mono">PAN: {identifier.length === 10 ? identifier : profile.pan}</span>
            <span className="text-gray-600 text-xs font-mono">{profile.gstin}</span>
            {gst.ntc_flag && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-900/60 text-amber-300 border border-amber-700">
                NTC — New-to-Credit
              </span>
            )}
            {profile.ntb_flag && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-900/60 text-purple-300 border border-purple-700">
                NTB — New-to-IDBI
              </span>
            )}
          </div>
          <p className="text-blue-200 text-xs mt-2">
            5 alternate data sources fetched · Consent granted · Ready for assessment
          </p>
        </div>

        {/* Data Summary banner */}
        {(() => {
          const activeSources = [
            !gst.ntc_flag && gst.missed_filings === 0,
            !aa.dscr_flag && aa.overdraft_instances <= 2,
            upi.bounce_rate_pct <= 10,
            epfo.applicable,
            electricity?.consistent_with_turnover ?? true,
          ].filter(Boolean).length;
          const notes: string[] = [];
          if (!epfo.applicable) notes.push("EPFO N/A");
          if (electricity && !electricity.consistent_with_turnover) notes.push("Electricity inconsistent");
          return (
            <div className="bg-blue-950/50 border border-blue-700/40 rounded-xl px-4 py-2.5 flex items-center gap-3">
              <span className="text-blue-400 text-xs font-bold">
                {activeSources} of 5 data sources clean{notes.length > 0 ? ` — ${notes.join(", ")}` : ""}
              </span>
            </div>
          );
        })()}

        {/* Cross-Validation Panel */}
        {(() => {
          const gstMonthly = gst.total_annual_turnover / 12;
          const upiVsGst: "match" | "warn" | "mismatch" =
            upi.avg_monthly_inflow >= gstMonthly * 0.6 && upi.avg_monthly_inflow <= gstMonthly * 1.6 ? "match" :
            upi.avg_monthly_inflow >= gstMonthly * 0.3 ? "warn" : "mismatch";

          const dscrVsUpi: "match" | "warn" | "mismatch" =
            !aa.dscr_flag && upi.bounce_rate_pct <= 10 ? "match" :
            aa.dscr_flag || upi.bounce_rate_pct > 10 ? "mismatch" : "warn";

          const epfoVsGst: "match" | "warn" | "mismatch" | "na" =
            !epfo.applicable ? "na" :
            (profile.msme_type === "Medium" && epfo.employee_count >= 50) ||
            (profile.msme_type === "Small" && epfo.employee_count >= 10) ||
            (profile.msme_type === "Micro" && epfo.employee_count >= 5) ? "match" : "warn";

          const elecVsGst: "match" | "warn" | "mismatch" | "na" =
            !electricity ? "na" : electricity.consistent_with_turnover ? "match" : "mismatch";

          const checks = [
            {
              label: "GST Turnover vs UPI Inflow",
              detail: upiVsGst === "match"
                ? `UPI inflow (${fmt(upi.avg_monthly_inflow)}/mo) aligns with GST-declared turnover`
                : upiVsGst === "warn"
                ? `UPI inflow (${fmt(upi.avg_monthly_inflow)}/mo) is lower than GST turnover — partial digital collections`
                : `UPI inflow significantly diverges from declared GST turnover — flag for review`,
              status: upiVsGst,
            },
            {
              label: "AA Cash Flow vs UPI Surplus",
              detail: dscrVsUpi === "match"
                ? `DSCR ${aa.dscr}x and UPI bounce ${upi.bounce_rate_pct}% — cash flow story is consistent`
                : dscrVsUpi === "mismatch"
                ? `DSCR ${aa.dscr}x or bounce rate ${upi.bounce_rate_pct}% signals stress — sources corroborate risk`
                : `Moderate divergence between bank-level DSCR and UPI patterns`,
              status: dscrVsUpi,
            },
            {
              label: "Workforce vs Business Scale",
              detail: epfoVsGst === "na"
                ? `EPFO not applicable — workforce proxy applied via UPI payroll patterns`
                : epfoVsGst === "match"
                ? `${epfo.employee_count} employees consistent with ${profile.msme_type} enterprise turnover`
                : `Employee count vs turnover ratio warrants review`,
              status: epfoVsGst,
            },
            {
              label: "Electricity vs Declared Activity",
              detail: elecVsGst === "na"
                ? `No DISCOM data available for cross-validation`
                : elecVsGst === "match"
                ? `${electricity!.monthly_avg_units.toLocaleString()} kWh/mo consumption consistent with declared business activity`
                : `Electricity consumption pattern inconsistent with declared turnover — possible underreporting`,
              status: elecVsGst,
            },
          ];

          const allMatch = checks.every(c => c.status === "match" || c.status === "na");
          const anyMismatch = checks.some(c => c.status === "mismatch");

          return (
            <div className="bg-slate-800/60 rounded-2xl border border-slate-700 p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-widest">Cross-Source Validation</p>
                  <p className="text-gray-500 text-xs mt-0.5">Do the 5 data sources tell a consistent story?</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  allMatch ? "bg-green-900/50 text-green-300 border border-green-700/50" :
                  anyMismatch ? "bg-red-900/50 text-red-300 border border-red-700/50" :
                  "bg-amber-900/50 text-amber-300 border border-amber-700/50"
                }`}>
                  {allMatch ? "Consistent" : anyMismatch ? "Discrepancies Found" : "Partial Match"}
                </span>
              </div>
              <div className="space-y-2">
                {checks.map((c) => {
                  const icon = c.status === "match" ? "✓" : c.status === "na" ? "—" : c.status === "warn" ? "⚠" : "✗";
                  const iconColor = c.status === "match" ? "text-green-400" : c.status === "na" ? "text-gray-500" : c.status === "warn" ? "text-amber-400" : "text-red-400";
                  const borderColor = c.status === "match" ? "border-green-800/40" : c.status === "na" ? "border-slate-700/40" : c.status === "warn" ? "border-amber-800/40" : "border-red-800/40";
                  const bg = c.status === "match" ? "bg-green-950/20" : c.status === "na" ? "bg-slate-800/20" : c.status === "warn" ? "bg-amber-950/20" : "bg-red-950/20";
                  return (
                    <div key={c.label} className={`flex gap-3 rounded-lg border ${borderColor} ${bg} px-3 py-2.5`}>
                      <span className={`shrink-0 font-bold text-sm w-4 text-center mt-0.5 ${iconColor}`}>{icon}</span>
                      <div>
                        <p className="text-white text-xs font-semibold">{c.label}</p>
                        <p className="text-gray-400 text-xs mt-0.5 leading-relaxed">{c.detail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Data source cards — 2×2 grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          {/* GST Card */}
          <SourceCard
            title="GST Network"
            subtitle="Filing history · Turnover · Compliance"
            statusLabel={gst.ntc_flag ? "NTC Flag" : gst.missed_filings > 0 ? "Gaps Found" : "Verified"}
            statusOk={!gst.ntc_flag && gst.missed_filings === 0}
            statusWarn={gst.ntc_flag || (gst.missed_filings > 0 && gst.missed_filings < 3)}
            borderColor={gst.ntc_flag ? "border-amber-700/60" : gst.missed_filings > 2 ? "border-red-700/60" : "border-green-700/60"}
          >
            <Row label="Filing Consistency" value={`${gst.filing_consistency_pct}%`} flag={gst.filing_consistency_pct < 80 ? "bad" : gst.filing_consistency_pct < 92 ? "warn" : "good"} />
            <Row label="Annual Turnover" value={fmt(gst.total_annual_turnover)} />
            <Row label="GST Registered" value={gst.registration_date} />
            <Row label="Years Registered" value={`${gst.years_registered} yr${gst.years_registered !== 1 ? "s" : ""}`} />
            <Row label="Missed Filings" value={`${gst.missed_filings} of ${gst.filings_count}`} flag={gst.missed_filings > 1 ? "bad" : gst.missed_filings === 1 ? "warn" : null} />
            {gst.ntc_flag && (
              <div className="mt-2 bg-amber-950/40 border border-amber-700/40 rounded-lg px-3 py-2">
                <p className="text-amber-300 text-xs font-semibold">New-to-Credit — Vintage Cap Applied</p>
                <p className="text-amber-200/70 text-xs mt-0.5">Business registered &lt;2 years ago. Score capped at 669.</p>
              </div>
            )}
          </SourceCard>

          {/* AA Card */}
          <SourceCard
            title="Account Aggregator"
            subtitle="Bank statements · DSCR · Behaviour"
            statusLabel={aa.dscr_flag ? "DSCR Flagged" : aa.overdraft_instances > 2 ? "Caution" : "Verified"}
            statusOk={!aa.dscr_flag && aa.overdraft_instances <= 1}
            statusWarn={!aa.dscr_flag && aa.overdraft_instances > 1}
            borderColor={aa.dscr_flag ? "border-red-700/60" : aa.overdraft_instances > 2 ? "border-amber-700/60" : "border-indigo-700/60"}
          >
            <Row
              label="DSCR"
              value={`${aa.dscr}x`}
              flag={aa.dscr <= 1.0 ? "bad" : aa.dscr < 1.25 ? "warn" : "good"}
            />
            {aa.dscr_flag && (
              <div className="my-1 bg-red-950/40 border border-red-700/40 rounded-lg px-3 py-2">
                <p className="text-red-300 text-xs font-semibold">DSCR {aa.dscr} — Hard Gate Triggered</p>
                <p className="text-red-200/70 text-xs mt-0.5">DSCR ≤ 1.0 triggers automatic rejection per IDBI norms.</p>
              </div>
            )}
            <Row label="Avg Balance" value={fmt(aa.total_avg_balance)} />
            <Row label="Banks" value={aa.banks.join(", ")} />
            <Row label="Overdraft Instances" value={`${aa.overdraft_instances}`} flag={aa.overdraft_instances > 3 ? "bad" : aa.overdraft_instances > 0 ? "warn" : null} />
            <Row label="Min Balance Breaches" value={`${aa.min_balance_breaches}`} flag={aa.min_balance_breaches > 2 ? "bad" : aa.min_balance_breaches > 0 ? "warn" : null} />
            <Row label="Existing Loans" value={`${aa.existing_loans_count}`} />
            {profile.ntb_flag && (
              <div className="mt-2 bg-purple-950/40 border border-purple-700/40 rounded-lg px-3 py-2">
                <p className="text-purple-300 text-xs font-semibold">New-to-IDBI — Primary bank is {profile.ntb_primary_bank}</p>
                <p className="text-purple-200/70 text-xs mt-0.5">Existing credit history with {profile.ntb_primary_bank} confirmed via AA. Clean DPD. IDBI relationship newly established.</p>
              </div>
            )}
          </SourceCard>

          {/* UPI Card */}
          <SourceCard
            title="UPI / NPCI"
            subtitle="Cash flow · Inflow · Bounce rate"
            statusLabel={upi.bounce_rate_pct > 10 ? "Elevated Bounce" : "Verified"}
            statusOk={upi.bounce_rate_pct <= 5}
            statusWarn={upi.bounce_rate_pct > 5 && upi.bounce_rate_pct <= 10}
            borderColor={upi.bounce_rate_pct > 10 ? "border-red-700/60" : upi.bounce_rate_pct > 5 ? "border-amber-700/60" : "border-blue-700/60"}
          >
            <Row label="Avg Monthly Inflow" value={fmt(upi.avg_monthly_inflow)} />
            <Row label="Avg Monthly Surplus" value={fmt(upi.avg_monthly_surplus)} flag={upi.avg_monthly_surplus > 50000 ? "good" : upi.avg_monthly_surplus > 10000 ? "warn" : "bad"} />
            <Row label="Bounce Rate" value={`${upi.bounce_rate_pct}%`} flag={upi.bounce_rate_pct > 10 ? "bad" : upi.bounce_rate_pct > 5 ? "warn" : "good"} />
            <Row label="Months of Data" value={`${upi.months_of_data} months`} />
          </SourceCard>

          {/* EPFO Card */}
          <SourceCard
            title={epfo.applicable ? "EPFO" : "EPFO (N/A)"}
            subtitle="Workforce data · Contributions"
            statusLabel={!epfo.applicable ? "N/A" : epfo.contribution_consistency_pct >= 90 ? "Verified" : "Gaps Found"}
            statusOk={epfo.applicable && epfo.contribution_consistency_pct >= 90}
            statusWarn={epfo.applicable && epfo.contribution_consistency_pct < 90}
            statusNa={!epfo.applicable}
            borderColor={!epfo.applicable ? "border-slate-600/40" : epfo.contribution_consistency_pct < 80 ? "border-amber-700/60" : "border-orange-700/60"}
          >
            {!epfo.applicable ? (
              <div className="bg-slate-700/30 rounded-lg px-3 py-3">
                <p className="text-gray-400 text-xs font-semibold">Not registered — &lt;20 employees</p>
                <p className="text-gray-500 text-xs mt-1">Workforce proxy applied via UPI payroll patterns. Employment Stability scored as neutral (40/100).</p>
              </div>
            ) : (
              <>
                <Row label="Employee Count" value={`${epfo.employee_count}`} />
                <Row label="Contribution Consistency" value={`${epfo.contribution_consistency_pct}%`} flag={epfo.contribution_consistency_pct >= 90 ? "good" : "warn"} />
                <Row label="Employee Growth" value={`+${epfo.employee_growth_pct}%`} flag={epfo.employee_growth_pct > 5 ? "good" : null} />
                <Row label="Establishment ID" value={epfo.establishment_id ?? "—"} />
              </>
            )}
          </SourceCard>
          {/* Electricity Card */}
          {electricity && (
          <SourceCard
            title="DISCOM / Utility"
            subtitle="Electricity consumption · Payment history"
            statusLabel={electricity.status === "not_applicable" ? "N/A" : !electricity.consistent_with_turnover ? "Mismatch" : "Verified"}
            statusOk={electricity.status === "present" && electricity.consistent_with_turnover && electricity.payment_consistency_pct >= 90}
            statusWarn={electricity.status === "present" && (!electricity.consistent_with_turnover || electricity.payment_consistency_pct < 90)}
            statusNa={electricity.status === "not_applicable"}
            borderColor={electricity.status === "not_applicable" ? "border-slate-600/40" : !electricity.consistent_with_turnover ? "border-amber-700/60" : "border-teal-700/60"}
          >
            {electricity.status === "not_applicable" ? (
              <div className="bg-slate-700/30 rounded-lg px-3 py-3">
                <p className="text-gray-400 text-xs font-semibold">No commercial electricity connection on record</p>
                <p className="text-gray-500 text-xs mt-1">Utility data not available. Scored as neutral.</p>
              </div>
            ) : (
              <>
                <Row label="DISCOM" value={electricity.discom} />
                <Row label="Connection Type" value={electricity.connection_type} />
                <Row label="Avg Monthly Units" value={`${electricity.monthly_avg_units.toLocaleString()} kWh`} />
                <Row label="Payment Consistency" value={`${electricity.payment_consistency_pct}%`} flag={electricity.payment_consistency_pct >= 90 ? "good" : electricity.payment_consistency_pct >= 70 ? "warn" : "bad"} />
                <Row label="Last Bill Date" value={electricity.last_bill_date} />
                {!electricity.consistent_with_turnover && (
                  <div className="mt-2 bg-amber-950/40 border border-amber-700/40 rounded-lg px-3 py-2">
                    <p className="text-amber-300 text-xs font-semibold">Consumption vs Turnover Mismatch</p>
                    <p className="text-amber-200/70 text-xs mt-0.5">Electricity usage inconsistent with declared business turnover.</p>
                  </div>
                )}
              </>
            )}
          </SourceCard>
          )}
        </div>

        {/* CTA */}
        <div className="bg-slate-800/60 rounded-2xl border border-blue-800/40 p-5 flex flex-col sm:flex-row items-center gap-4">
          <div className="flex-1">
            <p className="text-white font-semibold text-sm">Ready to compute Financial Health Score</p>
            <p className="text-gray-400 text-xs mt-0.5">
              All data sources fetched. Scoring engine will apply 6-dimension alternate data model.
            </p>
          </div>
          <Button
            onClick={() => router.push(`/report/${encodeURIComponent(identifier)}/health-card`)}
            className="bg-blue-700 hover:bg-blue-600 text-white font-semibold px-6 whitespace-nowrap"
          >
            Run Assessment →
          </Button>
        </div>

      </div>
    </main>
  );
}
