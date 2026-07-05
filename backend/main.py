import json
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from models import AssessmentRequest, AssessmentResponse, SimulateRequest
from scoring.engine import score_msme, simulate_score
from scoring.narrative import generate_narrative
from scoring.agent import stream_agent_analysis

load_dotenv()

app = FastAPI(title="MSME Financial Health Card API", version="1.0.0")

_FRONTEND_URL = os.getenv("FRONTEND_URL", "")
_ALLOWED_ORIGINS = ["http://localhost:3000"]
if _FRONTEND_URL:
    _ALLOWED_ORIGINS.append(_FRONTEND_URL)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

# PAN → GSTIN mapping for demo profiles
# Real flow: PAN used as primary ID; GSTIN fetched from GSTN if available
PAN_TO_GSTIN = {
    "AACFG4823P": "06AACFG4823P1ZM",   # Gupta Pharma — has GST (Medium)
    "AABCU9603R": "27AABCU9603R1ZX",   # Sharma Textiles — has GST (Small)
    "AAKFR8421M": "33AAKFR8421M1ZP",   # Riya Digital — has GST (Micro NTC)
    "AALCP5784N": "29AALCP5784N1ZK",   # Patel Construction — has GST (Micro)
    "AABPM3421K": "24AABPM3421K1ZR",   # Meera Handicrafts — has GST (Micro, seasonal)
}

DEMO_PROFILES = {
    "AACFG4823P": "Gupta Pharma Distributors Pvt Ltd (Medium — Approved)",
    "AABCU9603R": "Sharma Textiles Pvt Ltd (Small — Conditional)",
    "AAKFR8421M": "Riya Digital Services (Micro — NTC, CIBIL-invisible)",
    "AALCP5784N": "Patel Construction Micro (Micro — Rejected)",
    "AABPM3421K": "Meera Handicrafts & Exports (Micro — Seasonal, Conditional)",
}


def _resolve_identifier(identifier: str) -> str:
    """Accept PAN (10 chars) or GSTIN (15 chars), always return GSTIN for scoring."""
    identifier = identifier.strip().upper()
    if len(identifier) == 10:
        gstin = PAN_TO_GSTIN.get(identifier)
        if not gstin:
            raise ValueError(f"PAN {identifier} not found — no linked GST registration in demo dataset")
        return gstin
    elif len(identifier) == 15:
        return identifier
    raise ValueError(f"Invalid identifier '{identifier}' — must be 10-char PAN or 15-char GSTIN")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/portfolio-data")
def portfolio_data():
    results = []
    for gstin in PAN_TO_GSTIN.values():
        try:
            r = score_msme(gstin)
            results.append({
                "gstin": r.gstin,
                "business_name": r.business_name,
                "msme_type": r.msme_type,
                "overall_score": r.overall_score,
                "overall_label": r.overall_label,
                "risk_level": r.risk_level,
                "loan_eligibility": r.loan_eligibility,
                "recommendation": r.recommendation,
                "dimensions": [{"name": d.name, "score": d.score, "label": d.label, "color": d.color} for d in r.dimensions],
            })
        except Exception as e:
            results.append({"gstin": gstin, "error": str(e)})
    return results


@app.get("/profiles")
def get_profiles():
    return [{"pan": k, "label": v} for k, v in DEMO_PROFILES.items()]


@app.get("/enriched-profile/{pan}")
def enriched_profile(pan: str):
    """Return raw signals per data source for the Data Fetched View (Screen 2)."""
    import json as _json
    try:
        gstin = _resolve_identifier(pan.strip().upper())
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    data_dir = os.path.join(os.path.dirname(__file__), "data")
    def load(fname):
        with open(os.path.join(data_dir, fname)) as f:
            return _json.load(f)

    gst_all  = load("synthetic_gst.json")
    upi_all  = load("synthetic_upi.json")
    aa_all   = load("synthetic_aa.json")
    epfo_all = load("synthetic_epfo.json")

    gst  = gst_all.get(gstin, {})
    upi  = upi_all.get(gstin, {})
    aa   = aa_all.get(gstin, {})
    epfo = epfo_all.get(gstin, {})

    avg_inflow  = upi.get("avg_monthly_inflow", 0)
    avg_surplus = upi.get("avg_monthly_surplus", 0)
    avg_outflow = avg_inflow - avg_surplus
    dscr = (avg_inflow / avg_outflow) if avg_outflow > 0 else 1.5
    dscr = round(dscr, 2)

    reg_date = gst.get("registration_date", "2022-01-01")
    reg_year = int(reg_date[:4])
    years_in_business = max(0, 2025 - reg_year)  # match scoring engine vintage calc

    employee_count = epfo.get("employee_count", 0)
    epfo_applicable = employee_count >= 20

    return {
        "pan": pan.upper(),
        "gstin": gstin,
        "business_name": gst.get("business_name", "Unknown"),
        "msme_type": gst.get("msme_type", "Micro"),
        "gst": {
            "status": "present",
            "filing_consistency_pct": gst.get("filing_consistency_pct", 0),
            "total_annual_turnover": gst.get("total_annual_turnover", 0),
            "registration_date": reg_date,
            "years_registered": years_in_business,
            "filings_count": len(gst.get("filings", [])),
            "missed_filings": sum(1 for f in gst.get("filings", []) if f["status"] == "missed"),
            "late_filings": sum(1 for f in gst.get("filings", []) if f["status"] == "late"),
            "ntc_flag": years_in_business < 2,
        },
        "upi": {
            "status": "present",
            "avg_monthly_inflow": avg_inflow,
            "avg_monthly_surplus": avg_surplus,
            "bounce_rate_pct": upi.get("bounce_rate_pct", 0),
            "months_of_data": len(upi.get("months", [])),
        },
        "aa": {
            "status": "present",
            "dscr": dscr,
            "dscr_flag": dscr < 1.25,
            "accounts_count": len(aa.get("accounts", [])),
            "total_avg_balance": sum(a["avg_balance"] for a in aa.get("accounts", [])),
            "min_balance_breaches": sum(a.get("min_balance_breaches", 0) for a in aa.get("accounts", [])),
            "overdraft_instances": sum(a.get("overdraft_instances", 0) for a in aa.get("accounts", [])),
            "existing_loans_count": len(aa.get("existing_loans", [])),
            "debt_service_ratio": aa.get("debt_service_ratio", 0),
            "banks": list({a["bank"] for a in aa.get("accounts", [])}),
        },
        "epfo": {
            "status": "present" if epfo_applicable else "not_applicable",
            "applicable": epfo_applicable,
            "employee_count": employee_count,
            "contribution_consistency_pct": epfo.get("contribution_consistency_pct", 0),
            "employee_growth_pct": epfo.get("employee_growth_pct", 0),
            "establishment_id": epfo.get("establishment_id"),
        },
    }


@app.get("/assess/stream/{identifier}")
def assess_stream(identifier: str):
    try:
        gstin = _resolve_identifier(identifier)
    except ValueError as e:
        from fastapi.responses import JSONResponse
        return JSONResponse({"error": str(e)}, status_code=404)
    return StreamingResponse(
        stream_agent_analysis(gstin),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        }
    )


@app.post("/simulate")
def simulate(request: SimulateRequest):
    try:
        result = simulate_score(request)
        return {"success": True, "data": result}
    except Exception as e:
        return {"success": False, "error": str(e)}


@app.post("/assess", response_model=AssessmentResponse)
def assess(request: AssessmentRequest):
    try:
        gstin = _resolve_identifier(request.gstin)
        result = score_msme(gstin)
        result.ai_narrative = generate_narrative(result)
        return AssessmentResponse(success=True, data=result)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        return AssessmentResponse(success=False, error=str(e))
