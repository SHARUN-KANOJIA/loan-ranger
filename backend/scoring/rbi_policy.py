RBI_POLICY = {
    "dscr": {
        "reference": "RBI Master Circular — Prudential Norms on Income Recognition (2024)",
        "guideline": "DSCR of 1.25x is the minimum threshold for standard asset classification. Below 1.0x indicates inability to service debt from operations.",
    },
    "dpd": {
        "reference": "RBI Circular RBI/2023-24/53 — NPA Classification Norms",
        "guideline": "An account is classified NPA if overdue for more than 90 days. DPD=0 is the strongest signal of credit discipline. Any DPD >60 days approaches NPA territory.",
    },
    "dsr": {
        "reference": "RBI Guidelines on Household Debt Serviceability (adapted for MSME)",
        "guideline": "Debt Service Ratio above 0.8 indicates over-leveraged position. RBI prudential norm recommends DSR below 0.4 for prime borrowers.",
    },
    "gst": {
        "reference": "RBI Circular — Use of GST Data for MSME Credit Assessment (2022)",
        "guideline": "GST filing consistency is a reliable proxy for revenue regularity. Missed filings indicate either business stress or regulatory non-compliance — both are credit risk signals.",
    },
    "epfo": {
        "reference": "RBI Working Group on MSME Alternate Data (2023)",
        "guideline": "EPFO contribution consistency reflects employer financial health and workforce stability. Missed contributions signal cash flow stress and potential labour law violations.",
    },
    "ntc": {
        "reference": "RBI Financial Inclusion Vision 2025",
        "guideline": "New-to-Credit (NTC) businesses should not be penalised for lack of credit history. Alternate data from GST, UPI, and AA can substitute for bureau scores in MSME assessment.",
    },
    "vintage": {
        "reference": "SIDBI MSME Pulse Report 2024",
        "guideline": "Business vintage below 1 year is a disqualifying factor for most institutional lenders. Minimum 2-3 years of operating history is standard for MSME credit eligibility.",
    },
    "upi": {
        "reference": "RBI Payment Vision 2025 — UPI as Credit Signal",
        "guideline": "UPI transaction volume and bounce rate are reliable alternate data signals. Bounce rate above 10% indicates liquidity stress. NPCI data is consent-based via AA framework.",
    },
}


def lookup_policy(topic: str) -> dict:
    topic_lower = topic.lower()
    for key, value in RBI_POLICY.items():
        if key in topic_lower:
            return value
    # fuzzy match
    mapping = {
        "cash flow": "dscr", "debt service": "dscr", "coverage": "dscr",
        "overdue": "dpd", "days past": "dpd", "npa": "dpd",
        "leverage": "dsr", "debt ratio": "dsr",
        "filing": "gst", "turnover": "gst", "revenue": "gst",
        "employee": "epfo", "provident": "epfo", "workforce": "epfo",
        "new to credit": "ntc", "no history": "ntc", "first time": "ntc",
        "age": "vintage", "years": "vintage", "established": "vintage",
        "bounce": "upi", "transaction": "upi", "payment": "upi",
    }
    for phrase, key in mapping.items():
        if phrase in topic_lower:
            return RBI_POLICY[key]
    return {
        "reference": "RBI MSME Lending Framework (2024)",
        "guideline": "Alternate data sources including GST, UPI, AA, and EPFO are recognised by RBI as valid inputs for MSME credit assessment under the Account Aggregator framework.",
    }
