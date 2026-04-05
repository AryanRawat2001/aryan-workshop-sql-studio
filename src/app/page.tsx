"use client";

import { Code2 } from "lucide-react";
import Header from "@/components/Header";
import ChatPanel from "@/components/ChatPanel";
import SQLPanel from "@/components/SQLPanel";
import OptimizerPanel from "@/components/OptimizerPanel";
import CriticPanel from "@/components/CriticPanel";
import ChartPanel from "@/components/ChartPanel";
import SchemaPanel from "@/components/SchemaPanel";
import QueryHistory from "@/components/QueryHistory";
import AgentPipeline from "@/components/AgentPipeline";
import { useAgentPipeline } from "@/hooks/useAgentPipeline";
import { PHARMA_SCHEMA, EXAMPLE_QUESTIONS } from "@/lib/schema";

export default function Home() {
  const {
    messages, sqlResult, optimized, critique, chart,
    steps, loading, savedQueries, hasResults,
    handleSend, loadQuery, deleteQuery,
  } = useAgentPipeline(PHARMA_SCHEMA);

  return (
    <div className="flex flex-col h-screen bg-navy">
      <Header />

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* ── Left Panel: Schema + Pipeline + Chat ── */}
        <div className="w-full lg:w-[340px] xl:w-[420px] 2xl:w-[460px] flex flex-col border-r border-gray-800/60 shrink-0">
          <div className="p-3 space-y-3 border-b border-gray-800/40 overflow-y-auto max-h-[45vh] shrink-0">
            <SchemaPanel schema={PHARMA_SCHEMA} />
            {(loading || steps.some((s) => s.status === "done")) && (
              <AgentPipeline steps={steps} />
            )}
          </div>

          <div className="flex-1 overflow-hidden">
            <ChatPanel
              messages={messages}
              onSend={handleSend}
              loading={loading}
              examples={EXAMPLE_QUESTIONS}
            />
          </div>
        </div>

        {/* ── Right Panel: Results ── */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4">
          {!hasResults && !loading ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Code2 className="w-12 h-12 text-gray-700 mb-3" />
              <p className="text-sm text-gray-500">
                Run a query to see agent results
              </p>
              <p className="text-xs text-gray-600 mt-1">
                3 AI agents will collaborate to generate, optimize, and validate your SQL
              </p>
            </div>
          ) : (
            <>
              <SQLPanel result={sqlResult} />
              <OptimizerPanel result={optimized} />
              <CriticPanel result={critique} />
              <ChartPanel config={chart} />
            </>
          )}
        </div>
      </div>

      <QueryHistory
        queries={savedQueries}
        onLoad={loadQuery}
        onDelete={deleteQuery}
      />
    </div>
  );
}
