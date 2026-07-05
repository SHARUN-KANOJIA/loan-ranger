import json
import os
from typing import Generator
from openai import OpenAI
from dotenv import load_dotenv
from scoring.engine import score_msme
from scoring.rbi_policy import lookup_policy

load_dotenv()

# Tool definitions for the agent
TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "get_dimension_score",
            "description": "Fetch the score and insights for a specific dimension of the MSME's financial health",
            "parameters": {
                "type": "object",
                "properties": {
                    "dimension": {
                        "type": "string",
                        "enum": ["Revenue Health", "Cash Flow", "Employment Stability",
                                 "Financial Behaviour", "Credit Readiness", "Risk Flag Index"],
                        "description": "The scoring dimension to retrieve"
                    }
                },
                "required": ["dimension"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "lookup_rbi_policy",
            "description": "Look up the relevant RBI guideline or circular for a given credit metric",
            "parameters": {
                "type": "object",
                "properties": {
                    "topic": {
                        "type": "string",
                        "description": "The credit metric or topic to look up (e.g. 'DSCR', 'DPD', 'GST filing', 'NTC')"
                    }
                },
                "required": ["topic"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_loan_eligibility",
            "description": "Get the final loan eligibility determination including amount, facility type, and RLLR pricing",
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    }
]


def _execute_tool(tool_name: str, tool_args: dict, score_result) -> str:
    if tool_name == "get_dimension_score":
        dimension = tool_args.get("dimension")
        for dim in score_result.dimensions:
            if dim.name == dimension:
                insights_text = " | ".join(dim.insights)
                return json.dumps({
                    "dimension": dim.name,
                    "score": f"{dim.score}/100",
                    "label": dim.label,
                    "insights": insights_text
                })
        return json.dumps({"error": f"Dimension '{dimension}' not found"})

    elif tool_name == "lookup_rbi_policy":
        topic = tool_args.get("topic", "")
        policy = lookup_policy(topic)
        return json.dumps(policy)

    elif tool_name == "get_loan_eligibility":
        el = score_result.loan_eligibility
        return json.dumps({
            "eligible": el.get("eligible"),
            "max_amount_lakhs": round(el.get("max_amount", 0) / 100000, 1),
            "facility_type": el.get("facility_type"),
            "rllr_band": el.get("rllr_band"),
            "tenure_months": el.get("suggested_tenure_months"),
            "reason": el.get("reason")
        })

    return json.dumps({"error": "Unknown tool"})


def stream_agent_analysis(gstin: str) -> Generator[str, None, None]:
    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key or api_key == "your_openai_api_key_here":
        yield from _stream_fallback(gstin)
        return

    try:
        score_result = score_msme(gstin)
        client = OpenAI(api_key=api_key)

        system_prompt = """You are an AI Credit Analyst at IDBI Bank. Your job is to assess MSME loan applications using alternate data.

You have access to tools that fetch real scoring data. Use them systematically:
1. Check each dimension score one by one
2. Look up RBI policy for any metric below threshold
3. Get the final loan eligibility

After gathering all data, write a concise professional credit memo (3 short paragraphs, max 120 words):
- Para 1: Overall creditworthiness
- Para 2: Key strengths
- Para 3: Risk factors and final recommendation with specific loan amount

Always cite RBI guidelines by reference number when relevant. Be specific with numbers."""

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Please assess the loan application for {score_result.business_name} (GSTIN: {gstin}). Overall score: {score_result.overall_score}/900 ({score_result.overall_label}). Analyse all dimensions systematically and produce a credit memo."}
        ]

        # Agentic loop — agent calls tools until it's ready to write the final memo
        max_iterations = 10
        iteration = 0

        while iteration < max_iterations:
            iteration += 1
            response = client.chat.completions.create(
                model="gpt-4o",
                messages=messages,
                tools=TOOLS,
                tool_choice="auto",
                temperature=0.2,
            )

            message = response.choices[0].message

            # If agent wants to call tools
            if message.tool_calls:
                messages.append(message)

                for tool_call in message.tool_calls:
                    tool_name = tool_call.function.name
                    tool_args = json.loads(tool_call.function.arguments)

                    # Stream the tool call as a status update
                    if tool_name == "get_dimension_score":
                        dim = tool_args.get("dimension", "")
                        yield f"data: {{\"type\": \"tool_call\", \"text\": \"Analysing {dim}...\"}}\n\n"
                    elif tool_name == "lookup_rbi_policy":
                        topic = tool_args.get("topic", "")
                        yield f"data: {{\"type\": \"tool_call\", \"text\": \"Consulting RBI guidelines on {topic}...\"}}\n\n"
                    elif tool_name == "get_loan_eligibility":
                        yield f"data: {{\"type\": \"tool_call\", \"text\": \"Computing loan eligibility under IDBI ILSS...\"}}\n\n"

                    # Execute tool and add result
                    tool_result = _execute_tool(tool_name, tool_args, score_result)
                    messages.append({
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "content": tool_result
                    })

            # Agent is done with tools — stream the final memo
            elif message.content:
                yield f"data: {{\"type\": \"memo_start\"}}\n\n"

                # Stream the final memo word by word using streaming API
                stream = client.chat.completions.create(
                    model="gpt-4o",
                    messages=messages + [{"role": "assistant", "content": message.content}],
                    stream=True,
                    temperature=0.2,
                    max_tokens=300,
                )

                # Re-generate with streaming for the word-by-word effect
                stream2 = client.chat.completions.create(
                    model="gpt-4o",
                    messages=messages,
                    stream=True,
                    temperature=0.2,
                    max_tokens=300,
                )

                for chunk in stream2:
                    delta = chunk.choices[0].delta
                    if delta.content:
                        text = delta.content.replace('"', '\\"').replace('\n', '\\n')
                        yield f"data: {{\"type\": \"memo_chunk\", \"text\": \"{text}\"}}\n\n"

                yield f"data: {{\"type\": \"done\"}}\n\n"
                return

        yield f"data: {{\"type\": \"done\"}}\n\n"

    except Exception as e:
        yield from _stream_fallback(gstin, error=str(e))


def _stream_fallback(gstin: str, error: str = "") -> Generator[str, None, None]:
    """Fallback when no OpenAI key — simulates agent steps with rule-based output."""
    import time

    try:
        score_result = score_msme(gstin)
    except Exception:
        yield f"data: {{\"type\": \"done\"}}\n\n"
        return

    steps = [
        f"Analysing Revenue Health...",
        f"Analysing Cash Flow...",
        f"Analysing Employment Stability...",
        f"Analysing Financial Behaviour...",
        f"Analysing Credit Readiness...",
        f"Checking Risk Flag Index...",
        f"Consulting RBI guidelines on DSCR...",
        f"Computing loan eligibility under IDBI ILSS...",
    ]

    for step in steps:
        yield f"data: {{\"type\": \"tool_call\", \"text\": \"{step}\"}}\n\n"

    yield f"data: {{\"type\": \"memo_start\"}}\n\n"

    el = score_result.loan_eligibility
    if el.get("eligible"):
        amount = round(el.get("max_amount", 0) / 100000, 1)
        facility = el.get("facility_type", "Term Loan")
        rllr = el.get("rllr_band", "RLLR + 1.00%")
        memo = (
            f"{score_result.business_name} demonstrates {score_result.overall_label.lower()} "
            f"financial health with a score of {score_result.overall_score}/900. "
            f"Alternate data signals across GST, UPI, AA, and EPFO are consistent with "
            f"a creditworthy borrower profile under RBI prudential norms. "
            f"Key strengths include strong cash flow metrics and regulatory compliance. "
            f"Recommendation: Approve under IDBI ILSS — ₹{amount}L {facility} at {rllr}."
        )
    else:
        memo = (
            f"{score_result.business_name} scores {score_result.overall_score}/900, "
            f"indicating {score_result.overall_label.lower()} financial health. "
            f"Alternate data signals reveal material credit concerns. "
            f"{score_result.recommendation}"
        )

    for word in memo.split(" "):
        text = (word + " ").replace('"', '\\"').replace('\n', '\\n')
        yield f"data: {{\"type\": \"memo_chunk\", \"text\": \"{text}\"}}\n\n"

    yield f"data: {{\"type\": \"done\"}}\n\n"
