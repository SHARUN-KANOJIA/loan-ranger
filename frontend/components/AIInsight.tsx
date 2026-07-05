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
