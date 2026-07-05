import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()


def _fmt_amount(rupees: float) -> str:
    if rupees >= 10_000_000:
        v = rupees / 10_000_000
        return f"₹{v:.1f}Cr" if v % 1 else f"₹{int(v)}Cr"
    if rupees >= 100_000:
        v = rupees / 100_000
        return f"₹{v:.1f}L" if v % 1 else f"₹{int(v)}L"
    return f"₹{int(rupees):,}"


def _get_insight_value(insights: list[str], keyword: str) -> str | None:
    for i in insights:
        if keyword.lower() in i.lower():
            return i
    return None


def generate_narrative(result) -> str:
    api_key = os.getenv("OPENAI_API_KEY", "")
    if api_key and api_key != "your_openai_api_key_here":
        return _generate_openai_narrative(result, api_key)
    return _generate_template_narrative(result)


def _generate_template_narrative(result) -> str:
    dims = {d.name: d for d in result.dimensions}
    el = result.loan_eligibility if isinstance(result.loan_eligibility, dict) else vars(result.loan_eligibility)
    rh = dims.get("Revenue Health")
    cf = dims.get("Cash Flow")
    emp = dims.get("Employment Stability")
    fb = dims.get("Financial Behaviour")
    cr = dims.get("Credit Readiness")
    ri = dims.get("Risk Flag Index")

    # Extract key numbers from insights
    dscr_insight = _get_insight_value(cf.insights if cf else [], "Debt Service Coverage Ratio")
    dscr_str = ""
    if dscr_insight:
        import re
        m = re.search(r"([\d.]+)x", dscr_insight)
        dscr_str = f"DSCR of {m.group(1)}x" if m else ""

    turnover_insight = _get_insight_value(rh.insights if rh else [], "turnover")
    turnover_str = ""
    if turnover_insight:
        import re
        m = re.search(r"₹([\d,]+)", turnover_insight)
        if m:
            val = int(m.group(1).replace(",", ""))
            turnover_str = _fmt_amount(val)

    trend_insight = _get_insight_value(rh.insights if rh else [], "trend")
    trend_str = ""
    if trend_insight:
        import re
        m = re.search(r"([+-][\d.]+%)", trend_insight)
        trend_str = m.group(1) if m else ""

    bounce_insight = _get_insight_value(cf.insights if cf else [], "bounce rate")
    bounce_str = ""
    if bounce_insight:
        import re
        m = re.search(r"([\d.]+)%", bounce_insight)
        bounce_str = f"{m.group(1)}%" if m else ""

    emp_insight = _get_insight_value(emp.insights if emp else [], "employees covered")
    emp_str = ""
    if emp_insight:
        import re
        m = re.search(r"([\d]+)", emp_insight)
        emp_str = f"{m.group(1)} EPFO-covered employees" if m else ""

    vintage_insight = _get_insight_value(cr.insights if cr else [], "vintage")
    vintage_str = ""
    if vintage_insight:
        import re
        m = re.search(r"(\d+) month", vintage_insight)
        if m:
            months = int(m.group(1))
            years = months // 12
            rem = months % 12
            vintage_str = f"{years}yr {rem}mo" if rem else f"{years}yr"

    ntc = cr and any("NTC" in i or "New to Credit" in i for i in cr.insights)
    dpd_clean = fb and any("DPD" in i and "Clean" in i for i in fb.insights)
    overdraft_insight = _get_insight_value(fb.insights if fb else [], "overdraft")
    overdraft_count = 0
    if overdraft_insight:
        import re
        m = re.search(r"(\d+) overdraft", overdraft_insight)
        overdraft_count = int(m.group(1)) if m else 0

    max_amount_str = _fmt_amount(el["max_amount"]) if el.get("eligible") and el.get("max_amount") else "₹10L"
    band = el.get("rllr_band") or ""
    facility = el.get("facility_type") or ""
    score = result.overall_score
    label = result.overall_label
    name = result.business_name
    msme_type = result.msme_type

    # --- Paragraph 1: Overall summary ---
    dscr_below = f"A {dscr_str} falls below IDBI's 1.25x threshold, indicating constrained debt serviceability. " if dscr_str else ""
    bounce_stress = f"UPI bounce rate of {bounce_str} and multiple overdraft events corroborate liquidity stress. " if bounce_str else ""

    if score >= 700:
        p1 = (
            f"{name} presents a strong alternate data credit profile. "
            f"The business scores {score}/900 ({label}), supported by "
            f"{turnover_str + ' annual GST turnover' if turnover_str else 'consistent GST turnover'}"
            f"{', a ' + dscr_str if dscr_str else ''}, and disciplined financial behaviour across all five alternate data sources."
        )
    elif score >= 550:
        import re as _re
        dscr_val = None
        if dscr_str:
            _m = _re.search(r"([\d.]+)x", dscr_str)
            dscr_val = float(_m.group(1)) if _m else None
        if dscr_val and dscr_val >= 2.0:
            dscr_qualifier = f"{dscr_str} — well above IDBI's 1.25x threshold"
        elif dscr_val and dscr_val >= 1.25:
            dscr_qualifier = f"{dscr_str} — adequate but close to threshold"
        else:
            dscr_qualifier = "cash flow metrics within acceptable range"
        p1 = (
            f"{name} presents a moderate alternate data credit profile scoring {score}/900 ({label}). "
            f"{'Turnover of ' + turnover_str + ' ' if turnover_str else ''}"
            f"{'shows ' + trend_str + ' growth ' if trend_str else ''}"
            f"with {dscr_qualifier}."
        )
    else:
        p1 = (
            f"{name} presents a high-risk alternate data profile scoring {score}/900 ({label}). "
            f"{dscr_below}"
            f"{bounce_stress}"
            f"This profile falls within the financial inclusion band."
        )

    # --- Paragraph 2: Key signals ---
    signals = []
    if rh and rh.score >= 80:
        gst_insight = _get_insight_value(rh.insights, "consistency")
        pct = ""
        if gst_insight:
            import re
            m = re.search(r"([\d.]+)%", gst_insight)
            pct = m.group(1) if m else ""
        signals.append(f"GST filing consistency at {pct}%" if pct else "strong GST filing consistency")
    if emp_str and emp.score >= 60:
        signals.append(emp_str)
    if dscr_str and cf.score >= 60:
        signals.append(dscr_str + " passing IDBI's 1.25x minimum")
    if dpd_clean:
        signals.append("zero Days Past Due across all credit facilities")
    if bounce_str and float(bounce_str.rstrip("%")) < 5:
        signals.append(f"UPI bounce rate of {bounce_str} indicating disciplined payment behaviour")
    if ntc:
        signals.append(f"NTC profile — {vintage_str} vintage, scored entirely on alternate data signals" if vintage_str else "New-to-Credit profile assessed on alternate data")
    if overdraft_count > 0:
        signals.append(f"{overdraft_count} overdraft instance{'s' if overdraft_count > 1 else ''} flagged in AA data")

    if signals:
        if len(signals) == 1:
            signal_str = signals[0]
        elif len(signals) == 2:
            signal_str = f"{signals[0]} and {signals[1]}"
        else:
            signal_str = ", ".join(signals[:-1]) + f", and {signals[-1]}"
        p2 = f"Key signals from the alternate data assessment: {signal_str}."
    else:
        p2 = f"Alternate data signals across GST, UPI, AA, EPFO, and DISCOM have been factored into this assessment."

    # --- Paragraph 3: Recommendation ---
    if not el.get("eligible"):
        p3 = (
            f"Recommendation: Not eligible for credit at this time. "
            f"{el.get('reason') or 'Insufficient creditworthiness — re-assess in 6 months.'}"
        )
    elif score >= 700:
        p3 = (
            f"Recommendation: Approve for {facility} up to {max_amount_str} at {band}. "
            f"Low-risk profile — no collateral concerns beyond standard margin requirements."
        )
    elif score >= 550 and ntc:
        p3 = (
            f"Recommendation: Conditional approval for {max_amount_str} {facility} at {band}. "
            f"Co-applicant or guarantor required given NTC status and {vintage_str + ' vintage' if vintage_str else 'early-stage profile'}. "
            f"Re-assess for Prime Band after 12 months of clean repayment."
        )
    elif score >= 550:
        p3 = (
            f"Recommendation: Conditional approval for {facility} up to {max_amount_str} at {band}. "
            f"Collateral mortgage recommended. Standard monitoring applies."
        )
    else:
        p3 = (
            f"Recommendation: Inclusion Band — {max_amount_str} Micro Overdraft at {band} with 100% cash collateral. "
            f"Standard bank scoring would exclude this business; alternate data justifies a monitored entry point. "
            f"Clean 12-month repayment unlocks Standard Band upgrade."
        )

    return f"{p1}\n\n{p2}\n\n{p3}"


def _generate_openai_narrative(result, api_key: str) -> str:
    client = OpenAI(api_key=api_key)
    dims = result.dimensions
    dim_summary = "\n".join(
        f"- {d.name}: {d.score}/100 ({d.label}) — {'; '.join(d.insights)}"
        for d in dims
    )
    el = result.loan_eligibility if isinstance(result.loan_eligibility, dict) else vars(result.loan_eligibility)
    elig_str = (
        f"Eligible — {el.get('facility_type')} up to ₹{int((el.get('max_amount') or 0)/100000)}L at {el.get('rllr_band')}"
        if el.get("eligible") else f"Not eligible — {el.get('reason')}"
    )
    prompt = f"""You are a senior credit analyst at IDBI Bank evaluating an MSME loan application.

Business: {result.business_name}
Type: {result.msme_type} Enterprise
Overall Financial Health Score: {result.overall_score}/900 ({result.overall_label})
Risk Level: {result.risk_level}
Loan Eligibility: {elig_str}

Dimension Scores:
{dim_summary}

Write a concise 3-paragraph credit assessment narrative (max 150 words total):
1. Overall creditworthiness summary with key numbers
2. Key strengths and risk signals from alternate data
3. Clear credit recommendation with facility type, amount, and rate band

Use professional banking language. Be specific with numbers from the data above."""

    response = client.chat.completions.create(
        model="gpt-4o",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=300,
        temperature=0.3,
    )
    return response.choices[0].message.content.strip()
