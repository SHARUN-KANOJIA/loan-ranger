"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getProfiles, Profile } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

const DATA_SOURCES = [
  {
    key: "gst",
    name: "GST Network",
    sub: "Filing history · Turnover · Compliance",
    regulator: "GSTN · Ministry of Finance",
    color: "border-green-700 bg-green-950/40",
    dot: "bg-green-500",
  },
  {
    key: "upi",
    name: "UPI / NPCI",
    sub: "Cash flow · Inflow/Outflow · Bounce rate",
    regulator: "NPCI · RBI regulated",
    color: "border-blue-700 bg-blue-950/40",
    dot: "bg-blue-400",
  },
  {
    key: "aa",
    name: "Account Aggregator",
    sub: "Bank statements · DPD · DSR",
    regulator: "AA Framework · RBI Master Direction 2016",
    color: "border-indigo-700 bg-indigo-950/40",
    dot: "bg-indigo-400",
  },
  {
    key: "epfo",
    name: "EPFO",
    sub: "Workforce data · Contribution history",
    regulator: "Ministry of Labour · EPFO",
    color: "border-orange-700 bg-orange-950/40",
    dot: "bg-orange-400",
  },
  {
    key: "electricity",
    name: "DISCOM / Utility",
    sub: "Electricity consumption · Payment consistency",
    regulator: "State DISCOM · ULI Framework (RBI 2024)",
    color: "border-teal-700 bg-teal-950/40",
    dot: "bg-teal-400",
  },
];

type Step = "form" | "consent";

// Mock linked businesses per PAN (in real flow, fetched from GSTN)
const PAN_BUSINESSES: Record<string, { gstin: string; name: string }[]> = {
  "AACFG4823P": [
    { gstin: "06AACFG4823P1ZM", name: "Gupta Pharma Distributors Pvt Ltd" },
    { gstin: "07AACFG4823P2ZN", name: "Gupta Medical Wholesale (Delhi)" },
  ],
  "AABCU9603R": [
    { gstin: "27AABCU9603R1ZX", name: "Sharma Textiles Pvt Ltd" },
    { gstin: "27AABCU9603R2ZY", name: "Sharma Exports Unit II" },
  ],
  "AAKFR8421M": [
    { gstin: "33AAKFR8421M1ZP", name: "Riya Digital Services" },
  ],
  "AALCP5784N": [
    { gstin: "29AALCP5784N1ZK", name: "Patel Construction Micro" },
  ],
};

export default function OnboardingForm() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedPan, setSelectedPan] = useState("");
  const [manualPan, setManualPan] = useState("");
  const [activeInput, setActiveInput] = useState<"manual" | "dropdown">("dropdown");
  const [loanAmount, setLoanAmount] = useState("");
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<Step>("form");
  const [consented, setConsented] = useState<Record<string, boolean>>({
    gst: true, upi: true, aa: true, epfo: true, electricity: true,
  });
  const [selectedBusinessIdx, setSelectedBusinessIdx] = useState(0);

  useEffect(() => {
    getProfiles().then((p) => {
      setProfiles(p);
      if (p.length > 0) {
        setSelectedPan(p[0].pan);
        setActiveInput("dropdown");
      }
    }).catch(() => setError("Backend not reachable — is the server running?"));
  }, []);

  const effectiveIdentifier = activeInput === "manual" ? manualPan.trim() : selectedPan;
  const linkedBusinesses = PAN_BUSINESSES[effectiveIdentifier] ?? [];
  const selectedBusiness = linkedBusinesses[selectedBusinessIdx] ?? null;
  // Valid if 10-char PAN or 15-char GSTIN
  const isValid = effectiveIdentifier.length === 10 || effectiveIdentifier.length === 15;
  const allConsented = Object.values(consented).every(Boolean);

  function handleManualChange(val: string) {
    setManualPan(val.toUpperCase());
    setActiveInput("manual");
    setError("");
  }

  function handleDropdownChange(val: string | null) {
    const v = val ?? "";
    setSelectedPan(v);
    setActiveInput("dropdown");
    setManualPan("");
    setError("");
    setSelectedBusinessIdx(0);
  }

  function handleManualPanChange(val: string) {
    handleManualChange(val);
    setSelectedBusinessIdx(0);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setStep("consent");
  }

  async function handleConsentAndAssess() {
    setLoading(true);
    setError("");
    try {
      const target = selectedBusiness?.gstin ?? effectiveIdentifier;
      router.push(`/report/${encodeURIComponent(target)}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Assessment failed");
      setLoading(false);
    }
  }

  if (step === "consent") {
    return (
      <Card className="w-full max-w-md shadow-xl border-0">
        <CardHeader className="bg-gradient-to-r from-indigo-900 to-blue-800 text-white rounded-t-lg p-5">
          <CardTitle className="text-lg font-bold">Data Consent Required</CardTitle>
          <CardDescription className="text-blue-200 text-sm mt-1">
            Under the RBI Account Aggregator Framework, your consent is required before fetching financial data.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 space-y-4">

          {/* PAN / identifier display */}
          <div className="bg-slate-50 rounded-lg px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs text-gray-500 font-medium">
              {effectiveIdentifier.length === 15 ? "GSTIN" : "PAN"}
            </span>
            <span className="font-mono text-sm font-bold text-blue-800 tracking-wider">{effectiveIdentifier}</span>
          </div>

          {/* Multi-business selector */}
          {linkedBusinesses.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 space-y-2">
              <p className="text-blue-800 text-xs font-semibold">
                {linkedBusinesses.length > 1
                  ? `${linkedBusinesses.length} businesses linked to this PAN — select one to assess:`
                  : "Business linked to this PAN:"}
              </p>
              <div className="space-y-1.5">
                {linkedBusinesses.map((biz, idx) => (
                  <label
                    key={biz.gstin}
                    className={`flex items-start gap-2.5 rounded-lg px-3 py-2 cursor-pointer border transition-colors ${
                      selectedBusinessIdx === idx
                        ? "bg-blue-100 border-blue-400"
                        : "bg-white border-blue-200 hover:bg-blue-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="business-select"
                      checked={selectedBusinessIdx === idx}
                      onChange={() => setSelectedBusinessIdx(idx)}
                      className="mt-0.5 accent-blue-600 shrink-0"
                    />
                    <div>
                      <p className="text-blue-900 text-xs font-semibold">{biz.name}</p>
                      <p className="text-blue-500 text-xs font-mono">{biz.gstin}</p>
                    </div>
                  </label>
                ))}
              </div>
              {linkedBusinesses.length > 1 && (
                <p className="text-blue-600 text-xs">
                  Only the selected registration will be assessed. Other linked businesses are not included.
                </p>
              )}
            </div>
          )}

          {/* Consent toggles */}
          <div className="space-y-2">
            <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold">
              Consent to fetch data from:
            </p>
            {DATA_SOURCES.map((src) => (
              <label
                key={src.key}
                className={`flex items-start gap-3 border rounded-xl p-3 cursor-pointer transition-opacity ${src.color} ${!consented[src.key] ? "opacity-50" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={consented[src.key]}
                  onChange={() => setConsented(prev => ({ ...prev, [src.key]: !prev[src.key] }))}
                  className="mt-0.5 w-4 h-4 accent-blue-500 shrink-0 cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${consented[src.key] ? src.dot : "bg-gray-500"}`} />
                    <p className="text-sm font-semibold text-white">{src.name}</p>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{src.sub}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{src.regulator}</p>
                </div>
                {consented[src.key] && (
                  <span className="text-green-400 text-xs font-semibold shrink-0 mt-0.5">✓ Granted</span>
                )}
              </label>
            ))}
          </div>

          {/* Consent legal note */}
          <p className="text-xs text-gray-500 leading-relaxed bg-slate-50 rounded-lg p-3">
            Your consent is valid for this assessment only. Data is fetched in read-only mode via the FIP/FIU
            framework. You may revoke consent at any time per RBI AA guidelines.
          </p>

          {!allConsented && (
            <p className="text-amber-600 text-xs bg-amber-50 rounded-lg p-2 text-center">
              All 4 data sources are required for a complete alternate data assessment.
            </p>
          )}

          {error && <p className="text-red-500 text-sm bg-red-50 p-3 rounded-lg">{error}</p>}

          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => setStep("form")}
              className="flex-1 text-gray-500 hover:text-gray-700 text-sm"
            >
              ← Back
            </Button>
            <Button
              onClick={handleConsentAndAssess}
              disabled={!allConsented || loading}
              className="flex-1 bg-blue-800 hover:bg-blue-700 text-white font-semibold rounded-lg"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Initiating...
                </span>
              ) : "Grant Consent & Assess"}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-xl border-0">
      <CardHeader className="bg-gradient-to-r from-blue-900 to-blue-700 text-white rounded-t-lg p-6">
        <CardTitle className="text-2xl font-bold">MSME Financial Health Card</CardTitle>
        <CardDescription className="text-blue-200 mt-1">
          AI-powered alternate data credit assessment
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-6">
        <form onSubmit={handleFormSubmit} className="space-y-4">

          {/* Demo dropdown — primary path */}
          <Select
            onValueChange={handleDropdownChange}
            value={activeInput === "dropdown" ? selectedPan : ""}
          >
            <SelectTrigger className="w-full text-sm">
              <SelectValue placeholder="Select a demo business..." />
            </SelectTrigger>
            <SelectContent>
              {profiles.map((p) => (
                <SelectItem key={p.pan} value={p.pan}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400 uppercase tracking-widest">or enter manually</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* PAN manual entry */}
          <div className="space-y-1">
            <Label htmlFor="pan-input" className="text-sm font-semibold text-gray-700">
              PAN <span className="text-gray-400 font-normal text-xs">— works even without GST registration</span>
            </Label>
            <Input
              id="pan-input"
              type="text"
              placeholder="e.g. AABCU9603R"
              value={manualPan}
              onChange={(e) => handleManualPanChange(e.target.value)}
              maxLength={15}
              className="font-mono tracking-wider uppercase"
            />
            <p className="text-xs text-gray-400">
              10-char PAN · GST data fetched automatically if registered
            </p>
          </div>

          {/* Mobile number */}
          <div className="space-y-1">
            <Label htmlFor="mobile-input" className="text-sm font-semibold text-gray-700">
              Mobile Number <span className="text-gray-400 font-normal text-xs">— for UPI data fetch</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">+91</span>
              <Input
                id="mobile-input"
                type="tel"
                placeholder="9876543210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="pl-12 font-mono tracking-wider"
                maxLength={10}
              />
            </div>
            <p className="text-xs text-gray-400">Used to fetch UPI transaction history via NPCI · Optional</p>
          </div>

          {/* Loan amount — optional */}
          <div className="space-y-1">
            <Label htmlFor="loan-amount" className="text-sm font-semibold text-gray-700">
              Loan Amount Required (₹) <span className="text-gray-400 font-normal">— Optional</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">₹</span>
              <Input
                id="loan-amount"
                type="number"
                placeholder="e.g. 5000000"
                value={loanAmount}
                onChange={(e) => setLoanAmount(e.target.value)}
                className="pl-7"
                min={100000}
                max={50000000}
              />
            </div>
            <p className="text-xs text-gray-400">Min ₹10L · Max ₹500L (IDBI ILSS limits)</p>
          </div>

          {error && (
            <p className="text-red-500 text-sm bg-red-50 p-3 rounded-lg">{error}</p>
          )}

          <Button
            type="submit"
            disabled={!isValid || loading}
            className="w-full bg-blue-800 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg"
          >
            Continue to Consent →
          </Button>
        </form>

        {/* Data source badges */}
        <div className="mt-6">
          <p className="text-xs text-gray-400 uppercase tracking-widest mb-2 text-center">Alternate Data Sources</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { src: "GST", label: "Network" },
              { src: "UPI", label: "NPCI" },
              { src: "AA", label: "Framework" },
              { src: "EPFO", label: "Labour" },
            ].map(({ src, label }) => (
              <div key={src} className="flex flex-col items-center bg-slate-50 rounded-lg p-2 border border-slate-100">
                <p className="text-xs font-bold text-blue-800">{src}</p>
                <p className="text-xs text-gray-500">{label}</p>
                <div className="flex items-center gap-1 mt-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                  <p className="text-xs text-green-600 font-medium">Connected</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
