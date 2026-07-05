"use client";

export default function EcosystemDiagram() {
  return (
    <div className="w-full max-w-2xl mx-auto">
      <p className="text-gray-500 text-xs uppercase tracking-widest mb-3 text-center">Ecosystem Architecture</p>
      <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-4 sm:p-6">
        <svg
          viewBox="0 0 720 400"
          className="w-full h-auto"
          aria-label="MSME alternate data ecosystem architecture diagram"
        >
          <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="#4b82f6" />
            </marker>
            <marker id="arrow-green" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="#22c55e" />
            </marker>
            <marker id="arrow-purple" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="#a855f7" />
            </marker>
          </defs>

          {/* ── Row 1: MSME (left) → Consent (centre) ── */}

          {/* MSME box */}
          <rect x="20" y="160" width="110" height="56" rx="10" fill="#1e3a5f" stroke="#3b82f6" strokeWidth="1.5" />
          <text x="75" y="183" textAnchor="middle" fill="#93c5fd" fontSize="12" fontWeight="bold">MSME</text>
          <text x="75" y="199" textAnchor="middle" fill="#64748b" fontSize="9">Business Owner</text>
          <text x="75" y="211" textAnchor="middle" fill="#64748b" fontSize="9">/ Sole Proprietor</text>

          {/* Arrow MSME → Consent */}
          <line x1="130" y1="188" x2="188" y2="188" stroke="#4b82f6" strokeWidth="1.5" markerEnd="url(#arrow)" />
          <text x="159" y="183" textAnchor="middle" fill="#60a5fa" fontSize="8">consent</text>
          <text x="159" y="193" textAnchor="middle" fill="#60a5fa" fontSize="8">request</text>

          {/* AA Consent box */}
          <rect x="190" y="152" width="130" height="72" rx="10" fill="#1e293b" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="5,3" />
          <text x="255" y="174" textAnchor="middle" fill="#a5b4fc" fontSize="11" fontWeight="bold">AA Consent</text>
          <text x="255" y="188" textAnchor="middle" fill="#64748b" fontSize="8">FIP / FIU Flow</text>
          <text x="255" y="200" textAnchor="middle" fill="#64748b" fontSize="8">RBI Master Direction</text>
          <text x="255" y="212" textAnchor="middle" fill="#64748b" fontSize="8">2016 · NBFC-AA</text>

          {/* ── Row 2: Data sources (vertical column) ── */}

          {/* Arrow Consent → data sources (fan out) */}
          {/* GST */}
          <line x1="320" y1="175" x2="378" y2="90" stroke="#4b82f6" strokeWidth="1.2" markerEnd="url(#arrow)" />
          {/* UPI */}
          <line x1="320" y1="183" x2="378" y2="150" stroke="#4b82f6" strokeWidth="1.2" markerEnd="url(#arrow)" />
          {/* AA */}
          <line x1="320" y1="192" x2="378" y2="220" stroke="#4b82f6" strokeWidth="1.2" markerEnd="url(#arrow)" />
          {/* EPFO */}
          <line x1="320" y1="200" x2="378" y2="295" stroke="#4b82f6" strokeWidth="1.2" markerEnd="url(#arrow)" />

          {/* GST Network */}
          <rect x="380" y="62" width="120" height="48" rx="8" fill="#1a2e1a" stroke="#4ade80" strokeWidth="1.5" />
          <text x="440" y="82" textAnchor="middle" fill="#86efac" fontSize="11" fontWeight="bold">GST Network</text>
          <text x="440" y="96" textAnchor="middle" fill="#4ade80" fontSize="8">GSTN · Filing history</text>
          <text x="440" y="106" textAnchor="middle" fill="#4ade80" fontSize="8">Turnover · Compliance</text>

          {/* UPI/NPCI */}
          <rect x="380" y="122" width="120" height="48" rx="8" fill="#1a2a1a" stroke="#4ade80" strokeWidth="1.5" />
          <text x="440" y="142" textAnchor="middle" fill="#86efac" fontSize="11" fontWeight="bold">UPI / NPCI</text>
          <text x="440" y="156" textAnchor="middle" fill="#4ade80" fontSize="8">Cash flow · Inflow/Outflow</text>
          <text x="440" y="166" textAnchor="middle" fill="#4ade80" fontSize="8">Bounce rate · Txn volume</text>

          {/* Account Aggregator */}
          <rect x="380" y="192" width="120" height="48" rx="8" fill="#1a1a2e" stroke="#818cf8" strokeWidth="1.5" />
          <text x="440" y="210" textAnchor="middle" fill="#c4b5fd" fontSize="10" fontWeight="bold">Account Aggregator</text>
          <text x="440" y="224" textAnchor="middle" fill="#818cf8" fontSize="8">Bank statements · DSR</text>
          <text x="440" y="234" textAnchor="middle" fill="#818cf8" fontSize="8">DPD · Credit utilization</text>

          {/* EPFO */}
          <rect x="380" y="262" width="120" height="48" rx="8" fill="#2e1a1a" stroke="#f87171" strokeWidth="1.5" />
          <text x="440" y="282" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="bold">EPFO</text>
          <text x="440" y="296" textAnchor="middle" fill="#f87171" fontSize="8">Workforce · Contributions</text>
          <text x="440" y="306" textAnchor="middle" fill="#f87171" fontSize="8">Employee growth</text>

          {/* ── Centre: Health Card Engine ── */}
          {/* Arrows from data sources → engine */}
          <line x1="500" y1="86"  x2="556" y2="175" stroke="#22c55e" strokeWidth="1.5" markerEnd="url(#arrow-green)" />
          <line x1="500" y1="146" x2="556" y2="183" stroke="#22c55e" strokeWidth="1.5" markerEnd="url(#arrow-green)" />
          <line x1="500" y1="216" x2="556" y2="192" stroke="#22c55e" strokeWidth="1.5" markerEnd="url(#arrow-green)" />
          <line x1="500" y1="286" x2="556" y2="200" stroke="#22c55e" strokeWidth="1.5" markerEnd="url(#arrow-green)" />

          {/* Health Card Engine box */}
          <rect x="558" y="148" width="130" height="80" rx="10" fill="#0f2027" stroke="#22c55e" strokeWidth="2" />
          <text x="623" y="170" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="bold">Health Card</text>
          <text x="623" y="184" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="bold">Engine</text>
          <text x="623" y="200" textAnchor="middle" fill="#64748b" fontSize="8">6-dim scoring</text>
          <text x="623" y="212" textAnchor="middle" fill="#64748b" fontSize="8">300–900 scale</text>
          <text x="623" y="222" textAnchor="middle" fill="#64748b" fontSize="8">DSCR · Vintage gates</text>

          {/* ── Row 3: Score → ULI → OCEN ── */}
          {/* Arrow engine → ULI */}
          <line x1="688" y1="188" x2="688" y2="188" stroke="none" />
          {/* Engine output arrow — right or down? Go down to ULI then OCEN */}
          <line x1="623" y1="228" x2="623" y2="312" stroke="#a855f7" strokeWidth="1.5" markerEnd="url(#arrow-purple)" />

          {/* ULI box */}
          <rect x="558" y="315" width="130" height="52" rx="8" fill="#1e1030" stroke="#a855f7" strokeWidth="1.5" />
          <text x="623" y="335" textAnchor="middle" fill="#d8b4fe" fontSize="11" fontWeight="bold">ULI</text>
          <text x="623" y="349" textAnchor="middle" fill="#a855f7" fontSize="8">Unified Lending Interface</text>
          <text x="623" y="360" textAnchor="middle" fill="#a855f7" fontSize="8">RBI · Credit score API</text>

          {/* Arrow ULI → OCEN */}
          <line x1="558" y1="341" x2="508" y2="341" stroke="#a855f7" strokeWidth="1.5" markerEnd="url(#arrow-purple)" />

          {/* OCEN box */}
          <rect x="380" y="315" width="126" height="52" rx="8" fill="#1e1030" stroke="#c084fc" strokeWidth="1.5" />
          <text x="443" y="335" textAnchor="middle" fill="#e9d5ff" fontSize="11" fontWeight="bold">OCEN</text>
          <text x="443" y="349" textAnchor="middle" fill="#c084fc" fontSize="8">Open Credit Enablement</text>
          <text x="443" y="360" textAnchor="middle" fill="#c084fc" fontSize="8">Network · LSP / LO</text>

          {/* Arrow OCEN → back to MSME (loan offer) */}
          <line x1="380" y1="341" x2="75" y2="341" stroke="#22c55e" strokeWidth="1.5" strokeDasharray="6,3" markerEnd="url(#arrow-green)" />
          <line x1="75" y1="341" x2="75" y2="218" stroke="#22c55e" strokeWidth="1.5" strokeDasharray="6,3" markerEnd="url(#arrow-green)" />
          <text x="228" y="355" textAnchor="middle" fill="#4ade80" fontSize="9">Loan offer · IDBI ILSS</text>

          {/* Labels */}
          <text x="360" y="20" textAnchor="middle" fill="#475569" fontSize="10">Alternate Data Pipeline — RBI Account Aggregator Framework</text>
        </svg>
      </div>
    </div>
  );
}
