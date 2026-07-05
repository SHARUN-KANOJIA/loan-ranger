"use client";
import { useEffect, useState } from "react";
import { EnrichedProfile } from "@/lib/profiles";

const SOURCES = [
  { key: "gst",  label: "GST Network",       fetching: "Fetching GST filings from GSTN...",       done: "GST data fetched" },
  { key: "upi",  label: "UPI / NPCI",         fetching: "Aggregating UPI transaction patterns...", done: "UPI patterns aggregated" },
  { key: "aa",   label: "Account Aggregator", fetching: "Reading bank statements via AA...",       done: "Bank statements processed" },
  { key: "epfo",        label: "EPFO",               fetching: "Verifying EPFO records...",                done: "EPFO records verified" },
  { key: "electricity", label: "DISCOM / Utility",   fetching: "Fetching electricity consumption data...", done: "Utility data fetched" },
];

interface Props {
  profile: EnrichedProfile | null;
  onComplete: () => void;
}

export default function DataFetchProgress({ profile, onComplete }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => {
        const next = prev + 1;
        if (next > SOURCES.length) {
          clearInterval(interval);
          setTimeout(onComplete, 400);
        }
        return next;
      });
    }, 750);
    return () => clearInterval(interval);
  }, [onComplete]);

  function getSourceStatus(key: string): "present" | "not_applicable" | "absent" {
    if (!profile) return "present";
    if (key === "epfo") return profile.epfo.status;
    if (key === "electricity") return profile.electricity?.status ?? "present";
    return "present";
  }

  function getDoneLabel(key: string): string {
    if (!profile) return SOURCES.find(s => s.key === key)?.done ?? "";
    if (key === "epfo" && !profile.epfo.applicable) return "EPFO — N/A (<20 employees)";
    if (key === "gst" && profile.gst.ntc_flag) return "GST data fetched — NTC flag raised";
    if (key === "aa" && profile.aa.dscr_flag) return `Bank statements processed — DSCR ${profile.aa.dscr} flagged`;
    if (key === "electricity" && profile.electricity && !profile.electricity.consistent_with_turnover) return "Utility data fetched — inconsistent with turnover";
    return SOURCES.find(s => s.key === key)?.done ?? "";
  }

  function getDoneColor(key: string): string {
    if (!profile) return "text-gray-400";
    if (key === "epfo" && !profile.epfo.applicable) return "text-gray-500";
    if (key === "gst" && profile.gst.ntc_flag) return "text-amber-400";
    if (key === "aa" && profile.aa.dscr_flag) return "text-red-400";
    if (key === "electricity" && profile.electricity && !profile.electricity.consistent_with_turnover) return "text-amber-400";
    return "text-gray-400";
  }

  function getDoneIcon(key: string): string {
    if (!profile) return "✓";
    if (key === "epfo" && !profile.epfo.applicable) return "—";
    if (key === "gst" && profile.gst.ntc_flag) return "⚠";
    if (key === "aa" && profile.aa.dscr_flag) return "⚠";
    if (key === "electricity" && profile.electricity && !profile.electricity.consistent_with_turnover) return "⚠";
    return "✓";
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-sm">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-blue-800 border-t-blue-400 rounded-full animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-blue-300 rounded-full animate-spin [animation-direction:reverse]" />
        </div>
      </div>

      <div className="text-center">
        <p className="text-white font-semibold text-sm">Fetching alternate data sources</p>
        <p className="text-gray-500 text-xs mt-1">RBI AA Framework · NPCI · GSTN · EPFO · DISCOM</p>
      </div>

      <div className="w-full bg-slate-900/80 rounded-xl border border-slate-700 p-4 space-y-3">
        {SOURCES.map((src, i) => {
          const status = getSourceStatus(src.key);
          const isDone = i < activeIndex;
          const isActive = i === activeIndex;

          return (
            <div key={src.key} className="flex items-center gap-3">
              {isDone ? (
                <span className={`text-sm shrink-0 w-4 text-center ${getDoneColor(src.key)}`}>
                  {getDoneIcon(src.key)}
                </span>
              ) : isActive ? (
                <div className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin shrink-0" />
              ) : (
                <div className="w-3 h-3 rounded-full border border-slate-600 shrink-0" />
              )}
              <span className={`text-xs flex-1 ${
                isDone ? getDoneColor(src.key) :
                isActive ? "text-blue-200 animate-pulse" :
                "text-slate-600"
              }`}>
                {isDone ? getDoneLabel(src.key) : isActive ? src.fetching : src.label}
              </span>
              {isDone && status === "not_applicable" && (
                <span className="text-xs text-gray-600 bg-slate-800 px-2 py-0.5 rounded-full shrink-0">N/A</span>
              )}
            </div>
          );
        })}

        {activeIndex >= SOURCES.length && (
          <div className="flex items-center gap-3 border-t border-slate-700 pt-3">
            <div className="w-3 h-3 border-2 border-green-400 border-t-transparent rounded-full animate-spin shrink-0" />
            <span className="text-xs text-green-300 animate-pulse">Preparing data view...</span>
          </div>
        )}
      </div>
    </div>
  );
}
