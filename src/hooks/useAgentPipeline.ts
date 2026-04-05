"use client";

import { useState, useCallback, useRef } from "react";
import {
  Message,
  SQLResult,
  OptimizationResult,
  CritiqueResult,
  ChartConfig,
  AgentStep,
  AgentStatus,
  SavedQuery,
  StreamEvent,
} from "@/lib/types";

const INITIAL_STEPS: AgentStep[] = [
  { agent: "orchestrator", label: "Orchestrator", status: "idle" },
  { agent: "sql-architect", label: "SQL Architect", status: "idle" },
  { agent: "sql-optimizer", label: "SQL Optimizer", status: "idle" },
  { agent: "data-engineer", label: "Data Engineer", status: "idle" },
  { agent: "visualizer", label: "Visualizer", status: "idle" },
];

export function useAgentPipeline(schema: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sqlResult, setSqlResult] = useState<SQLResult | null>(null);
  const [optimized, setOptimized] = useState<OptimizationResult | null>(null);
  const [critique, setCritique] = useState<CritiqueResult | null>(null);
  const [chart, setChart] = useState<ChartConfig | null>(null);
  const [steps, setSteps] = useState<AgentStep[]>(INITIAL_STEPS);
  const [loading, setLoading] = useState(false);
  const [savedQueries, setSavedQueries] = useState<SavedQuery[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const updateStep = useCallback(
    (agent: string, status: AgentStatus, duration?: number, output?: string) => {
      setSteps((prev) =>
        prev.map((s) =>
          s.agent === agent
            ? { ...s, status, ...(duration != null ? { duration } : {}), ...(output ? { output } : {}) }
            : s
        )
      );
    },
    []
  );

  const handleSend = useCallback(
    async (question: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: question,
      };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);
      setSteps(INITIAL_STEPS);
      setSqlResult(null);
      setOptimized(null);
      setCritique(null);
      setChart(null);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            schema,
            history: [...messages, userMsg],
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
          throw new Error(err.error || `HTTP ${res.status}`);
        }

        if (!res.body) {
          throw new Error("No response body");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;

            let event: StreamEvent;
            try {
              event = JSON.parse(line.slice(6));
            } catch {
              continue;
            }

            if (
              event.step &&
              event.status &&
              event.step !== "complete" &&
              event.step !== "error"
            ) {
              updateStep(
                event.step,
                event.status as AgentStatus,
                event.duration as number | undefined,
                event.output as string | undefined
              );
            }

            if (event.data) {
              const d = event.data;
              if (d.sql && typeof (d.sql as SQLResult).query === "string")
                setSqlResult(d.sql as SQLResult);
              if (d.optimized && typeof (d.optimized as OptimizationResult).optimized_query === "string")
                setOptimized(d.optimized as OptimizationResult);
              if (d.critique && Array.isArray((d.critique as CritiqueResult).items))
                setCritique(d.critique as CritiqueResult);
              if (d.chart)
                setChart(d.chart as ChartConfig);
            }

            if (event.step === "complete" && event.result) {
              const assistantMsg: Message = {
                id: crypto.randomUUID(),
                role: "assistant",
                content: event.result.response || "Query generated successfully.",
              };
              setMessages((prev) => [...prev, assistantMsg]);

              if (event.result.sql) {
                const saved: SavedQuery = {
                  id: crypto.randomUUID(),
                  name: question.slice(0, 35) + (question.length > 35 ? "..." : ""),
                  question,
                  sql: event.result.sql.query,
                  timestamp: Date.now(),
                };
                setSavedQueries((prev) => [saved, ...prev].slice(0, 10));
              }
            }

            if (event.step === "error") {
              throw new Error(
                (event.message as string) || "Agent pipeline failed"
              );
            }
          }
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;

        const errorMsg =
          err instanceof Error ? err.message : "Unknown error occurred";

        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: `Error: ${errorMsg}`,
          },
        ]);

        setSteps((prev) =>
          prev.map((s) =>
            s.status === "running" ? { ...s, status: "error" as const } : s
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [schema, messages, updateStep]
  );

  const loadQuery = useCallback(
    (query: SavedQuery) => {
      handleSend(query.question);
    },
    [handleSend]
  );

  const deleteQuery = useCallback((id: string) => {
    setSavedQueries((prev) => prev.filter((q) => q.id !== id));
  }, []);

  const hasResults = !!(sqlResult || optimized || critique || chart);

  return {
    messages,
    sqlResult,
    optimized,
    critique,
    chart,
    steps,
    loading,
    savedQueries,
    hasResults,
    handleSend,
    loadQuery,
    deleteQuery,
  };
}
