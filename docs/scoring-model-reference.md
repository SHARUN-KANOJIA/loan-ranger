# MSME Financial Health Card — Scoring Model Reference
# Version 2.0 — Updated with 5 critical fixes

## Overview

**Score Range:** 300–900 (CIBIL-equivalent scale)
**Data Sources:** GST Network, UPI/NPCI, Account Aggregator (AA), EPFO
**6 Dimensions** with weighted scoring aligned to RBI prudential norms

---

## Revenue Health (Weight: 20%)

| Condition | Data Source | Logic |
|---|---|---|
| GST filing consistency | GST Network | Base score — % of months filed |
| Missed filings | GST Network | Soft penalty only: -3pts each (hard penalty is in Risk Flags — no double counting) |
| Late filings | GST Network | Soft penalty: -1pt each |
| Revenue growth trend | GST Network | 3-month moving avg, capped at ±20pts contribution |
| Revenue volatility | GST Network | High monthly variance = up to -15pts |

---

## Cash Flow (Weight: 25% — highest)

| Condition | Data Source | Logic |
|---|---|---|
| DSCR ≥1.5x | UPI | 50pts |
| DSCR 1.25–1.49x | UPI | 40pts |
| DSCR 1.1–1.24x | UPI | 20pts (below RBI threshold) |
| DSCR 1.0–1.09x | UPI | 5pts (near breakeven) |
| DSCR <1.0x | UPI | 0pts (cannot service debt) |
| Consecutive deficit months ≥3 | UPI | -30pts cascading |
| Consecutive deficit months = 2 | UPI | -20pts |
| UPI bounce rate ≤2% | UPI/NPCI | +20pts |
| UPI bounce rate 2–5% | UPI/NPCI | +15pts |
| UPI bounce rate 5–10% | UPI/NPCI | +5pts |
| UPI bounce rate >10% | UPI/NPCI | 0pts |
| Inflow trend (recent vs early 3m) | UPI | ±10pts |

---

## Employment Stability (Weight: 15%)

| Condition | Data Source | Logic |
|---|---|---|
| EPFO consistency ≥95% | EPFO | 50pts |
| EPFO consistency 85–94% | EPFO | 40pts |
| EPFO consistency 75–84% | EPFO | 28pts |
| EPFO consistency 60–74% | EPFO | 15pts |
| EPFO consistency <60% | EPFO | 5pts |
| Consecutive missed contributions | EPFO | -8pts per consecutive miss, max -20pts |
| Workforce growth >10% | EPFO | +20pts |
| Workforce growth 0–10% | EPFO | +10–15pts |
| Workforce decline | EPFO | Penalty proportional to decline |
| Workforce size | EPFO | Up to +10pts (employee_count / 5) |

---

## Financial Behaviour (Weight: 20%)

| Condition | Data Source | Logic |
|---|---|---|
| DPD = 0 | AA | +35pts |
| DPD ≤30 days | AA | +15pts |
| DPD ≤60 days | AA | +5pts |
| DPD >60 days | AA | 0pts (NPA territory) |
| DSR ≤0.4 (or NTC) | AA | +40pts |
| DSR 0.4–0.6 | AA | +30pts |
| DSR 0.6–0.8 | AA | +15pts |
| DSR >0.8 | AA | 0pts (over-leveraged) |
| Overdraft instances | AA | -4pts each |
| Min balance breaches | AA | -3pts each |

---

## Credit Readiness (Weight: 10%)

| Condition | Data Source | Logic |
|---|---|---|
| Business vintage ≥5 years | GST registration date | +40pts |
| Business vintage 3–5 years | GST registration date | +30pts |
| Business vintage 2–3 years | GST registration date | +20pts |
| Business vintage 1–2 years | GST registration date | +10pts |
| Business vintage <1 year | GST registration date | 0pts (auto-disqualified) |
| Clean repayment (DPD=0) | AA | +30pts |
| NTC (no prior loans) | AA | +20pts (neutral — unknown ≠ bad) |
| Overdue repayment | AA | 0pts |
| UPI transactions ≥150/month | UPI | +20pts |
| UPI transactions 80–149/month | UPI | +15pts |
| UPI transactions 30–79/month | UPI | +8pts |
| UPI transactions <30/month | UPI | +3pts |
| Existing clean loan bonus | AA | +5pts |

---

## Risk Flag Index (Weight: 10%)

| Condition | Data Source | Logic |
|---|---|---|
| GST missed ≥3 | GST | Critical: -35pts |
| GST missed 1–2 | GST | Warning: -12pts each |
| GST late >2 | GST | Note: -3pts each |
| DSCR <1.0 | UPI | Critical: -40pts |
| DSCR 1.0–1.24 | UPI | Warning: -15pts |
| Consecutive cash deficits ≥3m | UPI | Critical: -25pts |
| Consecutive cash deficits = 2m | UPI | Warning: -12pts |
| EPFO missed ≥3 | EPFO | Critical: -20pts |
| EPFO missed 1–2 | EPFO | Warning: -6pts each |
| 2+ Critical flags simultaneously | All | Compound: -10pts extra |

---

## DSCR Hard Gate (Critical Fix)

| DSCR | Effect on Overall Score |
|---|---|
| <1.0 | Score capped at 549 (High Risk, ineligible) |
| 1.0–1.24 | Score capped at 649 (Conditional max) |
| ≥1.25 | No cap — full score applies |

> A business that cannot service debt from operations cannot be Creditworthy
> regardless of how good other dimensions look.

---

## Overall Score Formula

```
Score (300-900) = 300 + (weighted_avg / 100) × 600

Weights:
  Cash Flow            25%
  Revenue Health       20%
  Financial Behaviour  20%
  Employment Stability 15%
  Credit Readiness     10%
  Risk Flag Index      10%

DSCR Override:
  DSCR < 1.0  → cap at 549
  DSCR < 1.25 → cap at 649
```

---

## Loan Eligibility

| Score | DSCR | Decision | Max Loan |
|---|---|---|---|
| ≥700 | ≥1.25x | Approved | Monthly surplus × 18 |
| 550–699 | ≥1.25x | Conditional | Monthly surplus × 18 × 0.6 |
| <550 or DSCR <1.0 | Any | Rejected | ₹0 |

---

## Industry Alignment

| Signal | Industry Standard | Our Implementation |
|---|---|---|
| DSCR threshold | ≥1.25x (RBI prudential norm) | Hard gate — caps overall score |
| DPD | #1 signal used by every Indian bank | Primary in Financial Behaviour (+35pts for clean) |
| DSR scale | 4-tier RBI standard | ≤0.4=40pts, ≤0.6=30pts, ≤0.8=15pts, >0.8=0pts |
| Consecutive deficits | 3 in a row = hard red flag | Cascading penalty, not flat count |
| NTC treatment | No history ≠ bad history | NTC gets neutral 20pts, not 0 |
| Double penalty | Avoid penalizing same signal twice | GST miss: soft in Revenue Health, hard only in Risk Flags |
| Business vintage | Most banks require ≥2-3 years | <1 year = 0pts auto-disqualified |
| Bounce rate | Fully calibrated thresholds | 4-tier: ≤2%, 2-5%, 5-10%, >10% |
| Loan sizing | Based on repayment capacity | Monthly surplus × multiplier (not inflow) |
| Weighted scoring | Cash flow weighted highest | 25% weight on Cash Flow |

---

## Demo Profiles (Post Fix)

| Profile | GSTIN | Type | Score | Decision |
|---|---|---|---|---|
| Sharma Textiles Pvt Ltd | 27AABCU9603R1ZX | Small | 649/900 | Conditional — DSCR 1.27x just above threshold |
| Patel Construction Micro | 29AALCP5784N1ZK | Micro | 533/900 | Rejected — DSCR 1.07x below 1.25x threshold |

---

## What Was Fixed (v1 → v2)

| # | Fix | Issue | Resolution |
|---|---|---|---|
| 1 | DSCR Hard Gate | High score with low DSCR could approve bad loans | DSCR caps overall score at 549/649 |
| 2 | DSR Scale | DSR scoring was undefined/vague | 4-tier scale: ≤0.4, ≤0.6, ≤0.8, >0.8 |
| 5 | Business Vintage | <2 years getting 5pts — too lenient | <1 year = 0pts, 5-tier scale |
| 6 | Bounce Rate Gap | 3–9% range was undefined | Fully calibrated 4-tier scale |
| 8 | Double Penalty | GST miss penalized in both Revenue Health and Risk Flags | Revenue Health = soft only, Risk Flags = hard only |

---

## Pitch Answer (if judge asks about scoring validity)

> "Our weights are aligned with RBI prudential norms — DSCR ≥1.25x as hard gate, DPD as primary signal, DSR on a 4-tier scale, cash flow weighted highest at 25%. We also eliminated double-counting by separating soft signals (Revenue Health) from hard flags (Risk Flag Index). In production, these weights would be calibrated on IDBI's historical MSME loan data. The framework is production-ready; the calibration requires real data."
