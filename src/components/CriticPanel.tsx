"use client";

import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  ShieldCheck,
  Cpu,
} from "lucide-react";
import { CritiqueResult, CritiqueItem } from "@/lib/types";

const ICON_MAP = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
};

const COLOR_MAP = {
  success: "text-emerald-400",
  warning: "text-amber-400",
  error: "text-red-400",
  info: "text-blue-400",
};

const OVERALL_STYLE = {
  pass: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  warning: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  fail: "text-red-400 bg-red-500/10 border-red-500/20",
};

interface CriticPanelProps {
  result: CritiqueResult | null;
}

export default function CriticPanel({ result }: CriticPanelProps) {
  if (!result) {
    return (
      <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 p-8 text-center">
        <ShieldCheck className="w-8 h-8 text-gray-700 mx-auto mb-2" />
        <p className="text-sm text-gray-600">
          Data Engineer certification will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-gray-800/40 border-b border-gray-800/60">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-xs font-medium text-gray-300">
            Data Engineer Review
          </span>
          <span className="text-[10px] text-gray-500">
            Quality Certification
          </span>
        </div>
        <span
          className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${OVERALL_STYLE[result.overall]}`}
        >
          {result.overall}
        </span>
      </div>

      <div className="p-3 space-y-2">
        {result.items.map((item: CritiqueItem, i: number) => {
          const Icon = ICON_MAP[item.type];
          return (
            <div key={i} className="flex gap-2.5 items-start">
              <Icon
                className={`w-4 h-4 mt-0.5 shrink-0 ${COLOR_MAP[item.type]}`}
              />
              <span className="text-sm text-gray-300 leading-relaxed">
                {item.message}
              </span>
            </div>
          );
        })}
      </div>

      {/* Execution Plan */}
      {result.execution_plan && (
        <div className="px-4 py-3 border-t border-gray-800/40">
          <div className="flex items-center gap-1.5 mb-1">
            <Cpu className="w-3 h-3 text-gray-500" />
            <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">
              Execution Plan
            </p>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed font-mono">
            {result.execution_plan}
          </p>
        </div>
      )}

      <div className="px-4 py-3 border-t border-gray-800/40 text-sm text-gray-400">
        {result.summary}
      </div>
    </div>
  );
}
