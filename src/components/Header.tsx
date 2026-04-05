"use client";

import { Sparkles, Cloud } from "lucide-react";

export default function Header() {
  return (
    <header className="flex items-center justify-between px-6 py-3 bg-gray-950/80 backdrop-blur-md border-b border-gray-800/60">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 via-purple-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-tight">
            SQL Studio
          </h1>
          <p className="text-[11px] text-gray-500 -mt-0.5">
            Multi-Agent SQL Intelligence · Claude Opus 4.6
          </p>
        </div>
      </div>

      {/* Agent badges */}
      <div className="hidden md:flex items-center gap-1.5">
        {[
          { label: "Architect", color: "bg-blue-500/15 text-blue-400 border-blue-500/25" },
          { label: "Optimizer", color: "bg-amber-500/15 text-amber-400 border-amber-500/25" },
          { label: "Engineer", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25" },
        ].map((badge) => (
          <span
            key={badge.label}
            className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${badge.color}`}
          >
            {badge.label}
          </span>
        ))}
      </div>

      {/* Bedrock badge */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/20 rounded-lg px-3 py-1.5">
          <Cloud className="w-3.5 h-3.5 text-orange-400" />
          <span className="text-[11px] font-medium text-orange-400">
            Amazon Bedrock
          </span>
        </div>
      </div>
    </header>
  );
}
