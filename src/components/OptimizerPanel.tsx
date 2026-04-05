"use client";

import { Zap, ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";
import { OptimizationResult } from "@/lib/types";

interface OptimizerPanelProps {
  result: OptimizationResult | null;
}

export default function OptimizerPanel({ result }: OptimizerPanelProps) {
  if (!result) {
    return (
      <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 p-8 text-center">
        <Zap className="w-8 h-8 text-gray-700 mx-auto mb-2" />
        <p className="text-sm text-gray-600">
          SQL optimization results will appear here
        </p>
      </div>
    );
  }

  const noChanges =
    result.changes_made.length === 1 &&
    result.changes_made[0].toLowerCase().includes("no changes");

  return (
    <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-gray-800/40 border-b border-gray-800/60">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-xs font-medium text-gray-300">
            SQL Optimizer
          </span>
          <span className="text-[10px] text-gray-500">SQL Expert Review</span>
        </div>
        <span
          className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
            noChanges
              ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
              : "text-amber-400 bg-amber-500/10 border-amber-500/20"
          }`}
        >
          {noChanges ? "No Changes" : `${result.changes_made.length} Changes`}
        </span>
      </div>

      {/* Changes List */}
      <div className="p-3 space-y-2">
        {result.changes_made.map((change, i) => (
          <div key={i} className="flex gap-2.5 items-start">
            {noChanges ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
            ) : (
              <div className="flex items-center gap-1 mt-0.5 shrink-0">
                <ArrowRight className="w-3 h-3 text-amber-400" />
                <AlertTriangle className="w-3 h-3 text-amber-400" />
              </div>
            )}
            <span className="text-sm text-gray-300 leading-relaxed">
              {change}
            </span>
          </div>
        ))}
      </div>

      {/* Performance Notes */}
      {result.performance_notes && (
        <div className="px-4 py-3 border-t border-gray-800/40">
          <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider mb-1">
            Performance Notes
          </p>
          <p className="text-sm text-gray-400 leading-relaxed">
            {result.performance_notes}
          </p>
        </div>
      )}
    </div>
  );
}
