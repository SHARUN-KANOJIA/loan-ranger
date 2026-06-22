# MSME Financial Health Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a web-based MSME Financial Health Card prototype that aggregates alternate data (GST, UPI, AA, EPFO), computes a multidimensional financial health score, and presents it as a beautiful, judge-ready dashboard with AI-generated credit narrative.

**Architecture:** Next.js frontend with Tailwind CSS serves a mobile-friendly Health Card UI. A Python FastAPI backend computes the multidimensional scoring engine and calls OpenAI GPT-4 for the AI credit narrative. Synthetic JSON datasets simulate GST/UPI/AA/EPFO data for Round 1 submission (real IDBI sandbox APIs replace mock data in Round 2).

**Tech Stack:** Next.js 14, Tailwind CSS, shadcn/ui, Recharts, Python 3.11, FastAPI, OpenAI GPT-4 API, Uvicorn, deployed on Vercel (frontend) + Render (backend)

## Global Constraints

- All MSME types supported: Micro (≤₹5Cr turnover), Small (₹5-75Cr), Medium (₹75-250Cr)
- NTC (New-to-Credit) and NTB (New-to-Bank) profiles must be demonstrable
- All data is synthetic/mocked for Round 1 — no real PII
- Six scoring dimensions: Revenue Health, Cash Flow, Employment Stability, Financial Behaviour, Credit Readiness, Risk Flag Index
- Each dimension scored 0-100; overall score 300-900 (like CIBIL scale)
- UI must be mobile-friendly (judges will view on phones)
- OpenAI API key stored in `.env` file, never committed

---

## File Structure

```
msme-health-card/
├── frontend/                          # Next.js app
│   ├── app/
│   │   ├── page.tsx                   # Landing + MSME onboarding form
│   │   ├── report/[id]/page.tsx       # Health Card report page
│   │   └── layout.tsx                 # Root layout
│   ├── components/
│   │   ├── OnboardingForm.tsx         # MSME details input form
│   │   ├── HealthCard.tsx             # Main Health Card display
│   │   ├── ScoreDimension.tsx         # Individual score dimension card
│   │   ├── ScoreGauge.tsx             # Circular gauge for overall score
│   │   ├── DataSourceBadge.tsx        # GST/UPI/AA/EPFO source badges
│   │   └── AIInsight.tsx              # AI narrative section
│   ├── lib/
│   │   └── api.ts                     # API client to FastAPI backend
│   ├── public/
│   │   └── idbi-logo.png              # IDBI Bank logo
│   ├── tailwind.config.ts
│   ├── package.json
│   └── .env.local                     # NEXT_PUBLIC_API_URL
│
├── backend/                           # FastAPI scoring engine
│   ├── main.py                        # FastAPI app, CORS, routes
│   ├── models.py                      # Pydantic request/response models
│   ├── scoring/
│   │   ├── __init__.py
│   │   ├── engine.py                  # Multidimensional scoring logic
│   │   ├── dimensions.py              # Individual dimension calculators
│   │   └── narrative.py               # OpenAI GPT-4 narrative generator
│   ├── data/
│   │   ├── synthetic_gst.json         # Mock GST filing data
│   │   ├── synthetic_upi.json         # Mock UPI transaction patterns
│   │   ├── synthetic_aa.json          # Mock Account Aggregator data
│   │   └── synthetic_epfo.json        # Mock EPFO contribution data
│   ├── requirements.txt
│   └── .env                           # OPENAI_API_KEY
│
└── docs/
    └── superpowers/
        └── plans/
            └── 2026-06-22-msme-health-card.md
```

---

## Task 1: Project Scaffolding

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/app/layout.tsx`
- Create: `backend/requirements.txt`
- Create: `backend/.env`
- Create: `frontend/.env.local`

- [ ] **Step 1: Scaffold Next.js frontend**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card
npx create-next-app@latest frontend --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"
```

Expected: `frontend/` directory created with Next.js 14 app structure

- [ ] **Step 2: Install frontend dependencies**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card/frontend
npm install recharts lucide-react @radix-ui/react-progress class-variance-authority clsx tailwind-merge
npx shadcn@latest init -y
npx shadcn@latest add card badge progress button input label select
```

Expected: `node_modules/` populated, `components/ui/` created

- [ ] **Step 3: Create backend directory and requirements.txt**

```bash
mkdir -p /Users/sharun.kanojia/Desktop/msme-health-card/backend/scoring
mkdir -p /Users/sharun.kanojia/Desktop/msme-health-card/backend/data
touch /Users/sharun.kanojia/Desktop/msme-health-card/backend/scoring/__init__.py
```

Write `backend/requirements.txt`:
```
fastapi==0.111.0
uvicorn==0.29.0
pydantic==2.7.1
openai==1.30.1
python-dotenv==1.0.1
httpx==0.27.0
```

- [ ] **Step 4: Install backend dependencies**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Expected: All packages installed without errors

- [ ] **Step 5: Create .env files**

Write `backend/.env`:
```
OPENAI_API_KEY=your_openai_api_key_here
```

Write `frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

- [ ] **Step 6: Create .gitignore**

Write `/Users/sharun.kanojia/Desktop/msme-health-card/.gitignore`:
```
# env files
.env
.env.local
backend/venv/
frontend/node_modules/
frontend/.next/
```

- [ ] **Step 7: Initialize git and commit**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card
git init
git add .gitignore docs/ backend/requirements.txt
git commit -m "chore: project scaffolding"
```

---

## Task 2: Synthetic Data — Mock GST, UPI, AA, EPFO

**Files:**
- Create: `backend/data/synthetic_gst.json`
- Create: `backend/data/synthetic_upi.json`
- Create: `backend/data/synthetic_aa.json`
- Create: `backend/data/synthetic_epfo.json`

**Interfaces:**
- Produces: JSON datasets loaded by `scoring/engine.py` keyed on `gstin`

- [ ] **Step 1: Write synthetic GST data**

Write `backend/data/synthetic_gst.json`:
```json
{
  "27AABCU9603R1ZX": {
    "gstin": "27AABCU9603R1ZX",
    "business_name": "Sharma Textiles Pvt Ltd",
    "msme_type": "Small",
    "registration_date": "2019-04-01",
    "filings": [
      {"period": "2024-01", "status": "filed", "turnover": 4200000, "tax_paid": 756000},
      {"period": "2024-02", "status": "filed", "turnover": 3800000, "tax_paid": 684000},
      {"period": "2024-03", "status": "filed", "turnover": 4500000, "tax_paid": 810000},
      {"period": "2024-04", "status": "filed", "turnover": 4100000, "tax_paid": 738000},
      {"period": "2024-05", "status": "filed", "turnover": 4700000, "tax_paid": 846000},
      {"period": "2024-06", "status": "late", "turnover": 3900000, "tax_paid": 702000},
      {"period": "2024-07", "status": "filed", "turnover": 4300000, "tax_paid": 774000},
      {"period": "2024-08", "status": "filed", "turnover": 4600000, "tax_paid": 828000},
      {"period": "2024-09", "status": "filed", "turnover": 5100000, "tax_paid": 918000},
      {"period": "2024-10", "status": "filed", "turnover": 4800000, "tax_paid": 864000},
      {"period": "2024-11", "status": "filed", "turnover": 5200000, "tax_paid": 936000},
      {"period": "2024-12", "status": "filed", "turnover": 5500000, "tax_paid": 990000}
    ],
    "total_annual_turnover": 54700000,
    "filing_consistency_pct": 91.7
  },
  "29AALCP5784N1ZK": {
    "gstin": "29AALCP5784N1ZK",
    "business_name": "Patel Construction Micro",
    "msme_type": "Micro",
    "registration_date": "2021-07-15",
    "filings": [
      {"period": "2024-01", "status": "filed", "turnover": 280000, "tax_paid": 50400},
      {"period": "2024-02", "status": "missed", "turnover": 0, "tax_paid": 0},
      {"period": "2024-03", "status": "filed", "turnover": 310000, "tax_paid": 55800},
      {"period": "2024-04", "status": "filed", "turnover": 295000, "tax_paid": 53100},
      {"period": "2024-05", "status": "missed", "turnover": 0, "tax_paid": 0},
      {"period": "2024-06", "status": "filed", "turnover": 320000, "tax_paid": 57600},
      {"period": "2024-07", "status": "filed", "turnover": 305000, "tax_paid": 54900},
      {"period": "2024-08", "status": "filed", "turnover": 290000, "tax_paid": 52200},
      {"period": "2024-09", "status": "late", "turnover": 315000, "tax_paid": 56700},
      {"period": "2024-10", "status": "filed", "turnover": 330000, "tax_paid": 59400},
      {"period": "2024-11", "status": "filed", "turnover": 345000, "tax_paid": 62100},
      {"period": "2024-12", "status": "filed", "turnover": 360000, "tax_paid": 64800}
    ],
    "total_annual_turnover": 3150000,
    "filing_consistency_pct": 75.0
  }
}
```

- [ ] **Step 2: Write synthetic UPI data**

Write `backend/data/synthetic_upi.json`:
```json
{
  "27AABCU9603R1ZX": {
    "gstin": "27AABCU9603R1ZX",
    "upi_id": "sharmatextiles@okaxis",
    "months": [
      {"month": "2024-01", "inflow": 4100000, "outflow": 3200000, "txn_count": 142},
      {"month": "2024-02", "inflow": 3750000, "outflow": 2900000, "txn_count": 128},
      {"month": "2024-03", "inflow": 4400000, "outflow": 3500000, "txn_count": 156},
      {"month": "2024-04", "inflow": 4050000, "outflow": 3100000, "txn_count": 139},
      {"month": "2024-05", "inflow": 4650000, "outflow": 3700000, "txn_count": 162},
      {"month": "2024-06", "inflow": 3850000, "outflow": 3050000, "txn_count": 131},
      {"month": "2024-07", "inflow": 4250000, "outflow": 3350000, "txn_count": 148},
      {"month": "2024-08", "inflow": 4550000, "outflow": 3600000, "txn_count": 159},
      {"month": "2024-09", "inflow": 5000000, "outflow": 3950000, "txn_count": 172},
      {"month": "2024-10", "inflow": 4750000, "outflow": 3800000, "txn_count": 165},
      {"month": "2024-11", "inflow": 5150000, "outflow": 4100000, "txn_count": 178},
      {"month": "2024-12", "inflow": 5400000, "outflow": 4300000, "txn_count": 185}
    ],
    "avg_monthly_inflow": 4491667,
    "avg_monthly_surplus": 891667,
    "bounce_rate_pct": 2.1
  },
  "29AALCP5784N1ZK": {
    "gstin": "29AALCP5784N1ZK",
    "upi_id": "patelconstruct@paytm",
    "months": [
      {"month": "2024-01", "inflow": 260000, "outflow": 230000, "txn_count": 18},
      {"month": "2024-02", "inflow": 180000, "outflow": 195000, "txn_count": 12},
      {"month": "2024-03", "inflow": 290000, "outflow": 260000, "txn_count": 21},
      {"month": "2024-04", "inflow": 275000, "outflow": 255000, "txn_count": 19},
      {"month": "2024-05", "inflow": 150000, "outflow": 180000, "txn_count": 9},
      {"month": "2024-06", "inflow": 300000, "outflow": 270000, "txn_count": 22},
      {"month": "2024-07", "inflow": 285000, "outflow": 260000, "txn_count": 20},
      {"month": "2024-08", "inflow": 270000, "outflow": 250000, "txn_count": 18},
      {"month": "2024-09", "inflow": 295000, "outflow": 275000, "txn_count": 21},
      {"month": "2024-10", "inflow": 310000, "outflow": 280000, "txn_count": 23},
      {"month": "2024-11", "inflow": 325000, "outflow": 295000, "txn_count": 24},
      {"month": "2024-12", "inflow": 340000, "outflow": 310000, "txn_count": 25}
    ],
    "avg_monthly_inflow": 273333,
    "avg_monthly_surplus": 18333,
    "bounce_rate_pct": 12.4
  }
}
```

- [ ] **Step 3: Write synthetic AA (Account Aggregator) data**

Write `backend/data/synthetic_aa.json`:
```json
{
  "27AABCU9603R1ZX": {
    "gstin": "27AABCU9603R1ZX",
    "accounts": [
      {
        "account_type": "Current",
        "bank": "IDBI Bank",
        "avg_balance": 1250000,
        "min_balance_breaches": 0,
        "overdraft_instances": 1
      },
      {
        "account_type": "Savings",
        "bank": "SBI",
        "avg_balance": 450000,
        "min_balance_breaches": 0,
        "overdraft_instances": 0
      }
    ],
    "existing_loans": [
      {"type": "Working Capital", "outstanding": 2500000, "emi": 85000, "dpd": 0}
    ],
    "debt_service_ratio": 0.19,
    "credit_utilization_pct": 42.0
  },
  "29AALCP5784N1ZK": {
    "gstin": "29AALCP5784N1ZK",
    "accounts": [
      {
        "account_type": "Savings",
        "bank": "Canara Bank",
        "avg_balance": 38000,
        "min_balance_breaches": 3,
        "overdraft_instances": 5
      }
    ],
    "existing_loans": [],
    "debt_service_ratio": 0.0,
    "credit_utilization_pct": 0.0
  }
}
```

- [ ] **Step 4: Write synthetic EPFO data**

Write `backend/data/synthetic_epfo.json`:
```json
{
  "27AABCU9603R1ZX": {
    "gstin": "27AABCU9603R1ZX",
    "establishment_id": "MH/12345/ABC",
    "employee_count": 47,
    "contributions": [
      {"month": "2024-01", "status": "paid", "amount": 188000, "employees_covered": 47},
      {"month": "2024-02", "status": "paid", "amount": 188000, "employees_covered": 47},
      {"month": "2024-03", "status": "paid", "amount": 194000, "employees_covered": 48},
      {"month": "2024-04", "status": "paid", "amount": 194000, "employees_covered": 48},
      {"month": "2024-05", "status": "paid", "amount": 198000, "employees_covered": 49},
      {"month": "2024-06", "status": "late", "amount": 198000, "employees_covered": 49},
      {"month": "2024-07", "status": "paid", "amount": 202000, "employees_covered": 50},
      {"month": "2024-08", "status": "paid", "amount": 202000, "employees_covered": 50},
      {"month": "2024-09", "status": "paid", "amount": 206000, "employees_covered": 51},
      {"month": "2024-10", "status": "paid", "amount": 206000, "employees_covered": 51},
      {"month": "2024-11", "status": "paid", "amount": 210000, "employees_covered": 52},
      {"month": "2024-12", "status": "paid", "amount": 210000, "employees_covered": 52}
    ],
    "contribution_consistency_pct": 91.7,
    "employee_growth_pct": 10.6
  },
  "29AALCP5784N1ZK": {
    "gstin": "29AALCP5784N1ZK",
    "establishment_id": "KA/67890/XYZ",
    "employee_count": 4,
    "contributions": [
      {"month": "2024-01", "status": "paid", "amount": 8000, "employees_covered": 4},
      {"month": "2024-02", "status": "missed", "amount": 0, "employees_covered": 0},
      {"month": "2024-03", "status": "paid", "amount": 8000, "employees_covered": 4},
      {"month": "2024-04", "status": "paid", "amount": 8000, "employees_covered": 4},
      {"month": "2024-05", "status": "missed", "amount": 0, "employees_covered": 0},
      {"month": "2024-06", "status": "paid", "amount": 8000, "employees_covered": 4},
      {"month": "2024-07", "status": "paid", "amount": 8000, "employees_covered": 4},
      {"month": "2024-08", "status": "paid", "amount": 8000, "employees_covered": 4},
      {"month": "2024-09", "status": "paid", "amount": 8000, "employees_covered": 4},
      {"month": "2024-10", "status": "paid", "amount": 8000, "employees_covered": 4},
      {"month": "2024-11", "status": "paid", "amount": 8000, "employees_covered": 4},
      {"month": "2024-12", "status": "paid", "amount": 8000, "employees_covered": 4}
    ],
    "contribution_consistency_pct": 83.3,
    "employee_growth_pct": 0.0
  }
}
```

- [ ] **Step 5: Commit synthetic data**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card
git add backend/data/
git commit -m "feat: add synthetic GST, UPI, AA, EPFO datasets for two MSME profiles"
```

---

## Task 3: Backend Scoring Engine

**Files:**
- Create: `backend/models.py`
- Create: `backend/scoring/dimensions.py`
- Create: `backend/scoring/engine.py`

**Interfaces:**
- Consumes: JSON files from `backend/data/`
- Produces:
  - `ScoreResult` (Pydantic model): `{ gstin, business_name, msme_type, overall_score, dimensions: List[DimensionScore], recommendation, risk_level }`
  - `DimensionScore`: `{ name, score, max_score, label, insights: List[str] }`
  - `score_msme(gstin: str) -> ScoreResult`

- [ ] **Step 1: Write models.py**

Write `backend/models.py`:
```python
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
```

- [ ] **Step 2: Write dimensions.py**

Write `backend/scoring/dimensions.py`:
```python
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
```

- [ ] **Step 3: Write engine.py**

Write `backend/scoring/engine.py`:
```python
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
```

- [ ] **Step 4: Test scoring engine manually**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card/backend
source venv/bin/activate
python3 -c "
from scoring.engine import score_msme
r = score_msme('27AABCU9603R1ZX')
print('Business:', r.business_name)
print('Score:', r.overall_score, r.overall_label)
for d in r.dimensions:
    print(f'  {d.name}: {d.score} ({d.label})')
"
```

Expected output:
```
Business: Sharma Textiles Pvt Ltd
Score: 7XX Creditworthy
  Revenue Health: XX.X (Good/Excellent)
  Cash Flow: XX.X (...)
  ...
```

- [ ] **Step 5: Commit scoring engine**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card
git add backend/models.py backend/scoring/
git commit -m "feat: multidimensional MSME scoring engine with 6 dimensions"
```

---

## Task 4: AI Narrative Generator

**Files:**
- Create: `backend/scoring/narrative.py`

**Interfaces:**
- Consumes: `ScoreResult` from `scoring/engine.py`
- Produces: `generate_narrative(result: ScoreResult) -> str`

- [ ] **Step 1: Write narrative.py**

Write `backend/scoring/narrative.py`:
```python
import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

def generate_narrative(result) -> str:
    dim_summary = "\n".join(
        f"- {d.name}: {d.score}/100 ({d.label}) — {'; '.join(d.insights)}"
        for d in result.dimensions
    )
    prompt = f"""You are a senior credit analyst at IDBI Bank evaluating an MSME loan application.

Business: {result.business_name}
Type: {result.msme_type} Enterprise
Overall Financial Health Score: {result.overall_score}/900 ({result.overall_label})
Risk Level: {result.risk_level}

Dimension Scores:
{dim_summary}

Write a concise 3-paragraph credit assessment narrative (max 150 words total):
1. Overall creditworthiness summary
2. Key strengths from alternate data
3. Risk factors and recommendation

Use professional banking language. Be specific with numbers. End with a clear credit decision."""

    response = client.chat.completions.create(
        model="gpt-4o",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=300,
        temperature=0.3,
    )
    return response.choices[0].message.content.strip()
```

- [ ] **Step 2: Test narrative generation (requires OpenAI API key in .env)**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card/backend
source venv/bin/activate
python3 -c "
from scoring.engine import score_msme
from scoring.narrative import generate_narrative
r = score_msme('27AABCU9603R1ZX')
narrative = generate_narrative(r)
print(narrative)
"
```

Expected: 3-paragraph professional credit narrative printed to console

- [ ] **Step 3: Commit narrative generator**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card
git add backend/scoring/narrative.py
git commit -m "feat: GPT-4o AI credit narrative generator"
```

---

## Task 5: FastAPI Backend

**Files:**
- Create: `backend/main.py`

**Interfaces:**
- Produces:
  - `GET /health` → `{ status: "ok" }`
  - `POST /assess` body: `{ gstin: string, loan_amount?: number, loan_type?: string }` → `AssessmentResponse`
  - `GET /profiles` → list of available GSTIN profiles for demo dropdown

- [ ] **Step 1: Write main.py**

Write `backend/main.py`:
```python
import json
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from models import AssessmentRequest, AssessmentResponse
from scoring.engine import score_msme
from scoring.narrative import generate_narrative

load_dotenv()

app = FastAPI(title="MSME Financial Health Card API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://*.vercel.app"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DEMO_PROFILES = {
    "27AABCU9603R1ZX": "Sharma Textiles Pvt Ltd (Small — Strong Profile)",
    "29AALCP5784N1ZK": "Patel Construction Micro (Micro — Weak Profile)",
}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/profiles")
def get_profiles():
    return [{"gstin": k, "label": v} for k, v in DEMO_PROFILES.items()]

@app.post("/assess", response_model=AssessmentResponse)
def assess(request: AssessmentRequest):
    try:
        result = score_msme(request.gstin)
        api_key = os.getenv("OPENAI_API_KEY", "")
        if api_key and api_key != "your_openai_api_key_here":
            result.ai_narrative = generate_narrative(result)
        else:
            result.ai_narrative = (
                f"{result.business_name} demonstrates {result.overall_label.lower()} "
                f"financial health with a score of {result.overall_score}/900. "
                f"{result.recommendation}"
            )
        return AssessmentResponse(success=True, data=result)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        return AssessmentResponse(success=False, error=str(e))
```

- [ ] **Step 2: Run backend and test**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card/backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

In a new terminal:
```bash
curl http://localhost:8000/health
# Expected: {"status":"ok"}

curl http://localhost:8000/profiles
# Expected: list of 2 GSTIN profiles

curl -X POST http://localhost:8000/assess \
  -H "Content-Type: application/json" \
  -d '{"gstin": "27AABCU9603R1ZX"}'
# Expected: full ScoreResult JSON with all 6 dimensions
```

- [ ] **Step 3: Commit backend**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card
git add backend/main.py
git commit -m "feat: FastAPI backend with /assess and /profiles endpoints"
```

---

## Task 6: Frontend — Onboarding Form

**Files:**
- Create: `frontend/app/page.tsx`
- Create: `frontend/lib/api.ts`
- Create: `frontend/components/OnboardingForm.tsx`

**Interfaces:**
- Consumes: `GET /profiles` and `POST /assess` from backend
- Produces: Navigates to `/report/[gstin]` on form submit

- [ ] **Step 1: Write api.ts**

Write `frontend/lib/api.ts`:
```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface DimensionScore {
  name: string;
  score: number;
  max_score: number;
  label: string;
  color: string;
  insights: string[];
}

export interface ScoreResult {
  gstin: string;
  business_name: string;
  msme_type: string;
  overall_score: number;
  overall_label: string;
  dimensions: DimensionScore[];
  recommendation: string;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  loan_eligibility: {
    eligible: boolean;
    max_amount: number;
    suggested_tenure_months: number;
  };
  ai_narrative: string | null;
}

export interface Profile {
  gstin: string;
  label: string;
}

export async function getProfiles(): Promise<Profile[]> {
  const res = await fetch(`${API_URL}/profiles`);
  return res.json();
}

export async function assessMSME(gstin: string, loanAmount?: number): Promise<ScoreResult> {
  const res = await fetch(`${API_URL}/assess`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gstin, loan_amount: loanAmount }),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Assessment failed");
  return data.data;
}
```

- [ ] **Step 2: Write OnboardingForm.tsx**

Write `frontend/components/OnboardingForm.tsx`:
```tsx
"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getProfiles, assessMSME, Profile } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export default function OnboardingForm() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [gstin, setGstin] = useState("");
  const [loanAmount, setLoanAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getProfiles().then(setProfiles).catch(() => setError("Backend not reachable"));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!gstin) return;
    setLoading(true);
    setError("");
    try {
      await assessMSME(gstin, loanAmount ? parseFloat(loanAmount) : undefined);
      router.push(`/report/${gstin}`);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-xl border-0">
      <CardHeader className="bg-gradient-to-r from-blue-900 to-blue-700 text-white rounded-t-lg p-6">
        <CardTitle className="text-2xl font-bold">MSME Financial Health Card</CardTitle>
        <CardDescription className="text-blue-200 mt-1">
          AI-powered alternate data credit assessment
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="gstin" className="text-sm font-semibold text-gray-700">
              Select MSME Profile (GSTIN)
            </Label>
            <Select onValueChange={setGstin} value={gstin}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a business..." />
              </SelectTrigger>
              <SelectContent>
                {profiles.map((p) => (
                  <SelectItem key={p.gstin} value={p.gstin}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="loan" className="text-sm font-semibold text-gray-700">
              Loan Amount (₹) — Optional
            </Label>
            <Input
              id="loan"
              type="number"
              placeholder="e.g. 5000000"
              value={loanAmount}
              onChange={(e) => setLoanAmount(e.target.value)}
            />
          </div>

          {error && (
            <p className="text-red-500 text-sm bg-red-50 p-3 rounded-lg">{error}</p>
          )}

          <Button
            type="submit"
            disabled={!gstin || loading}
            className="w-full bg-blue-800 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Analysing alternate data...
              </span>
            ) : "Generate Health Card"}
          </Button>
        </form>

        <div className="mt-6 grid grid-cols-4 gap-2 text-center">
          {["GST", "UPI", "AA", "EPFO"].map((src) => (
            <div key={src} className="bg-blue-50 rounded-lg p-2">
              <p className="text-xs font-bold text-blue-800">{src}</p>
              <p className="text-xs text-gray-500">Connected</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 3: Write app/page.tsx**

Write `frontend/app/page.tsx`:
```tsx
import OnboardingForm from "@/components/OnboardingForm";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-4">
      <div className="mb-8 text-center">
        <p className="text-blue-300 text-sm font-medium tracking-widest uppercase mb-2">IDBI Bank Hackathon — Track 03</p>
        <h1 className="text-4xl font-extrabold text-white mb-2">The Loan Ranger</h1>
        <p className="text-blue-200 text-sm">Financial Inclusion through Alternate Data Intelligence</p>
      </div>
      <OnboardingForm />
    </main>
  );
}
```

- [ ] **Step 4: Run frontend and verify form loads**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card/frontend
npm run dev
```

Open `http://localhost:3000` — verify:
- Form renders with IDBI blue gradient header
- Dropdown shows two MSME profiles
- "The Loan Ranger" title visible
- 4 data source badges (GST, UPI, AA, EPFO) at bottom

- [ ] **Step 5: Commit onboarding form**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card
git add frontend/app/page.tsx frontend/lib/api.ts frontend/components/OnboardingForm.tsx
git commit -m "feat: onboarding form with GSTIN selector and data source badges"
```

---

## Task 7: Frontend — Financial Health Card Report

**Files:**
- Create: `frontend/app/report/[id]/page.tsx`
- Create: `frontend/components/HealthCard.tsx`
- Create: `frontend/components/ScoreGauge.tsx`
- Create: `frontend/components/ScoreDimension.tsx`
- Create: `frontend/components/AIInsight.tsx`
- Create: `frontend/components/DataSourceBadge.tsx`

**Interfaces:**
- Consumes: `assessMSME(gstin)` → `ScoreResult`
- Produces: Full Health Card page visible at `/report/[gstin]`

- [ ] **Step 1: Write ScoreGauge.tsx**

Write `frontend/components/ScoreGauge.tsx`:
```tsx
"use client";
import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";

interface Props {
  score: number;
  label: string;
  riskLevel: string;
}

const riskColors: Record<string, string> = {
  LOW: "#22c55e",
  MEDIUM: "#f59e0b",
  HIGH: "#ef4444",
};

export default function ScoreGauge({ score, label, riskLevel }: Props) {
  const pct = ((score - 300) / 600) * 100;
  const color = riskColors[riskLevel] || "#3b82f6";
  const data = [{ value: pct }];

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <RadialBarChart
          width={180}
          height={180}
          cx={90}
          cy={90}
          innerRadius={60}
          outerRadius={85}
          barSize={18}
          data={data}
          startAngle={90}
          endAngle={-270}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" cornerRadius={10} fill={color} background={{ fill: "#1e3a5f" }} />
        </RadialBarChart>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold text-white">{score}</span>
          <span className="text-xs text-gray-300">out of 900</span>
        </div>
      </div>
      <span
        className="mt-2 px-4 py-1 rounded-full text-sm font-bold"
        style={{ backgroundColor: color + "22", color }}
      >
        {label}
      </span>
    </div>
  );
}
```

- [ ] **Step 2: Write ScoreDimension.tsx**

Write `frontend/components/ScoreDimension.tsx`:
```tsx
import { DimensionScore } from "@/lib/api";

interface Props {
  dimension: DimensionScore;
}

export default function ScoreDimension({ dimension }: Props) {
  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-semibold text-white">{dimension.name}</span>
        <span
          className="text-xs font-bold px-2 py-0.5 rounded-full"
          style={{ backgroundColor: dimension.color + "22", color: dimension.color }}
        >
          {dimension.label}
        </span>
      </div>
      <div className="w-full bg-slate-700 rounded-full h-2 mb-3">
        <div
          className="h-2 rounded-full transition-all duration-700"
          style={{ width: `${dimension.score}%`, backgroundColor: dimension.color }}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-400 mb-2">
        <span>Score</span>
        <span className="font-bold" style={{ color: dimension.color }}>{dimension.score}/100</span>
      </div>
      <ul className="space-y-1">
        {dimension.insights.map((insight, i) => (
          <li key={i} className="text-xs text-gray-400 flex items-start gap-1">
            <span className="mt-0.5" style={{ color: dimension.color }}>•</span>
            {insight}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 3: Write AIInsight.tsx**

Write `frontend/components/AIInsight.tsx`:
```tsx
interface Props {
  narrative: string;
}

export default function AIInsight({ narrative }: Props) {
  return (
    <div className="bg-gradient-to-r from-blue-900/50 to-slate-800 border border-blue-700 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
        <span className="text-blue-300 text-xs font-bold uppercase tracking-widest">AI Credit Analyst</span>
      </div>
      <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-line">{narrative}</p>
    </div>
  );
}
```

- [ ] **Step 4: Write DataSourceBadge.tsx**

Write `frontend/components/DataSourceBadge.tsx`:
```tsx
interface Props {
  source: string;
  status: "verified" | "partial" | "unavailable";
}

const statusConfig = {
  verified: { color: "#22c55e", label: "Verified" },
  partial: { color: "#f59e0b", label: "Partial" },
  unavailable: { color: "#6b7280", label: "N/A" },
};

export default function DataSourceBadge({ source, status }: Props) {
  const cfg = statusConfig[status];
  return (
    <div className="flex items-center gap-2 bg-slate-800 rounded-lg px-3 py-2 border border-slate-700">
      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cfg.color }} />
      <div>
        <p className="text-xs font-bold text-white">{source}</p>
        <p className="text-xs" style={{ color: cfg.color }}>{cfg.label}</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Write HealthCard.tsx**

Write `frontend/components/HealthCard.tsx`:
```tsx
"use client";
import { ScoreResult } from "@/lib/api";
import ScoreGauge from "./ScoreGauge";
import ScoreDimension from "./ScoreDimension";
import AIInsight from "./AIInsight";
import DataSourceBadge from "./DataSourceBadge";

interface Props {
  result: ScoreResult;
}

export default function HealthCard({ result }: Props) {
  return (
    <div className="w-full max-w-2xl space-y-5">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-slate-800 rounded-2xl p-6 border border-blue-800">
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-blue-300 text-xs font-bold uppercase tracking-widest">Financial Health Card</p>
            <h2 className="text-xl font-extrabold text-white mt-1">{result.business_name}</h2>
            <p className="text-gray-400 text-sm mt-0.5">
              {result.msme_type} Enterprise · GSTIN: {result.gstin}
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
            result.risk_level === "LOW" ? "bg-green-900 text-green-300" :
            result.risk_level === "MEDIUM" ? "bg-yellow-900 text-yellow-300" :
            "bg-red-900 text-red-300"
          }`}>
            {result.risk_level} RISK
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <ScoreGauge
            score={result.overall_score}
            label={result.overall_label}
            riskLevel={result.risk_level}
          />
          <div className="flex-1 space-y-3">
            <div className="bg-slate-900/50 rounded-xl p-4">
              <p className="text-xs text-gray-400 mb-1">Loan Eligibility</p>
              {result.loan_eligibility.eligible ? (
                <>
                  <p className="text-green-400 font-bold text-lg">
                    ₹{(result.loan_eligibility.max_amount / 100000).toFixed(1)}L eligible
                  </p>
                  <p className="text-gray-400 text-xs">
                    Tenure: up to {result.loan_eligibility.suggested_tenure_months} months
                  </p>
                </>
              ) : (
                <p className="text-red-400 font-bold">Not eligible at this time</p>
              )}
            </div>
            <p className="text-gray-300 text-sm">{result.recommendation}</p>
          </div>
        </div>
      </div>

      {/* Data Sources */}
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Alternate Data Sources</p>
        <div className="grid grid-cols-4 gap-2">
          <DataSourceBadge source="GST" status="verified" />
          <DataSourceBadge source="UPI" status="verified" />
          <DataSourceBadge source="AA" status="verified" />
          <DataSourceBadge source="EPFO" status="verified" />
        </div>
      </div>

      {/* Score Dimensions */}
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Score Breakdown</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {result.dimensions.map((dim) => (
            <ScoreDimension key={dim.name} dimension={dim} />
          ))}
        </div>
      </div>

      {/* AI Narrative */}
      {result.ai_narrative && (
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Credit Assessment</p>
          <AIInsight narrative={result.ai_narrative} />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Write report page**

Write `frontend/app/report/[id]/page.tsx`:
```tsx
"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { assessMSME, ScoreResult } from "@/lib/api";
import HealthCard from "@/components/HealthCard";
import { Button } from "@/components/ui/button";

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    assessMSME(decodeURIComponent(id))
      .then(setResult)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4 flex flex-col items-center">
      <div className="w-full max-w-2xl mb-6 flex justify-between items-center">
        <Button
          variant="ghost"
          onClick={() => router.push("/")}
          className="text-blue-300 hover:text-white"
        >
          ← New Assessment
        </Button>
        <p className="text-blue-300 text-xs font-bold uppercase tracking-widest">IDBI Bank · Track 03</p>
      </div>

      {loading && (
        <div className="flex flex-col items-center gap-4 mt-20">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-blue-300 text-sm animate-pulse">Aggregating alternate data sources...</p>
          <div className="grid grid-cols-4 gap-3 mt-4">
            {["GST filings", "UPI patterns", "AA data", "EPFO records"].map((s) => (
              <div key={s} className="text-center">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce mx-auto mb-1" />
                <p className="text-xs text-gray-400">{s}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-900/50 border border-red-700 rounded-xl p-6 text-center">
          <p className="text-red-300">{error}</p>
          <Button onClick={() => router.push("/")} className="mt-4">Go Back</Button>
        </div>
      )}

      {result && <HealthCard result={result} />}
    </main>
  );
}
```

- [ ] **Step 7: Test full flow end-to-end**

With both backend (`uvicorn main:app --reload --port 8000`) and frontend (`npm run dev`) running:

1. Open `http://localhost:3000`
2. Select "Sharma Textiles Pvt Ltd" from dropdown
3. Click "Generate Health Card"
4. Verify loading animation shows with 4 data source labels
5. Verify Health Card renders with:
   - Overall score gauge (700+ expected)
   - 6 dimension cards with progress bars
   - Loan eligibility amount
   - AI narrative section
6. Click "← New Assessment" and try "Patel Construction Micro"
7. Verify lower score, different risk level

- [ ] **Step 8: Commit Health Card UI**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card
git add frontend/app/report/ frontend/components/
git commit -m "feat: Financial Health Card UI with score gauge, 6 dimensions, AI narrative"
```

---

## Task 8: Polish & Demo Readiness

**Files:**
- Modify: `frontend/app/layout.tsx`
- Modify: `frontend/app/page.tsx` (add architecture diagram section)

- [ ] **Step 1: Update layout.tsx with metadata**

Write `frontend/app/layout.tsx`:
```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MSME Financial Health Card | The Loan Ranger",
  description: "AI-powered alternate data credit assessment for MSMEs — IDBI Bank Hackathon Track 03",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-slate-900`}>{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Add ecosystem badges to landing page**

Edit `frontend/app/page.tsx` — add below `<OnboardingForm />`:
```tsx
      <div className="mt-8 text-center">
        <p className="text-gray-500 text-xs uppercase tracking-widest mb-3">Ecosystem Integration</p>
        <div className="flex flex-wrap justify-center gap-2">
          {["ULI", "OCEN", "AA Framework", "GST Network", "EPFO", "UPI"].map((badge) => (
            <span key={badge} className="px-3 py-1 bg-slate-800 text-gray-400 text-xs rounded-full border border-slate-700">
              {badge}
            </span>
          ))}
        </div>
      </div>
```

- [ ] **Step 3: Build production frontend**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card/frontend
npm run build
```

Expected: Build completes with no errors

- [ ] **Step 4: Final end-to-end smoke test**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card/frontend
npm start
```

Open `http://localhost:3000` and run through both MSME profiles. Confirm:
- Strong profile (Sharma Textiles): score 700+, green, eligible
- Weak profile (Patel Construction): score 500-600, amber/red, conditionally eligible or ineligible
- Mobile view works (resize browser to 375px width)

- [ ] **Step 5: Final commit**

```bash
cd /Users/sharun.kanojia/Desktop/msme-health-card
git add -A
git commit -m "feat: polish — layout metadata, ecosystem badges, production build verified"
```

---

## Self-Review

**Spec coverage check:**
- ✅ Aggregates alternate data (GST, UPI, AA, EPFO) — Task 2 + 3
- ✅ Multidimensional financial health score (6 dimensions) — Task 3
- ✅ Visualizes strengths and risks — Task 7 (ScoreDimension, ScoreGauge)
- ✅ ULI/OCEN/AA ecosystem integration — shown as badges (Task 8), architecture level only for Round 1
- ✅ Near real-time credit assessment — loading animation + fast API (Task 5 + 7)
- ✅ NTC/NTB angle — covered by Patel Construction (no prior credit) demo profile
- ✅ AI/ML angle — GPT-4o narrative (Task 4), weighted scoring engine (Task 3)
- ✅ Mobile friendly — Tailwind responsive classes throughout Task 6-7

**Placeholder scan:** None found.

**Type consistency:** `ScoreResult`, `DimensionScore`, `AssessmentRequest`, `AssessmentResponse` used consistently across Tasks 3-7. `assessMSME` returns `ScoreResult` consumed by `HealthCard`.
