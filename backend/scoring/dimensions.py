from typing import List
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from models import DimensionScore

def _label_and_color(score: float) -> tuple[str, str]:
    if score >= 80:
        return "Excellent", "#22c55e"
    elif score >= 60:
        return "Good", "#84cc16"
    elif score >= 40:
        return "Fair", "#f59e0b"
    else:
        return "Poor", "#ef4444"

def score_revenue_health(gst_data: dict) -> DimensionScore:
    filings = gst_data.get("filings", [])
    consistency = gst_data.get("filing_consistency_pct", 0)
    turnovers = [f["turnover"] for f in filings if f["turnover"] > 0]
    growth = 0.0
    if len(turnovers) >= 2:
        growth = ((turnovers[-1] - turnovers[0]) / turnovers[0]) * 100

    score = (consistency * 0.6) + min(growth * 0.5, 40)
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    insights = [
        f"GST filing consistency: {consistency:.1f}%",
        f"Annual turnover: ₹{gst_data.get('total_annual_turnover', 0):,.0f}",
        f"Revenue growth trend: {'+' if growth >= 0 else ''}{growth:.1f}%"
    ]
    return DimensionScore(name="Revenue Health", score=round(score, 1), label=label, color=color, insights=insights)

def score_cash_flow(upi_data: dict) -> DimensionScore:
    months = upi_data.get("months", [])
    bounce_rate = upi_data.get("bounce_rate_pct", 0)
    surplus_months = sum(1 for m in months if m["inflow"] > m["outflow"])
    surplus_pct = (surplus_months / len(months)) * 100 if months else 0
    avg_surplus = upi_data.get("avg_monthly_surplus", 0)
    avg_inflow = upi_data.get("avg_monthly_inflow", 1)
    surplus_ratio = (avg_surplus / avg_inflow) * 100 if avg_inflow > 0 else 0

    score = (surplus_pct * 0.4) + (surplus_ratio * 0.4) + max(0, (100 - bounce_rate * 5) * 0.2)
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    insights = [
        f"Positive cash flow months: {surplus_months}/12",
        f"Average monthly surplus: ₹{avg_surplus:,.0f}",
        f"UPI bounce rate: {bounce_rate:.1f}%"
    ]
    return DimensionScore(name="Cash Flow", score=round(score, 1), label=label, color=color, insights=insights)

def score_employment_stability(epfo_data: dict) -> DimensionScore:
    consistency = epfo_data.get("contribution_consistency_pct", 0)
    growth = epfo_data.get("employee_growth_pct", 0)
    employee_count = epfo_data.get("employee_count", 0)
    size_score = min(employee_count / 100 * 30, 30)

    score = (consistency * 0.5) + (min(growth * 2, 20)) + size_score
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    insights = [
        f"EPFO contribution consistency: {consistency:.1f}%",
        f"Current employees covered: {employee_count}",
        f"Employee growth YoY: {'+' if growth >= 0 else ''}{growth:.1f}%"
    ]
    return DimensionScore(name="Employment Stability", score=round(score, 1), label=label, color=color, insights=insights)

def score_financial_behaviour(aa_data: dict) -> DimensionScore:
    accounts = aa_data.get("accounts", [])
    overdrafts = sum(a.get("overdraft_instances", 0) for a in accounts)
    min_breaches = sum(a.get("min_balance_breaches", 0) for a in accounts)
    dsr = aa_data.get("debt_service_ratio", 0)
    utilization = aa_data.get("credit_utilization_pct", 0)

    overdraft_penalty = min(overdrafts * 5, 30)
    breach_penalty = min(min_breaches * 5, 20)
    dsr_score = max(0, 30 - dsr * 100) if dsr < 0.5 else 0
    util_score = max(0, 20 - max(0, utilization - 30) * 0.5)

    score = 100 - overdraft_penalty - breach_penalty + dsr_score * 0.3 + util_score * 0.3
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    insights = [
        f"Overdraft instances (12m): {overdrafts}",
        f"Min balance breaches: {min_breaches}",
        f"Debt service ratio: {dsr:.2f}",
        f"Credit utilization: {utilization:.1f}%"
    ]
    return DimensionScore(name="Financial Behaviour", score=round(score, 1), label=label, color=color, insights=insights)

def score_credit_readiness(gst_data: dict, upi_data: dict, aa_data: dict) -> DimensionScore:
    years_in_business = 2024 - int(gst_data.get("registration_date", "2020-01-01")[:4])
    tenure_score = min(years_in_business * 10, 40)
    existing_loans = aa_data.get("existing_loans", [])
    clean_repayment = all(l.get("dpd", 0) == 0 for l in existing_loans)
    repayment_score = 30 if clean_repayment else 0
    txn_counts = [m.get("txn_count", 0) for m in upi_data.get("months", [])]
    avg_txn = sum(txn_counts) / len(txn_counts) if txn_counts else 0
    activity_score = min(avg_txn / 200 * 30, 30)

    score = tenure_score + repayment_score + activity_score
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    insights = [
        f"Business tenure: {years_in_business} years",
        f"Loan repayment history: {'Clean' if clean_repayment else 'Has overdue'}",
        f"Avg monthly UPI transactions: {avg_txn:.0f}"
    ]
    return DimensionScore(name="Credit Readiness", score=round(score, 1), label=label, color=color, insights=insights)

def score_risk_flags(gst_data: dict, upi_data: dict, epfo_data: dict) -> DimensionScore:
    gst_missed = sum(1 for f in gst_data.get("filings", []) if f["status"] == "missed")
    upi_deficit = sum(1 for m in upi_data.get("months", []) if m["inflow"] < m["outflow"])
    epfo_missed = sum(1 for c in epfo_data.get("contributions", []) if c["status"] == "missed")

    penalty = (gst_missed * 10) + (upi_deficit * 8) + (epfo_missed * 8)
    score = max(0.0, 100.0 - penalty)
    label, color = _label_and_color(score)

    flags = []
    if gst_missed > 0:
        flags.append(f"GST missed filings: {gst_missed}")
    if upi_deficit > 0:
        flags.append(f"Cash flow deficit months: {upi_deficit}")
    if epfo_missed > 0:
        flags.append(f"EPFO missed contributions: {epfo_missed}")
    if not flags:
        flags.append("No major risk flags detected")

    return DimensionScore(name="Risk Flag Index", score=round(score, 1), label=label, color=color, insights=flags)
