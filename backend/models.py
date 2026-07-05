from pydantic import BaseModel
from typing import List, Optional

class DimensionScore(BaseModel):
    name: str
    score: float        # 0-100
    max_score: float = 100.0
    label: str          # "Excellent" | "Good" | "Fair" | "Poor"
    color: str          # hex color for UI
    insights: List[str]

class ScoreResult(BaseModel):
    gstin: str
    business_name: str
    msme_type: str      # "Micro" | "Small" | "Medium"
    overall_score: int  # 300-900
    overall_label: str  # "Creditworthy" | "Moderate Risk" | "High Risk"
    dimensions: List[DimensionScore]
    recommendation: str
    risk_level: str     # "LOW" | "MEDIUM" | "HIGH"
    loan_eligibility: dict
    ai_narrative: Optional[str] = None

class AssessmentRequest(BaseModel):
    gstin: str
    loan_amount: Optional[float] = None
    loan_type: Optional[str] = "Working Capital"

class SimulateRequest(BaseModel):
    msme_type: str = "Micro"
    gst_consistency: float = 100.0      # 50–100
    upi_bounce_rate: float = 2.0        # 0–20
    avg_monthly_surplus: float = 50000  # ₹
    avg_monthly_inflow: float = 200000  # ₹ (needed for DSCR)
    employee_count: int = 0             # 0–100
    years_in_business: int = 2          # 1–10
    existing_loan_dpd: int = 0          # 0–90 days

class AssessmentResponse(BaseModel):
    success: bool
    data: Optional[ScoreResult] = None
    error: Optional[str] = None
