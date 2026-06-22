import json
import os
from typing import Optional
from models import ScoreResult, DimensionScore
from scoring.dimensions import (
    score_revenue_health, score_cash_flow, score_employment_stability,
    score_financial_behaviour, score_credit_readiness, score_risk_flags
)

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

def _load_json(filename: str) -> dict:
    with open(os.path.join(DATA_DIR, filename)) as f:
        return json.load(f)

def _overall_score(dimensions: list[DimensionScore]) -> int:
    avg = sum(d.score for d in dimensions) / len(dimensions)
    return int(300 + (avg / 100) * 600)

def _risk_level(overall: int) -> str:
    if overall >= 700:
        return "LOW"
    elif overall >= 550:
        return "MEDIUM"
    return "HIGH"

def _overall_label(overall: int) -> str:
    if overall >= 700:
        return "Creditworthy"
    elif overall >= 550:
        return "Moderate Risk"
    return "High Risk"

def _loan_eligibility(overall: int, msme_type: str, avg_monthly_inflow: float) -> dict:
    multipliers = {"Micro": 6, "Small": 12, "Medium": 18}
    multiplier = multipliers.get(msme_type, 6)
    if overall >= 700:
        max_loan = avg_monthly_inflow * multiplier
        return {"eligible": True, "max_amount": round(max_loan, -4), "suggested_tenure_months": 36}
    elif overall >= 550:
        max_loan = avg_monthly_inflow * multiplier * 0.6
        return {"eligible": True, "max_amount": round(max_loan, -4), "suggested_tenure_months": 24}
    return {"eligible": False, "max_amount": 0, "suggested_tenure_months": 0}

def _recommendation(overall: int) -> str:
    if overall >= 700:
        return "Recommended for credit approval. Strong alternate data signals across all dimensions."
    elif overall >= 550:
        return "Eligible with conditions. Consider collateral or guarantor for risk mitigation."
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
        score_cash_flow(upi_data),
        score_employment_stability(epfo_data),
        score_financial_behaviour(aa_data),
        score_credit_readiness(gst_data, upi_data, aa_data),
        score_risk_flags(gst_data, upi_data, epfo_data),
    ]

    overall = _overall_score(dimensions)
    return ScoreResult(
        gstin=gstin,
        business_name=gst_data["business_name"],
        msme_type=gst_data["msme_type"],
        overall_score=overall,
        overall_label=_overall_label(overall),
        dimensions=dimensions,
        recommendation=_recommendation(overall),
        risk_level=_risk_level(overall),
        loan_eligibility=_loan_eligibility(overall, gst_data["msme_type"], upi_data.get("avg_monthly_inflow", 0)),
    )
