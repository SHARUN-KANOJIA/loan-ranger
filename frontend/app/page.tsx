"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getProfiles, getEnrichedProfile, Profile } from "@/lib/api";
import { getStaticProfile, EnrichedProfile } from "@/lib/profiles";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import DataFetchProgress from "@/components/DataFetchProgress";
import AAConsent from "@/components/AAConsent";
import Link from "next/link";

const LOAN_PURPOSES = [
  { value: "term_loan", label: "Term Loan" },
  { value: "working_capital", label: "Working Capital" },
  { value: "od", label: "Overdraft (OD)" },
];

const LOAN_TYPES = [
  { value: "fresh", label: "Fresh Loan" },
  { value: "top_up", label: "Top-Up" },
  { value: "takeover", label: "Balance Transfer / Takeover" },
];

type Step = "form" | "aa-consent" | "fetching";

export default function Home() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Profile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loanAmount, setLoanAmount] = useState("");
  const [loanType, setLoanType] = useState("");
  const [loanPurpose, setLoanPurpose] = useState("");
  const [branchCode, setBranchCode] = useState("");
  const [step, setStep] = useState<Step>("form");
  const [fetchProfile, setFetchProfile] = useState<EnrichedProfile | null>(null);
  const [error, setError] = useState("");
  const [backendWaking, setBackendWaking] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let retries = 0;
    function fetchProfiles() {
      getProfiles()
        .then((p) => { setProfiles(p); setBackendWaking(false); })
        .catch(() => {
          retries += 1;
          if (retries < 24) {
            setBackendWaking(true);
            setTimeout(fetchProfiles, 5000);
          } else {
            setBackendWaking(false);
            setError("Service unavailable — please try refreshing in a minute.");
          }
        });
    }
    fetchProfiles();
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleQueryChange(val: string) {
    setQuery(val);
    setSelectedProfile(null);
    setError("");
    if (val.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const upper = val.trim().toUpperCase();
    const matched = profiles.filter(
      (p) =>
        p.pan.toUpperCase().includes(upper) ||
        p.label.toUpperCase().includes(upper.toLowerCase().toUpperCase())
    );
    setSuggestions(matched);
    setShowSuggestions(matched.length > 0);
  }

  function selectSuggestion(p: Profile) {
    setSelectedProfile(p);
    // Show business name in the field, not PAN — more natural
    setQuery(p.label.split(" (")[0]);
    setSuggestions([]);
    setShowSuggestions(false);
    setFieldErrors((prev) => ({ ...prev, pan: "" }));
  }

  function validate() {
    const errors: Record<string, string> = {};
    const pan = selectedProfile?.pan ?? query.trim().toUpperCase();
    if (!pan || (pan.length !== 10 && pan.length !== 15)) {
      errors.pan = "Enter a valid 10-character Business PAN or select from suggestions";
    }
    if (!loanAmount || parseFloat(loanAmount) < 100000) {
      errors.loanAmount = "Minimum loan amount is ₹10L";
    }
    if (parseFloat(loanAmount) > 50000000) {
      errors.loanAmount = "Maximum loan amount is ₹5Cr (IDBI MSME Finance limit)";
    }
    if (!loanType) errors.loanType = "Select loan type";
    if (!loanPurpose) errors.loanPurpose = "Select loan purpose";
    if (!branchCode.trim()) errors.branchCode = "Branch code is required";
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setError("");

    const pan = selectedProfile?.pan ?? query.trim().toUpperCase();
    let profile: EnrichedProfile | null = null;
    try {
      const apiProfile = await getEnrichedProfile(pan);
      const staticData = getStaticProfile(pan);
      profile = { ...apiProfile, electricity: staticData?.electricity ?? apiProfile.electricity };
    } catch {
      profile = getStaticProfile(pan);
    }
    if (!profile) {
      setError("PAN not found in demo dataset — use a suggestion from the list");
      return;
    }
    sessionStorage.setItem("requested_loan_amount", loanAmount);
    setFetchProfile(profile);
    setStep("aa-consent");
  }

  function handleConsentComplete() {
    setStep("fetching");
  }

  function handleFetchComplete() {
    const pan = selectedProfile?.pan ?? query.trim().toUpperCase();
    router.push(`/report/${encodeURIComponent(pan)}`);
  }

  if (step === "aa-consent") {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-4">
        <div className="mb-4 text-center">
          <p className="text-blue-300 text-xs font-medium tracking-widest uppercase mb-1">IDBI Bank · Loan Officer</p>
          <h1 className="text-2xl font-extrabold text-white">{fetchProfile?.business_name ?? "Awaiting Consent"}</h1>
          <p className="text-gray-400 text-sm mt-0.5 font-mono">
            {selectedProfile?.pan ?? query.trim().toUpperCase()}
          </p>
        </div>
        <AAConsent mobileLast4="7842" onConsented={handleConsentComplete} />
      </main>
    );
  }

  if (step === "fetching") {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-4">
        <div className="mb-8 text-center">
          <p className="text-blue-300 text-xs font-medium tracking-widest uppercase mb-1">IDBI Bank · Loan Officer</p>
          <h1 className="text-2xl font-extrabold text-white">{fetchProfile?.business_name ?? "Fetching Data"}</h1>
          <p className="text-gray-400 text-sm mt-0.5 font-mono">
            {selectedProfile?.pan ?? query.trim().toUpperCase()}
          </p>
        </div>
        <DataFetchProgress profile={fetchProfile} onComplete={handleFetchComplete} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-4">
      <div className="mb-6 text-center">
        <p className="text-blue-300 text-xs font-medium tracking-widest uppercase mb-2">IDBI Innovate · Track 03</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-1">The Loan Ranger</h1>
        <p className="text-blue-200 text-sm">Financial Inclusion through Alternate Data Intelligence</p>
      </div>

      <Card className="w-full max-w-md shadow-xl border-0">
        <CardHeader className="bg-gradient-to-r from-blue-900 to-blue-700 text-white rounded-t-lg p-5">
          <p className="text-blue-300 text-xs font-semibold uppercase tracking-widest mb-1">Loan Officer · Enquiry Initiation</p>
          <CardTitle className="text-xl font-bold">New MSME Assessment</CardTitle>
          <CardDescription className="text-blue-200 text-sm mt-0.5">
            Alternate data credit assessment — no CIBIL score required
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>

            {/* Business Search — PAN or name */}
            <div className="space-y-1" ref={dropdownRef}>
              <Label htmlFor="search" className="text-sm font-semibold text-gray-700">
                Business PAN / Name <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="search"
                  ref={inputRef}
                  type="text"
                  placeholder="Search by PAN (e.g. AABCU9603R) or business name"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                  className={`font-mono tracking-wide ${fieldErrors.pan ? "border-red-400 focus:ring-red-400" : ""}`}
                  autoComplete="off"
                />
                {selectedProfile && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500 text-sm font-bold">✓</span>
                )}
                {showSuggestions && (
                  <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                    {suggestions.map((p) => {
                      const [name, meta] = p.label.split(" (");
                      return (
                        <button
                          key={p.pan}
                          type="button"
                          onClick={() => selectSuggestion(p)}
                          className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b border-gray-100 last:border-0"
                        >
                          <p className="text-sm font-semibold text-gray-800">{name}</p>
                          <p className="text-xs text-gray-400 font-mono mt-0.5">
                            {p.pan} {meta ? `· ${meta.replace(")", "")}` : ""}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              {fieldErrors.pan && <p className="text-red-500 text-xs">{fieldErrors.pan}</p>}
              {!fieldErrors.pan && (
                <p className="text-xs text-gray-400">
                  {selectedProfile
                    ? `PAN: ${selectedProfile.pan} — GST data will be fetched automatically`
                    : backendWaking
                    ? <span className="text-amber-500">Waiting for server to wake up…</span>
                    : <>Demo profiles: <span className="text-blue-500 cursor-pointer hover:underline" onClick={() => handleQueryChange("Riya")}>Riya Digital</span>, <span className="text-blue-500 cursor-pointer hover:underline" onClick={() => handleQueryChange("Sharma")}>Sharma Textiles</span>, or <span className="text-blue-500 cursor-pointer hover:underline" onClick={() => handleQueryChange("Gupta")}>Gupta Pharma</span></>}
                </p>
              )}
            </div>

            {/* Loan Amount */}
            <div className="space-y-1">
              <Label htmlFor="loan-amount" className="text-sm font-semibold text-gray-700">
                Loan Amount Required (₹) <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">₹</span>
                <Input
                  id="loan-amount"
                  type="number"
                  placeholder="e.g. 5000000"
                  value={loanAmount}
                  onChange={(e) => { setLoanAmount(e.target.value); setFieldErrors((p) => ({ ...p, loanAmount: "" })); }}
                  className={`pl-7 ${fieldErrors.loanAmount ? "border-red-400" : ""}`}
                  min={100000}
                  max={50000000}
                />
              </div>
              {fieldErrors.loanAmount
                ? <p className="text-red-500 text-xs">{fieldErrors.loanAmount}</p>
                : <p className="text-xs text-gray-400">Min ₹10L · Max ₹5Cr (IDBI MSME Finance limits)</p>
              }
            </div>

            {/* Loan Type */}
            <div className="space-y-1">
              <Label className="text-sm font-semibold text-gray-700">
                Loan Type <span className="text-red-500">*</span>
              </Label>
              <Select
                onValueChange={(v) => { if (v) { setLoanType(v); setFieldErrors((p) => ({ ...p, loanType: "" })); } }}
                value={loanType}
              >
                <SelectTrigger className={`w-full text-sm ${fieldErrors.loanType ? "border-red-400" : ""}`}>
                  <SelectValue placeholder="Select loan type...">
                    {loanType ? LOAN_TYPES.find(t => t.value === loanType)?.label : "Select loan type..."}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {LOAN_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.loanType && <p className="text-red-500 text-xs">{fieldErrors.loanType}</p>}
            </div>

            {/* Loan Purpose */}
            <div className="space-y-1">
              <Label className="text-sm font-semibold text-gray-700">
                Loan Purpose <span className="text-red-500">*</span>
              </Label>
              <Select
                onValueChange={(v) => { if (v) { setLoanPurpose(v); setFieldErrors((p) => ({ ...p, loanPurpose: "" })); } }}
                value={loanPurpose}
              >
                <SelectTrigger className={`w-full text-sm ${fieldErrors.loanPurpose ? "border-red-400" : ""}`}>
                  <SelectValue placeholder="Select purpose...">
                    {loanPurpose ? LOAN_PURPOSES.find(p => p.value === loanPurpose)?.label : "Select purpose..."}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {LOAN_PURPOSES.map((p) => (
                    <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.loanPurpose && <p className="text-red-500 text-xs">{fieldErrors.loanPurpose}</p>}
            </div>

            {/* Branch Code */}
            <div className="space-y-1">
              <Label htmlFor="branch" className="text-sm font-semibold text-gray-700">
                Branch Code <span className="text-red-500">*</span>
              </Label>
              <Input
                id="branch"
                type="text"
                placeholder="e.g. IDBI0001234"
                value={branchCode}
                onChange={(e) => { setBranchCode(e.target.value.toUpperCase()); setFieldErrors((p) => ({ ...p, branchCode: "" })); }}
                className={`font-mono uppercase ${fieldErrors.branchCode ? "border-red-400" : ""}`}
              />
              {fieldErrors.branchCode && <p className="text-red-500 text-xs">{fieldErrors.branchCode}</p>}
            </div>

            {backendWaking && (
              <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
                <div className="w-4 h-4 border-2 border-amber-400 border-t-amber-700 rounded-full animate-spin shrink-0" />
                <p className="text-amber-700 text-sm">Server is waking up — may take up to a minute on free hosting. Please wait…</p>
              </div>
            )}
            {error && <p className="text-red-500 text-sm bg-red-50 p-3 rounded-lg border border-red-200">{error}</p>}

            <Button
              type="submit"
              className="w-full bg-blue-800 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg"
            >
              Fetch Alternate Data →
            </Button>

            <p className="text-center text-xs text-gray-400">
              <span className="text-red-400">*</span> All fields required
            </p>
          </form>
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="mt-4 w-full max-w-md flex flex-col items-center gap-3">
        <Link
          href="/portfolio"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-blue-300 hover:text-white text-xs font-semibold rounded-full border border-slate-600 transition-colors"
        >
          Credit Manager Dashboard →
        </Link>
        <div className="flex flex-wrap justify-center gap-1.5">
          {["GST Network", "UPI / NPCI", "AA Framework", "EPFO", "DISCOM", "ULI v1.2", "OCEN 4.0"].map((s) => (
            <span key={s} className="px-2.5 py-1 bg-slate-800/80 text-gray-500 text-xs rounded-full border border-slate-700/60">{s}</span>
          ))}
        </div>
      </div>
    </main>
  );
}
