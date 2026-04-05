"use client";

import { useState, useEffect } from "react";
import {
  Brain,
  Code2,
  Zap,
  ShieldCheck,
  BarChart3,
  Loader2,
  Check,
  Circle,
  AlertCircle,
  ArrowRight,
  Clock,
} from "lucide-react";
import { AgentStep } from "@/lib/types";

// Live elapsed timer for running agents
function ElapsedTimer() {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setElapsed((e) => e + 0.1), 100);
    return () => clearInterval(interval);
  }, []);
  return (
    <span className="text-[10px] text-gray-500 shrink-0 tabular-nums">
      {elapsed.toFixed(1)}s
    </span>
  );
}

const AGENT_META: Record<
  string,
  {
    icon: typeof Brain;
    color: string;
    textColor: string;
    activeColor: string;
    doneColor: string;
    pulseClass: string;
    role: string;
  }
> = {
  orchestrator: {
    icon: Brain,
    color: "text-purple-400",
    textColor: "text-purple-300",
    activeColor: "bg-purple-500/15 border-purple-500/30",
    doneColor: "bg-purple-500/5 border-purple-500/15",
    pulseClass: "pulse-purple",
    role: "Orchestrator",
  },
  "sql-architect": {
    icon: Code2,
    color: "text-blue-400",
    textColor: "text-blue-300",
    activeColor: "bg-blue-500/15 border-blue-500/30",
    doneColor: "bg-blue-500/5 border-blue-500/15",
    pulseClass: "pulse-blue",
    role: "Senior Dev",
  },
  "sql-optimizer": {
    icon: Zap,
    color: "text-amber-400",
    textColor: "text-amber-300",
    activeColor: "bg-amber-500/15 border-amber-500/30",
    doneColor: "bg-amber-500/5 border-amber-500/15",
    pulseClass: "pulse-amber",
    role: "SQL Expert",
  },
  "data-engineer": {
    icon: ShieldCheck,
    color: "text-emerald-400",
    textColor: "text-emerald-300",
    activeColor: "bg-emerald-500/15 border-emerald-500/30",
    doneColor: "bg-emerald-500/5 border-emerald-500/15",
    pulseClass: "pulse-emerald",
    role: "Data Engineer",
  },
  visualizer: {
    icon: BarChart3,
    color: "text-cyan-400",
    textColor: "text-cyan-300",
    activeColor: "bg-cyan-500/15 border-cyan-500/30",
    doneColor: "bg-cyan-500/5 border-cyan-500/15",
    pulseClass: "pulse-cyan",
    role: "Visualizer",
  },
};

interface AgentPipelineProps {
  steps: AgentStep[];
}

export default function AgentPipeline({ steps }: AgentPipelineProps) {
  const activeIndex = steps.findIndex((s) => s.status === "running");
  const totalDuration = steps.reduce((acc, s) => acc + (s.duration || 0), 0);

  return (
    <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-gray-800/30 border-b border-gray-800/40">
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
          Agent Pipeline
        </p>
        {totalDuration > 0 && (
          <div className="flex items-center gap-1 text-[10px] text-gray-500">
            <Clock className="w-3 h-3" />
            {(totalDuration / 1000).toFixed(1)}s
          </div>
        )}
      </div>

      {/* Pipeline Steps */}
      <div className="p-2.5 space-y-1">
        {steps.map((step, index) => {
          const meta = AGENT_META[step.agent] || AGENT_META.orchestrator;
          const Icon = meta.icon;
          const isActive = step.status === "running";
          const isDone = step.status === "done";
          const isError = step.status === "error";
          const isPast = isDone || isError;

          return (
            <div key={step.agent}>
              {/* Connector arrow */}
              {index > 0 && (isPast || isActive || activeIndex > index) && (
                <div className="flex justify-center py-0.5">
                  <ArrowRight className="w-3 h-3 text-gray-700 rotate-90" />
                </div>
              )}

              <div
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg border transition-all duration-300 ${
                  isActive
                    ? `${meta.activeColor} ${meta.pulseClass}`
                    : isDone
                      ? meta.doneColor
                      : isError
                        ? "bg-red-500/10 border-red-500/20"
                        : "bg-transparent border-transparent"
                }`}
              >
                {/* Status Icon */}
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
                  {isActive ? (
                    <Loader2 className={`w-4 h-4 ${meta.color} animate-spin`} />
                  ) : isDone ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : isError ? (
                    <AlertCircle className="w-4 h-4 text-red-400" />
                  ) : (
                    <Circle className="w-3 h-3 text-gray-700" />
                  )}
                </div>

                {/* Agent Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon className={`w-3.5 h-3.5 ${isActive || isDone ? meta.color : "text-gray-600"}`} />
                    <span
                      className={`text-xs font-semibold ${
                        isActive
                          ? meta.textColor
                          : isDone
                            ? "text-gray-300"
                            : isError
                              ? "text-red-400"
                              : "text-gray-600"
                      }`}
                    >
                      {step.label}
                    </span>
                    <span className={`text-[10px] ${isActive || isDone ? "text-gray-500" : "text-gray-700"}`}>
                      {meta.role}
                    </span>
                  </div>

                  {/* Output text */}
                  {step.output && (isActive || isDone || isError) && (
                    <p className="text-[10px] text-gray-500 mt-0.5 truncate">
                      {step.output}
                    </p>
                  )}
                </div>

                {/* Duration — live timer when running, final duration when done */}
                {isActive && <ElapsedTimer />}
                {isDone && step.duration != null && step.duration > 0 && (
                  <span className="text-[10px] text-gray-600 shrink-0 tabular-nums">
                    {step.duration >= 1000
                      ? `${(step.duration / 1000).toFixed(1)}s`
                      : `${step.duration}ms`}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
