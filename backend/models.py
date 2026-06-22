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

class AssessmentResponse(BaseModel):
    success: bool
    data: Optional[ScoreResult] = None
    error: Optional[str] = None
