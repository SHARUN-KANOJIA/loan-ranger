"use client";
import { useEffect, useState, useRef } from "react";

interface Props {
  gstin: string;
  onComplete: () => void;
}

interface Step {
  text: string;
  done: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function AgentAnalysis({ gstin, onComplete }: Props) {
  const [steps, setSteps] = useState<Step[]>([]);
  const [memo, setMemo] = useState("");
  const [memoStarted, setMemoStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const memoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const evtSource = new EventSource(
      `${API_URL}/assess/stream/${encodeURIComponent(gstin)}`
    );

    evtSource.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);

        if (data.type === "tool_call") {
          setSteps((prev) => {
            // Mark previous step done, add new one
            const updated = prev.map((s, i) =>
              i === prev.length - 1 ? { ...s, done: true } : s
            );
            return [...updated, { text: data.text, done: false }];
          });
        } else if (data.type === "memo_start") {
          setMemoStarted(true);
          setSteps((prev) =>
            prev.map((s) => ({ ...s, done: true }))
          );
        } else if (data.type === "memo_chunk") {
          setMemo((prev) => prev + data.text);
          if (memoRef.current) {
            memoRef.current.scrollTop = memoRef.current.scrollHeight;
          }
        } else if (data.type === "done") {
          setFinished(true);
          evtSource.close();
          setTimeout(onComplete, 800);
        }
      } catch {}
    };

    evtSource.onerror = () => {
      evtSource.close();
      setFinished(true);
      setTimeout(onComplete, 400);
    };

    return () => evtSource.close();
  }, [gstin, onComplete]);

  return (
    <div className="w-full max-w-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className={`w-2.5 h-2.5 rounded-full ${finished ? "bg-green-400" : "bg-blue-400 animate-pulse"}`} />
        <p className="text-blue-300 text-sm font-bold uppercase tracking-widest">
          AI Credit Analyst
        </p>
        <span className="text-xs text-gray-500">
          {finished ? "Assessment complete" : "Analysing..."}
        </span>
      </div>

      {/* Tool call steps */}
      <div className="bg-slate-900/80 rounded-xl border border-slate-700 p-4 space-y-2 font-mono text-xs">
        {steps.map((step, i) => (
          <div key={i} className="flex items-start gap-2">
            {step.done ? (
              <span className="text-green-400 mt-0.5 shrink-0">✓</span>
            ) : (
              <span className="text-blue-400 animate-pulse mt-0.5 shrink-0">›</span>
            )}
            <span className={step.done ? "text-gray-400" : "text-blue-200"}>
              {step.text}
            </span>
          </div>
        ))}
        {!memoStarted && !finished && (
          <div className="flex items-center gap-2 text-gray-600">
            <span className="animate-pulse">_</span>
          </div>
        )}
      </div>

      {/* Streaming memo */}
      {memoStarted && (
        <div
          ref={memoRef}
          className="bg-gradient-to-br from-blue-950/60 to-slate-900/60 rounded-xl border border-blue-800/50 p-5"
        >
          <p className="text-xs text-blue-400 font-bold uppercase tracking-widest mb-3">
            Credit Assessment Memo
          </p>
          <p className="text-gray-200 text-sm leading-relaxed">
            {memo}
            {!finished && (
              <span className="inline-block w-0.5 h-4 bg-blue-400 animate-pulse ml-0.5 align-middle" />
            )}
          </p>
        </div>
      )}
    </div>
  );
}
