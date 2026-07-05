export interface EnrichedProfile {
  pan: string;
  gstin: string;
  business_name: string;
  msme_type: string;
  ntb_flag?: boolean;
  ntb_primary_bank?: string;
  gst: {
    status: "present" | "absent";
    filing_consistency_pct: number;
    total_annual_turnover: number;
    registration_date: string;
    years_registered: number;
    filings_count: number;
    missed_filings: number;
    late_filings: number;
    ntc_flag: boolean;
  };
  upi: {
    status: "present" | "absent";
    avg_monthly_inflow: number;
    avg_monthly_surplus: number;
    bounce_rate_pct: number;
    months_of_data: number;
  };
  aa: {
    status: "present" | "absent";
    dscr: number;
    dscr_flag: boolean;
    accounts_count: number;
    total_avg_balance: number;
    min_balance_breaches: number;
    overdraft_instances: number;
    existing_loans_count: number;
    debt_service_ratio: number;
    banks: string[];
  };
  epfo: {
    status: "present" | "not_applicable";
    applicable: boolean;
    employee_count: number;
    contribution_consistency_pct: number;
    employee_growth_pct: number;
    establishment_id: string | null;
  };
  electricity: {
    status: "present" | "not_applicable";
    discom: string;
    monthly_avg_units: number;
    payment_consistency_pct: number;
    last_bill_date: string;
    connection_type: "Commercial" | "Industrial" | "Domestic" | "N/A";
    consistent_with_turnover: boolean;
  };
}


// Loan officer notes per PAN — shown on the CM file review page
export const LOAN_OFFICER_NOTES: Record<string, string> = {
  AACFG4823P: "Applicant has 9+ years of operations with consistent GST filing history and strong EPFO contributions. No adverse events. DSCR at 1.42 is well above threshold. Recommend for Term Loan + Cash Credit facility under IDBI ILSS.",
  AABCU9603R: "Business has 7 years of operations. One late GST filing in June 2024. Existing working capital loan with clean DPD. DSCR 1.30 is adequate. Recommend conditional approval with collateral — inventory mortgage acceptable.",
  AAKFR8421M: "New business (registered Jan 2024) — CIBIL invisible. No prior credit history. GST filing consistent for 17 months. EPFO not applicable (<20 employees). Strong digital cash flow via UPI. NTC vintage cap applied. Recommend conditional with co-applicant or guarantor.",
  AALCP5784N: "DSCR at 1.07x is below IDBI's 1.25x threshold. Two missed GST filings in 2024. Account shows 5 overdraft instances and 3 min-balance breaches. Inclusion Band ₹10L OD recommended — re-assess for Standard Band after 12 months clean repayment.",
  AABPM3421K: "Seasonal business — Q4 turnover is 4x Q1. GST compliance at 91.7%, one late filing. EPFO not applicable. Existing Mudra loan with clean repayment. DSCR 1.31 passes threshold. Recommend conditional approval with seasonal repayment schedule.",
};

// Static fallback in case the API is unavailable
export const STATIC_PROFILES: Record<string, EnrichedProfile> = {
  AACFG4823P: {
    pan: "AACFG4823P",
    gstin: "06AACFG4823P1ZM",
    business_name: "Gupta Pharma Distributors Pvt Ltd",
    msme_type: "Medium",
    gst: { status: "present", filing_consistency_pct: 100, total_annual_turnover: 252100000, registration_date: "2017-03-12", years_registered: 9, filings_count: 12, missed_filings: 0, late_filings: 0, ntc_flag: false },
    upi: { status: "present", avg_monthly_inflow: 20758333, avg_monthly_surplus: 7925000, bounce_rate_pct: 0.8, months_of_data: 12 },
    aa: { status: "present", dscr: 1.62, dscr_flag: false, accounts_count: 2, total_avg_balance: 11700000, min_balance_breaches: 0, overdraft_instances: 0, existing_loans_count: 2, debt_service_ratio: 0.28, banks: ["HDFC Bank", "IDBI Bank"] },
    epfo: { status: "present", applicable: true, employee_count: 148, contribution_consistency_pct: 100, employee_growth_pct: 10.1, establishment_id: "HR/23456/GPD" },
    electricity: { status: "present", discom: "UHBVN", monthly_avg_units: 18400, payment_consistency_pct: 100, last_bill_date: "2025-05-31", connection_type: "Commercial", consistent_with_turnover: true },
  },
  AABCU9603R: {
    pan: "AABCU9603R",
    gstin: "27AABCU9603R1ZX",
    business_name: "Sharma Textiles Pvt Ltd",
    msme_type: "Small",
    ntb_flag: true,
    ntb_primary_bank: "SBI",
    gst: { status: "present", filing_consistency_pct: 91.7, total_annual_turnover: 54700000, registration_date: "2019-04-01", years_registered: 7, filings_count: 12, missed_filings: 0, late_filings: 1, ntc_flag: false },
    upi: { status: "present", avg_monthly_inflow: 4491667, avg_monthly_surplus: 891667, bounce_rate_pct: 2.1, months_of_data: 12 },
    aa: { status: "present", dscr: 1.30, dscr_flag: false, accounts_count: 2, total_avg_balance: 1700000, min_balance_breaches: 0, overdraft_instances: 1, existing_loans_count: 1, debt_service_ratio: 0.19, banks: ["IDBI Bank", "SBI"] },
    epfo: { status: "present", applicable: true, employee_count: 47, contribution_consistency_pct: 91.7, employee_growth_pct: 10.6, establishment_id: "MH/12345/ABC" },
    electricity: { status: "present", discom: "MSEDCL", monthly_avg_units: 4200, payment_consistency_pct: 91.7, last_bill_date: "2025-05-31", connection_type: "Industrial", consistent_with_turnover: true },
  },
  AAKFR8421M: {
    pan: "AAKFR8421M",
    gstin: "33AAKFR8421M1ZP",
    business_name: "Riya Digital Services",
    msme_type: "Micro",
    gst: { status: "present", filing_consistency_pct: 100, total_annual_turnover: 2798000, registration_date: "2024-01-15", years_registered: 1, filings_count: 12, missed_filings: 0, late_filings: 0, ntc_flag: true },
    upi: { status: "present", avg_monthly_inflow: 217250, avg_monthly_surplus: 96667, bounce_rate_pct: 1.8, months_of_data: 12 },
    aa: { status: "present", dscr: 2.59, dscr_flag: false, accounts_count: 1, total_avg_balance: 185000, min_balance_breaches: 0, overdraft_instances: 0, existing_loans_count: 0, debt_service_ratio: 0, banks: ["IDBI Bank"] },
    epfo: { status: "not_applicable", applicable: false, employee_count: 0, contribution_consistency_pct: 0, employee_growth_pct: 0, establishment_id: null },
    electricity: { status: "present", discom: "TNEB", monthly_avg_units: 320, payment_consistency_pct: 100, last_bill_date: "2025-05-31", connection_type: "Commercial", consistent_with_turnover: true },
  },
  AALCP5784N: {
    pan: "AALCP5784N",
    gstin: "29AALCP5784N1ZK",
    business_name: "Patel Construction Micro",
    msme_type: "Micro",
    gst: { status: "present", filing_consistency_pct: 75, total_annual_turnover: 3150000, registration_date: "2021-07-15", years_registered: 4, filings_count: 12, missed_filings: 2, late_filings: 1, ntc_flag: false },
    upi: { status: "present", avg_monthly_inflow: 273333, avg_monthly_surplus: 18333, bounce_rate_pct: 12.4, months_of_data: 12 },
    aa: { status: "present", dscr: 0.87, dscr_flag: true, accounts_count: 1, total_avg_balance: 38000, min_balance_breaches: 3, overdraft_instances: 5, existing_loans_count: 0, debt_service_ratio: 0, banks: ["Canara Bank"] },
    epfo: { status: "not_applicable", applicable: false, employee_count: 4, contribution_consistency_pct: 0, employee_growth_pct: 0, establishment_id: null },
    electricity: { status: "present", discom: "BESCOM", monthly_avg_units: 890, payment_consistency_pct: 66.7, last_bill_date: "2025-04-30", connection_type: "Commercial", consistent_with_turnover: false },
  },
  AABPM3421K: {
    pan: "AABPM3421K",
    gstin: "24AABPM3421K1ZR",
    business_name: "Meera Handicrafts & Exports",
    msme_type: "Micro",
    gst: { status: "present", filing_consistency_pct: 91.7, total_annual_turnover: 2418000, registration_date: "2022-06-10", years_registered: 3, filings_count: 12, missed_filings: 0, late_filings: 1, ntc_flag: false },
    upi: { status: "present", avg_monthly_inflow: 188167, avg_monthly_surplus: 52333, bounce_rate_pct: 3.8, months_of_data: 12 },
    aa: { status: "present", dscr: 1.31, dscr_flag: false, accounts_count: 1, total_avg_balance: 65000, min_balance_breaches: 1, overdraft_instances: 0, existing_loans_count: 1, debt_service_ratio: 0.18, banks: ["Bank of Baroda"] },
    epfo: { status: "not_applicable", applicable: false, employee_count: 0, contribution_consistency_pct: 0, employee_growth_pct: 0, establishment_id: null },
    electricity: { status: "present", discom: "DGVCL", monthly_avg_units: 410, payment_consistency_pct: 91.7, last_bill_date: "2025-05-31", connection_type: "Commercial", consistent_with_turnover: true },
  },
};

export function getStaticProfile(pan: string): EnrichedProfile | null {
  return STATIC_PROFILES[pan.toUpperCase()] ?? null;
}
