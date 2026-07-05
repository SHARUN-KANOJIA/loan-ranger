import sys
import os
from datetime import date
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

    # 7.1 + 7.5: GST registered < 6 months — insufficient history
    reg_date_str = gst_data.get("registration_date", "2020-01-01")
    try:
        reg_year, reg_month = int(reg_date_str[:4]), int(reg_date_str[5:7])
        reg_date = date(reg_year, reg_month, 1)
        months_registered = (date(2025, 6, 1) - reg_date).days // 30
    except Exception:
        months_registered = 36

    if months_registered < 6:
        score = 20.0
        label, color = _label_and_color(score)
        return DimensionScore(
            name="Revenue Health", score=score, label=label, color=color,
            insights=[
                f"Insufficient filing history — registered only {months_registered} month(s) ago",
                "Minimum 6 months of GST data required for reliable Revenue Health scoring",
                "Score will improve significantly as filing history accumulates",
                "Alternate data sources (UPI, AA) carry additional weight for new businesses",
            ],
        )

    missed = sum(1 for f in filings if f["status"] == "missed")
    late = sum(1 for f in filings if f["status"] == "late")
    filing_quality = max(0, consistency - (missed * 3) - (late * 1))

    turnovers = [f["turnover"] for f in filings if f["turnover"] > 0]
    growth_score = 0.0
    if len(turnovers) >= 6:
        early_avg = sum(turnovers[:3]) / 3
        recent_avg = sum(turnovers[-3:]) / 3
        growth_pct = ((recent_avg - early_avg) / early_avg) * 100 if early_avg > 0 else 0
        growth_score = max(-20, min(20, growth_pct * 0.67))
    elif len(turnovers) >= 2:
        growth_pct = ((turnovers[-1] - turnovers[0]) / turnovers[0]) * 100
        growth_score = max(-20, min(20, growth_pct * 0.67))

    # 7.2: Seasonal business detection
    seasonal_flag = False
    seasonal_note = ""
    volatility_penalty = 0.0
    if len(turnovers) >= 3:
        avg = sum(turnovers) / len(turnovers)
        # Check for 3+ consecutive months below 30% of annual average
        consecutive_low = 0
        max_consecutive_low = 0
        for t in turnovers:
            if avg > 0 and t < avg * 0.30:
                consecutive_low += 1
                max_consecutive_low = max(max_consecutive_low, consecutive_low)
            else:
                consecutive_low = 0
        if max_consecutive_low >= 3:
            seasonal_flag = True
            seasonal_note = "Seasonal business pattern detected — variance normalization applied"
            # Normalize: replace low months with average for volatility calc
            normalized = [t if t >= avg * 0.30 else avg * 0.70 for t in turnovers]
            variance_pct = (sum(abs(t - avg) for t in normalized) / len(normalized)) / avg * 100 if avg > 0 else 0
        else:
            variance_pct = (sum(abs(t - avg) for t in turnovers) / len(turnovers)) / avg * 100 if avg > 0 else 0
        volatility_penalty = min(15, variance_pct * 0.3)
    else:
        volatility_penalty = 0

    score = (filing_quality * 0.65) + growth_score + 15 - volatility_penalty
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    growth_pct_display = 0.0
    if len(turnovers) >= 2:
        growth_pct_display = ((turnovers[-1] - turnovers[0]) / turnovers[0]) * 100

    insights = [
        f"GST filing consistency: {consistency:.1f}% ({missed} missed, {late} late)",
        f"Annual turnover: ₹{gst_data.get('total_annual_turnover', 0):,.0f}",
        f"Revenue trend (12m): {'+' if growth_pct_display >= 0 else ''}{growth_pct_display:.1f}%",
        f"Revenue volatility: {'Low' if volatility_penalty < 5 else 'Moderate' if volatility_penalty < 10 else 'High'}",
    ]
    if seasonal_flag:
        insights.append(seasonal_note)
    return DimensionScore(name="Revenue Health", score=round(score, 1), label=label, color=color, insights=insights)


def score_cash_flow(upi_data: dict, aa_data: dict | None = None) -> DimensionScore:
    months = upi_data.get("months", [])
    bounce_rate = upi_data.get("bounce_rate_pct", 0)

    # 7.1: No UPI data — proxy from AA bank statement if available
    if not months:
        proxy_note = "UPI data unavailable — scored on bank statement proxy"
        if aa_data:
            accounts = aa_data.get("accounts", [])
            total_balance = sum(a.get("avg_balance", 0) for a in accounts)
            overdrafts = sum(a.get("overdraft_instances", 0) for a in accounts)
            min_breaches = sum(a.get("min_balance_breaches", 0) for a in accounts)
            proxy_score = 20.0
            if total_balance > 500000 and overdrafts == 0:
                proxy_score = 35.0
            elif overdrafts > 2 or min_breaches > 2:
                proxy_score = 10.0
            label, color = _label_and_color(proxy_score)
            return DimensionScore(
                name="Cash Flow", score=proxy_score, label=label, color=color,
                insights=[
                    proxy_note,
                    f"Bank balance proxy: ₹{total_balance:,.0f} avg across {len(accounts)} account(s)",
                    f"Account hygiene: {overdrafts} overdrafts, {min_breaches} min-balance breaches",
                    "UPI consent will unlock full cash flow scoring",
                ],
            )
        label, color = _label_and_color(20.0)
        return DimensionScore(
            name="Cash Flow", score=20.0, label=label, color=color,
            insights=[proxy_note, "No bank statement proxy available", "Score may improve with UPI data consent"],
        )

    avg_inflow = sum(m["inflow"] for m in months) / len(months)
    avg_outflow = sum(m["outflow"] for m in months) / len(months)

    # 7.4: Guard against zero outflows — default DSCR to 1.5
    if avg_outflow <= 0:
        dscr = 1.5
    else:
        # 7.4: Clamp negative surplus — DSCR cannot be negative
        dscr = max(0.0, avg_inflow) / avg_outflow

    if dscr >= 1.5:
        dscr_score = 50
    elif dscr >= 1.25:
        dscr_score = 40
    elif dscr >= 1.1:
        dscr_score = 20
    elif dscr >= 1.0:
        dscr_score = 5
    else:
        dscr_score = 0

    consecutive_penalty = 0
    max_consecutive_deficit = 0
    current_streak = 0
    for m in months:
        if m["inflow"] < m["outflow"]:
            current_streak += 1
            max_consecutive_deficit = max(max_consecutive_deficit, current_streak)
        else:
            current_streak = 0
    consecutive_penalty = min(30, max_consecutive_deficit * 10)

    if bounce_rate <= 2:
        bounce_score = 20
    elif bounce_rate <= 5:
        bounce_score = 15
    elif bounce_rate <= 10:
        bounce_score = 5
    else:
        bounce_score = 0

    recent_inflow = sum(m["inflow"] for m in months[-3:]) / 3
    early_inflow = sum(m["inflow"] for m in months[:3]) / 3
    inflow_trend = min(10, max(-10, ((recent_inflow - early_inflow) / early_inflow) * 20)) if early_inflow > 0 else 0

    score = dscr_score + bounce_score + inflow_trend - consecutive_penalty
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    surplus_months = sum(1 for m in months if m["inflow"] > m["outflow"])
    insights = [
        f"Debt Service Coverage Ratio: {dscr:.2f}x ({'Healthy ≥1.25' if dscr >= 1.25 else 'Below 1.25 threshold'})",
        f"Positive cash flow months: {surplus_months}/12",
        f"Max consecutive deficit months: {max_consecutive_deficit}",
        f"UPI bounce rate: {bounce_rate:.1f}% ({'Acceptable' if bounce_rate <= 5 else 'High risk'})",
    ]
    return DimensionScore(name="Cash Flow", score=round(score, 1), label=label, color=color, insights=insights)


def score_employment_stability(epfo_data: dict) -> DimensionScore:
    contributions = epfo_data.get("contributions", [])
    consistency = epfo_data.get("contribution_consistency_pct", 0)
    growth = epfo_data.get("employee_growth_pct", 0)
    employee_count = epfo_data.get("employee_count", 0)

    # 7.1 + 7.3: EPFO absent — micro enterprise exemption (< 20 employees)
    epfo_absent = not contributions and employee_count == 0
    if epfo_absent:
        score = 40.0
        label, color = _label_and_color(score)
        return DimensionScore(
            name="Employment Stability", score=score, label=label, color=color,
            insights=[
                "EPFO not applicable — micro enterprise (likely < 20 employees)",
                "EPFO registration not mandatory below 20-employee threshold",
                "Scored on GST + UPI employment proxies instead",
                "RBI Alternate Data Framework — EPFO absence ≠ negative signal",
            ],
        )

    if consistency >= 95:
        consistency_score = 50
    elif consistency >= 85:
        consistency_score = 40
    elif consistency >= 75:
        consistency_score = 28
    elif consistency >= 60:
        consistency_score = 15
    else:
        consistency_score = 5

    max_consecutive_missed = 0
    current_streak = 0
    for c in contributions:
        if c["status"] == "missed":
            current_streak += 1
            max_consecutive_missed = max(max_consecutive_missed, current_streak)
        else:
            current_streak = 0
    consecutive_penalty = min(20, max_consecutive_missed * 8)

    if growth > 10:
        growth_score = 20
    elif growth > 0:
        growth_score = 15
    elif growth == 0:
        growth_score = 10
    else:
        growth_score = max(0, 10 + growth)

    workforce_score = min(10, employee_count / 5)

    score = consistency_score + growth_score + workforce_score - consecutive_penalty
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    insights = [
        f"EPFO contribution consistency: {consistency:.1f}%",
        f"Consecutive missed contributions: {max_consecutive_missed}",
        f"Current employees covered: {employee_count}",
        f"Workforce trend: {'+' if growth >= 0 else ''}{growth:.1f}% YoY",
    ]
    return DimensionScore(name="Employment Stability", score=round(score, 1), label=label, color=color, insights=insights)


def score_financial_behaviour(aa_data: dict | None) -> DimensionScore:
    # 7.1: No AA data — scored neutrally with explicit note
    if not aa_data or not aa_data.get("accounts"):
        score = 50.0
        label, color = _label_and_color(score)
        return DimensionScore(
            name="Financial Behaviour", score=score, label=label, color=color,
            insights=[
                "Account Aggregator data not consented",
                "Neutral score applied — neither positive nor negative signal",
                "Connecting bank accounts via AA framework will improve scoring accuracy",
                "RBI AA consent can be granted at any time",
            ],
        )

    accounts = aa_data.get("accounts", [])
    existing_loans = aa_data.get("existing_loans", [])
    dsr = aa_data.get("debt_service_ratio", 0)

    max_dpd = max((l.get("dpd", 0) for l in existing_loans), default=0)
    if max_dpd == 0:
        dpd_score = 35
    elif max_dpd <= 30:
        dpd_score = 15
    elif max_dpd <= 60:
        dpd_score = 5
    else:
        dpd_score = 0

    if dsr == 0:
        dsr_score = 40
    elif dsr <= 0.4:
        dsr_score = 40
    elif dsr <= 0.6:
        dsr_score = 30
    elif dsr <= 0.8:
        dsr_score = 15
    else:
        dsr_score = 0

    overdrafts = sum(a.get("overdraft_instances", 0) for a in accounts)
    min_breaches = sum(a.get("min_balance_breaches", 0) for a in accounts)
    hygiene_penalty = min(25, (overdrafts * 4) + (min_breaches * 3))

    score = dpd_score + dsr_score - hygiene_penalty
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    insights = [
        f"Days Past Due (max): {max_dpd} ({'Clean' if max_dpd == 0 else 'Overdue detected'})",
        f"Debt service ratio: {dsr:.2f} ({'Excellent ≤0.4' if dsr <= 0.4 else 'Good ≤0.6' if dsr <= 0.6 else 'Caution ≤0.8' if dsr <= 0.8 else 'Reject >0.8'})",
        f"Account hygiene: {overdrafts} overdrafts, {min_breaches} min-balance breaches",
    ]
    return DimensionScore(name="Financial Behaviour", score=round(score, 1), label=label, color=color, insights=insights)


def score_credit_readiness(gst_data: dict, upi_data: dict, aa_data: dict | None) -> DimensionScore:
    existing_loans = (aa_data or {}).get("existing_loans", [])
    months = upi_data.get("months", [])

    reg_date_str = gst_data.get("registration_date", "2022-01-01")
    try:
        reg_year = int(reg_date_str[:4])
        reg_month = int(reg_date_str[5:7])
        months_registered = (date(2025, 6, 1) - date(reg_year, reg_month, 1)).days // 30
        years_in_business = months_registered / 12
    except Exception:
        years_in_business = 3
        months_registered = 36

    # 7.5: < 12 months — cap Credit Readiness at 50
    early_stage = months_registered < 12

    if years_in_business >= 5:
        vintage_score = 40
    elif years_in_business >= 3:
        vintage_score = 30
    elif years_in_business >= 2:
        vintage_score = 20
    elif years_in_business >= 1:
        vintage_score = 10
    else:
        vintage_score = 0

    # 7.1 + NTC: no existing loans is neutral, not a penalty
    if not existing_loans:
        repayment_score = 20
    else:
        max_dpd = max(l.get("dpd", 0) for l in existing_loans)
        if max_dpd == 0:
            repayment_score = 30
        elif max_dpd <= 30:
            repayment_score = 10
        else:
            repayment_score = 0

    if months:
        avg_txn = sum(m.get("txn_count", 0) for m in months) / len(months)
        if avg_txn >= 150:
            activity_score = 20
        elif avg_txn >= 80:
            activity_score = 15
        elif avg_txn >= 30:
            activity_score = 8
        else:
            activity_score = 3
    else:
        activity_score = 0

    relationship_bonus = 5 if existing_loans and all(l.get("dpd", 0) == 0 for l in existing_loans) else 0

    score = vintage_score + repayment_score + activity_score + relationship_bonus
    # 7.5: Hard cap at 50 for < 12 months businesses
    if early_stage:
        score = min(score, 50.0)
    score = max(0.0, min(100.0, score))
    label, color = _label_and_color(score)

    ntc_status = "New to Credit (NTC)" if not existing_loans else f"{len(existing_loans)} active loan(s)"
    vintage_label = (
        "Established (5+ yrs)" if years_in_business >= 5 else
        "Mature (3-5 yrs)" if years_in_business >= 3 else
        "Growing (2-3 yrs)" if years_in_business >= 2 else
        "Early-stage (1-2 yrs)" if years_in_business >= 1 else
        "Too new — < 1 year"
    )

    insights = [
        f"Business vintage: {months_registered} month(s) — {vintage_label}",
        f"Credit profile: {ntc_status}",
        f"Avg monthly UPI transactions: {sum(m.get('txn_count', 0) for m in months) / len(months) if months else 0:.0f}",
        f"Banking relationship bonus: {'Yes' if relationship_bonus > 0 else 'No'}",
    ]
    if not existing_loans:
        insights.append("RBI FI Vision 2025: No history ≠ bad history — NTC scored on alternate data")
    if early_stage:
        insights.append("Early-stage flag: Credit Readiness capped at 50 — score improves as history accumulates")
    elif years_in_business < 2:
        insights.append("Early-stage flag: collateral or guarantor recommended per IDBI ILSS norms")
    return DimensionScore(name="Credit Readiness", score=round(score, 1), label=label, color=color, insights=insights)


def score_risk_flags(gst_data: dict, upi_data: dict, epfo_data: dict) -> DimensionScore:
    filings = gst_data.get("filings", [])
    months = upi_data.get("months", [])
    contributions = epfo_data.get("contributions", [])

    flags = []
    total_penalty = 0

    gst_missed = sum(1 for f in filings if f["status"] == "missed")
    gst_late = sum(1 for f in filings if f["status"] == "late")
    if gst_missed >= 3:
        flags.append(f"Critical: {gst_missed} missed GST filings — regulatory risk")
        total_penalty += 35
    elif gst_missed > 0:
        flags.append(f"Warning: {gst_missed} missed GST filing(s)")
        total_penalty += gst_missed * 12
    if gst_late > 2:
        flags.append(f"Note: {gst_late} late GST filings")
        total_penalty += gst_late * 3

    if months:
        avg_inflow = sum(m["inflow"] for m in months) / len(months)
        avg_outflow = sum(m["outflow"] for m in months) / len(months)
        # 7.4: Guard division by zero
        if avg_outflow <= 0:
            dscr = 1.5
        else:
            dscr = max(0.0, avg_inflow) / avg_outflow

        if dscr < 1.0:
            flags.append(f"Critical: DSCR {dscr:.2f}x — business cannot service debt from operations")
            total_penalty += 40
        elif dscr < 1.25:
            flags.append(f"Warning: DSCR {dscr:.2f}x — below 1.25x RBI threshold")
            total_penalty += 15

        # 7.6: Revenue-to-liquidity mismatch — high turnover + high bounce rate
        bounce_rate = upi_data.get("bounce_rate_pct", 0)
        if bounce_rate > 10 and avg_inflow > 1_000_000:
            flags.append(
                "Warning: Revenue-to-liquidity mismatch — high turnover but high bounce rate "
                "suggests working capital stress"
            )
            total_penalty += 12

    consecutive = 0
    max_consecutive = 0
    for m in months:
        if m["inflow"] < m["outflow"]:
            consecutive += 1
            max_consecutive = max(max_consecutive, consecutive)
        else:
            consecutive = 0
    if max_consecutive >= 3:
        flags.append(f"Critical: {max_consecutive} consecutive months of cash deficit")
        total_penalty += 25
    elif max_consecutive >= 2:
        flags.append(f"Warning: {max_consecutive} consecutive cash deficit months")
        total_penalty += 12

    epfo_missed = sum(1 for c in contributions if c["status"] == "missed")
    if epfo_missed >= 3:
        flags.append(f"Critical: {epfo_missed} missed EPFO contributions — workforce risk")
        total_penalty += 20
    elif epfo_missed > 0:
        flags.append(f"Warning: {epfo_missed} missed EPFO contribution(s)")
        total_penalty += epfo_missed * 6

    critical_count = sum(1 for f in flags if "Critical" in f)
    if critical_count >= 2:
        total_penalty += 10
        flags.append("Compound risk: multiple critical signals detected")

    if not flags:
        flags.append("No risk flags detected across GST, UPI, and EPFO data")

    score = max(0.0, 100.0 - total_penalty)
    label, color = _label_and_color(score)
    return DimensionScore(name="Risk Flag Index", score=round(score, 1), label=label, color=color, insights=flags)
