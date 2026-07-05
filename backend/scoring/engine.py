import json
import os
from typing import Optional
from models import ScoreResult, DimensionScore, SimulateRequest
from scoring.dimensions import (
    score_revenue_health, score_cash_flow, score_employment_stability,
    score_financial_behaviour, score_credit_readiness, score_risk_flags
)

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

def _load_json(filename: str) -> dict:
    with open(os.path.join(DATA_DIR, filename)) as f:
        return json.load(f)

def _overall_score(dimensions: list[DimensionScore]) -> int:
    # Weighted average — Cash Flow and Risk Flags carry more weight (industry standard)
    weights = {
        "Revenue Health": 0.20,
        "Cash Flow": 0.25,
        "Employment Stability": 0.15,
        "Financial Behaviour": 0.20,
        "Credit Readiness": 0.10,
        "Risk Flag Index": 0.10,
    }
    weighted = sum(d.score * weights.get(d.name, 1/6) for d in dimensions)
    return int(300 + (weighted / 100) * 600)

def _risk_level(overall: int) -> str:
    if overall >= 700:
        return "LOW"
    elif overall >= 550:
        return "MEDIUM"
    elif overall >= 480:
        return "HIGH"
    return "VERY HIGH"

def _overall_label(overall: int) -> str:
    if overall >= 700:
        return "Creditworthy"
    elif overall >= 550:
        return "Moderate Risk"
    elif overall >= 480:
        return "High Risk"
    return "Very High Risk"

def _loan_eligibility(overall: int, msme_type: str, avg_monthly_surplus: float, dscr: float) -> dict:
    # Aligned to IDBI ILSS product: min ₹10L, max ₹500L, RLLR-linked pricing by rating
    # DSCR must be >= 1.25 for eligibility (RBI prudential norms)
    IDBI_MIN = 1_000_000    # ₹10 lakh minimum
    IDBI_MAX = 50_000_000   # ₹500 lakh maximum

    if dscr <= 1.0:
        return {"eligible": False, "max_amount": 0, "suggested_tenure_months": 0,
                "facility_type": None, "rllr_band": None, "margin_requirement": None,
                "reason": "DSCR at or below 1.0 — insufficient cash flow to service debt"}
    multipliers = {"Micro": 12, "Small": 18, "Medium": 24}
    multiplier = multipliers.get(msme_type, 12)
    if overall >= 700:
        raw = avg_monthly_surplus * multiplier
        max_loan = max(IDBI_MIN, min(IDBI_MAX, round(raw, -4)))
        return {"eligible": True, "max_amount": max_loan,
                "suggested_tenure_months": 84,
                "facility_type": "Term Loan / Cash Credit",
                "rllr_band": "RLLR + 0.50% (Prime Band)",
                "margin_requirement": "25% on stock and book debts",
                "reason": "Strong alternate data profile — recommended for IDBI ILSS"}
    elif overall >= 550:
        raw = avg_monthly_surplus * multiplier * 0.6
        max_loan = max(IDBI_MIN, min(IDBI_MAX, round(raw, -4)))
        return {"eligible": True, "max_amount": max_loan,
                "suggested_tenure_months": 36,
                "facility_type": "Cash Credit / Overdraft",
                "rllr_band": "RLLR + 1.50% (Standard Band)",
                "margin_requirement": "25% margin + collateral mortgage required",
                "reason": "Eligible with conditions — collateral/guarantor recommended per IDBI ILSS norms"}
    elif overall >= 480:
        # Inclusion band: credit-invisible / high-risk MSMEs get a small monitored credit line.
        # 12-month OD at higher rate; graduation to Standard band on clean repayment.
        # This is the core financial-inclusion thesis — CIBIL rejects, we don't.
        return {"eligible": True, "max_amount": IDBI_MIN,  # ₹10L fixed cap
                "suggested_tenure_months": 12,
                "facility_type": "Micro Overdraft (Monitored)",
                "rllr_band": "RLLR + 3.00% (Inclusion Band)",
                "margin_requirement": "100% cash collateral or government guarantee required",
                "reason": "Restricted credit — inclusion band for alternate-data-only borrowers. "
                           "Clean 12-month repayment qualifies for Standard band upgrade."}
    return {"eligible": False, "max_amount": 0, "suggested_tenure_months": 0,
            "facility_type": None, "rllr_band": None, "margin_requirement": None,
            "reason": "Insufficient creditworthiness — re-assess in 6 months"}

def _recommendation(overall: int) -> str:
    if overall >= 700:
        return "Recommended for credit approval. Strong alternate data signals across all dimensions."
    elif overall >= 550:
        return "Eligible with conditions. Consider collateral or guarantor for risk mitigation."
    elif overall >= 480:
        return "Restricted credit sanctioned — Inclusion Band. ₹10L Micro OD at RLLR+3.00%. Mandatory 12-month review for band upgrade."
    return "Not recommended at this stage. Suggest financial counselling and re-assessment in 6 months."

def score_msme(gstin: str) -> ScoreResult:
    gst = _load_json("synthetic_gst.json")
    upi = _load_json("synthetic_upi.json")
    aa = _load_json("synthetic_aa.json")
    epfo = _load_json("synthetic_epfo.json")

    gst_data = gst.get(gstin)
    if not gst_data:
        raise ValueError(f"GSTIN {gstin} not found in synthetic dataset")

    upi_data = upi.get(gstin, {"months": [], "avg_monthly_inflow": 0, "avg_monthly_surplus": 0, "bounce_rate_pct": 0})
    aa_data = aa.get(gstin, {"accounts": [], "existing_loans": [], "debt_service_ratio": 0, "credit_utilization_pct": 0})
    epfo_data = epfo.get(gstin, {"contributions": [], "contribution_consistency_pct": 0, "employee_growth_pct": 0, "employee_count": 0})

    dimensions = [
        score_revenue_health(gst_data),
        score_cash_flow(upi_data, aa_data),
        score_employment_stability(epfo_data),
        score_financial_behaviour(aa_data),
        score_credit_readiness(gst_data, upi_data, aa_data),
        score_risk_flags(gst_data, upi_data, epfo_data),
    ]

    avg_inflow = upi_data.get("avg_monthly_inflow", 0)
    avg_surplus = upi_data.get("avg_monthly_surplus", 0)
    avg_outflow = avg_inflow - avg_surplus
    # 7.4: Guard division by zero and negative outflow
    if avg_outflow <= 0:
        dscr = 1.5
    else:
        dscr = max(0.0, avg_inflow) / avg_outflow

    overall = _overall_score(dimensions)

    # DSCR hard gate — 7.4: exactly 1.0 triggers the cap (≤ not <)
    if dscr <= 1.0:
        overall = min(overall, 549)
    elif dscr < 1.25:
        overall = min(overall, 649)

    # Vintage cap: IDBI ILSS requires minimum 2 years operations for prime-band
    # NTC/early-stage businesses (< 2 years) capped at 669 — eligible with conditions
    # This prevents a perfect-signal NTC business from landing in Creditworthy tier
    reg_year = int(gst_data.get("registration_date", "2022-01-01")[:4])
    years_in_business = max(0, 2025 - reg_year)
    if years_in_business < 2:
        overall = min(overall, 669)

    return ScoreResult(
        gstin=gstin,
        business_name=gst_data["business_name"],
        msme_type=gst_data["msme_type"],
        overall_score=overall,
        overall_label=_overall_label(overall),
        dimensions=dimensions,
        recommendation=_recommendation(overall),
        risk_level=_risk_level(overall),
        loan_eligibility=_loan_eligibility(overall, gst_data["msme_type"],
                                           upi_data.get("avg_monthly_surplus", 0), dscr),
    )


def simulate_score(req: SimulateRequest) -> ScoreResult:
    """Pure computation — no synthetic data. Takes slider inputs and returns a ScoreResult."""

    # Build synthetic data structures from slider inputs
    surplus = req.avg_monthly_surplus
    inflow = req.avg_monthly_inflow if req.avg_monthly_inflow > 0 else max(surplus * 2, 1)
    outflow = max(1.0, inflow - surplus)
    dscr = inflow / outflow

    # Synthetic GST data from sliders
    gst_data = {
        "filing_consistency_pct": req.gst_consistency,
        "registration_date": f"{2025 - req.years_in_business}-01-01",
        "total_annual_turnover": inflow * 12,
        "msme_type": req.msme_type,
        "filings": [
            {
                "period": f"2024-{i+1:02d}",
                "status": "filed" if (i / 11) * 100 < req.gst_consistency else "missed",
                "turnover": int(inflow * 0.95),
                "tax_paid": int(inflow * 0.95 * 0.18),
            }
            for i in range(12)
        ],
    }

    # Synthetic UPI data from sliders
    upi_data = {
        "avg_monthly_inflow": inflow,
        "avg_monthly_surplus": surplus,
        "bounce_rate_pct": req.upi_bounce_rate,
        "months": [
            {"month": f"2024-{i+1:02d}", "inflow": int(inflow), "outflow": int(outflow), "txn_count": 60}
            for i in range(12)
        ],
    }

    # Synthetic AA data from sliders
    loan_list = []
    if req.existing_loan_dpd >= 0:
        loan_list = [{"type": "Working Capital", "outstanding": int(inflow * 6), "emi": int(inflow * 0.15), "dpd": req.existing_loan_dpd}]
    aa_data = {
        "accounts": [{"account_type": "Current", "bank": "IDBI Bank", "avg_balance": int(inflow * 2), "min_balance_breaches": 0, "overdraft_instances": 0}],
        "existing_loans": loan_list,
        "debt_service_ratio": 0.15 if loan_list else 0.0,
        "credit_utilization_pct": 40.0 if loan_list else 0.0,
    }

    # Synthetic EPFO data from sliders
    epfo_data = {
        "employee_count": req.employee_count,
        "contribution_consistency_pct": 100.0 if req.employee_count > 0 else 0.0,
        "employee_growth_pct": 5.0 if req.employee_count > 20 else 0.0,
        "contributions": [
            {"month": f"2024-{i+1:02d}", "status": "paid", "amount": req.employee_count * 2000, "employees_covered": req.employee_count}
            for i in range(12)
        ] if req.employee_count > 0 else [],
    }

    dimensions = [
        score_revenue_health(gst_data),
        score_cash_flow(upi_data, aa_data),
        score_employment_stability(epfo_data),
        score_financial_behaviour(aa_data),
        score_credit_readiness(gst_data, upi_data, aa_data),
        score_risk_flags(gst_data, upi_data, epfo_data),
    ]

    overall = _overall_score(dimensions)

    if dscr <= 1.0:
        overall = min(overall, 549)
    elif dscr < 1.25:
        overall = min(overall, 649)

    if req.years_in_business < 2:
        overall = min(overall, 669)

    return ScoreResult(
        gstin="SIMULATE",
        business_name="Simulated Business",
        msme_type=req.msme_type,
        overall_score=overall,
        overall_label=_overall_label(overall),
        dimensions=dimensions,
        recommendation=_recommendation(overall),
        risk_level=_risk_level(overall),
        loan_eligibility=_loan_eligibility(overall, req.msme_type, surplus, dscr),
    )
