// ── Message Types ────────────────────────────────────────────────────

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

// ── SQL & Column Types ───────────────────────────────────────────────

export interface ColumnDef {
  name: string;
  type: "string" | "number" | "date";
}

export interface SQLResult {
  query: string;
  explanation: string;
  columns: ColumnDef[];
  approach?: string;
}

// ── SQL Optimizer Output ─────────────────────────────────────────────

export interface OptimizationResult {
  optimized_query: string;
  changes_made: string[];
  explanation: string;
  columns: ColumnDef[];
  performance_notes: string;
}

// ── Data Engineer / Critic Output ────────────────────────────────────

export interface CritiqueItem {
  type: "success" | "warning" | "error" | "info";
  message: string;
}

export interface CritiqueResult {
  items: CritiqueItem[];
  overall: "pass" | "warning" | "fail";
  summary: string;
  execution_plan?: string;
}

// ── Chart Config ─────────────────────────────────────────────────────

export interface ChartConfig {
  type: "bar" | "line" | "pie" | "table";
  title: string;
  data: Record<string, unknown>[];
  xKey: string;
  yKey: string;
}

// ── Agent Pipeline ───────────────────────────────────────────────────

export type AgentStatus = "idle" | "running" | "done" | "error";

export interface AgentStep {
  agent: string;
  label: string;
  status: AgentStatus;
  duration?: number;
  output?: string;
}

// ── Saved Queries ────────────────────────────────────────────────────

export interface SavedQuery {
  id: string;
  name: string;
  question: string;
  sql: string;
  timestamp: number;
}

// ── Stream Events ────────────────────────────────────────────────────

export interface StreamEvent {
  step: string;
  status?: string;
  data?: Record<string, unknown>;
  result?: {
    sql: SQLResult;
    optimized: OptimizationResult;
    critique: CritiqueResult;
    chart: ChartConfig | null;
    response: string;
  };
  message?: string;
  duration?: number;
  output?: string;
}
