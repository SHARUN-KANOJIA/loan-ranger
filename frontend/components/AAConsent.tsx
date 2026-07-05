"use client";
import { useEffect, useState } from "react";

interface Props {
  mobileLast4: string;
  onConsented: () => void;
}

const STEPS = [
  { delay: 0,    text: "Sending consent request to +91 ****" },
  { delay: 1200, text: "AA Framework notifying data providers..." },
  { delay: 2400, text: "GST Network — consent received ✓" },
  { delay: 3000, text: "NPCI UPI — consent received ✓" },
  { delay: 3600, text: "Account Aggregator — consent received ✓" },
  { delay: 4200, text: "EPFO — consent received ✓" },
  { delay: 5000, text: "Aggregating alternate data..." },
];

export default function AAConsent({ mobileLast4, onConsented }: Props) {
  const [visibleSteps, setVisibleSteps] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    STEPS.forEach(({ delay, text }) => {
      const t = setTimeout(() => {
        const msg = text.replace("****", `****${mobileLast4}`);
        setVisibleSteps((prev) => [...prev, msg]);
      }, delay);
      timers.push(t);
    });

    // After last step, proceed
    const done = setTimeout(() => {
      setDone(true);
      setTimeout(onConsented, 600);
    }, 5800);
    timers.push(done);

    return () => timers.forEach(clearTimeout);
  }, [mobileLast4, onConsented]);

  return (
    <div className="w-full max-w-md mx-auto mt-10 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-16 h-16 mx-auto bg-blue-900 rounded-full flex items-center justify-center">
          <svg className="w-8 h-8 text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <h2 className="text-white font-bold text-xl">Account Aggregator Consent</h2>
        <p className="text-gray-400 text-sm">
          Securely fetching your financial data via RBI's AA Framework
        </p>
      </div>

      {/* Steps */}
      <div className="bg-slate-900/80 rounded-xl border border-slate-700 p-5 space-y-3 font-mono text-sm min-h-[200px]">
        {visibleSteps.map((step, i) => (
          <div key={i} className="flex items-center gap-3 animate-in fade-in slide-in-from-left-2 duration-300">
            <span className="text-green-400 shrink-0">✓</span>
            <span className="text-gray-300">{step}</span>
          </div>
        ))}
        {!done && (
          <div className="flex items-center gap-2 text-gray-600">
            <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" />
            <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:150ms]" />
            <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:300ms]" />
          </div>
        )}
      </div>

      {/* RBI badge */}
      <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
        Consent-based data sharing under RBI Master Direction 2016 · End-to-end encrypted
      </div>
    </div>
  );
}
