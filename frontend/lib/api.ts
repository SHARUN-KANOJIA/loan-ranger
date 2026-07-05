const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface DimensionScore {
  name: string;
  score: number;
  max_score: number;
  label: string;
  color: string;
  insights: string[];
}

export interface ScoreResult {
  gstin: string;
  business_name: string;
  msme_type: string;
  overall_score: number;
  overall_label: string;
  dimensions: DimensionScore[];
  recommendation: string;
  risk_level: "LOW" | "MEDIUM" | "HIGH" | "VERY HIGH";
  loan_eligibility: {
    eligible: boolean;
    max_amount: number;
    suggested_tenure_months: number;
    facility_type: string | null;
    rllr_band: string | null;
    margin_requirement: string | null;
    reason: string;
  };
  ai_narrative: string | null;
}

export interface Profile {
  pan: string;
  label: string;
}

export interface PortfolioEntry {
  gstin: string;
  business_name: string;
  msme_type: string;
  overall_score: number;
  overall_label: string;
  risk_level: "LOW" | "MEDIUM" | "HIGH" | "VERY HIGH";
  loan_eligibility: {
    eligible: boolean;
    max_amount: number;
    facility_type: string | null;
    rllr_band: string | null;
    reason: string;
  };
  recommendation: string;
  dimensions: { name: string; score: number; label: string; color: string }[];
}

export async function getPortfolioData(): Promise<PortfolioEntry[]> {
  const res = await fetch(`${API_URL}/portfolio-data`);
  return res.json();
}

export async function getProfiles(): Promise<Profile[]> {
  const res = await fetch(`${API_URL}/profiles`);
  return res.json();
}

export async function assessMSME(gstin: string, loanAmount?: number): Promise<ScoreResult> {
  const res = await fetch(`${API_URL}/assess`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gstin, loan_amount: loanAmount }),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Assessment failed");
  return data.data;
}

export interface SimulateParams {
  msme_type: string;
  gst_consistency: number;
  upi_bounce_rate: number;
  avg_monthly_surplus: number;
  avg_monthly_inflow: number;
  employee_count: number;
  years_in_business: number;
  existing_loan_dpd: number;
}

export async function getEnrichedProfile(pan: string) {
  const res = await fetch(`${API_URL}/enriched-profile/${encodeURIComponent(pan)}`);
  if (!res.ok) throw new Error("Profile not found");
  return res.json();
}

export async function simulateScore(params: SimulateParams): Promise<ScoreResult> {
  const res = await fetch(`${API_URL}/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Simulation failed");
  return data.data;
}
