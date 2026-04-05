# Aryan-Workshop-SQL Studio — Project Context

> Auto-loaded by Claude Code. Contains full project state for context continuity.

---

## What This Is

A **multi-agent SQL intelligence platform** for a BMS workshop demo. Users ask natural language questions about pharma supply chain data → 3 specialized AI agents (SQL Architect, SQL Optimizer, Data Engineer) generate, optimize, and certify SQL → results are visualized with mock data. Powered by Claude Opus 4.6 via **Amazon Bedrock**.

---

## Owner

**Aryan Rawat** — Data Scientist at Bristol Myers Squibb (Hyderabad, India).
Building this for an internal BMS workshop on Claude Code + Amazon Bedrock.

**Working style:** Autonomous, no redundant questions, push to GitHub after changes.

---

## Architecture

```
User Question
     │
     ▼
 ┌─────────────┐
 │ API Route    │  SSE streaming status events to UI
 │ /api/chat    │
 └──────┬──────┘
        │
   ┌────┴────────────────────────────────────────────┐
   │  Orchestrator (code-based routing, no API call)  │
   │  ├─ Chitchat? → Instant response (no agents)    │
   │  └─ Analytical? → 3-agent pipeline               │
   └────┬────────────────────────────────────────────┘
        │
   ┌────┴────┐
   ▼         │
 SQL         │   Agent 1: Senior Dev — designs initial SQL
 Architect   │
 (Opus)      │
   │         │
   ▼         │
 SQL         │   Agent 2: SQL Expert — reviews, optimizes, improves
 Optimizer   │
 (Opus)      │
   │         │
   ▼         │
 Data        │   Agent 3: Principal DE — validates, certifies
 Engineer    │
 (Opus)      │
   │         │
   ▼         │
 Visualizer  │   Code-based mock data + auto chart type
 (no API)    │
   └─────────┘
```

- **3 Claude API calls per query** via Amazon Bedrock Converse API (sequential pipeline)
- **Agent handoffs**: Each agent receives the previous agent's output as context
- **Per-agent timeout**: 45s timeout with graceful degradation (prevents demo hangs)
- **Chitchat detection**: Greetings/help bypass the pipeline entirely (no API calls)
- **Mock data generation** is code-based — generates pharma-realistic data from column definitions
- **SSE streaming** from API route → real-time pipeline UI with per-agent duration + output
- **Live elapsed timer**: Shows real-time seconds while each agent is processing
- **AbortController** — in-flight requests are cancelled when a new query is sent
- **Multi-turn** — conversation history passed to SQL Architect for context

---

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14.2 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 3.4 |
| Charts | Recharts |
| Icons | Lucide React |
| Fonts | Inter (UI) · JetBrains Mono (code/SQL) |
| AI Model | Claude Opus 4.6 via Amazon Bedrock |
| AI SDK | @aws-sdk/client-bedrock-runtime (Converse API) |
| Auth | AWS credentials (~/.aws/credentials or env vars) |

---

## File Structure

```
src/
├── app/
│   ├── globals.css           # Dark theme, scrollbar (webkit+firefox), per-agent pulse animations
│   ├── layout.tsx            # Fonts (Inter + JetBrains Mono), metadata
│   ├── page.tsx              # Main page — clean layout only (~75 lines)
│   └── api/
│       └── chat/
│           └── route.ts      # SSE endpoint — chitchat detection + 3-agent pipeline + timeouts
├── hooks/
│   └── useAgentPipeline.ts   # Custom hook — all state, SSE parsing, abort logic (~200 lines)
├── components/
│   ├── Header.tsx            # Logo, agent badges, Amazon Bedrock badge
│   ├── ChatPanel.tsx         # Messages (error-styled), example questions, input (1000 char limit)
│   ├── AgentPipeline.tsx     # 5-step pipeline: per-agent pulse, live elapsed timer, duration
│   ├── SQLPanel.tsx          # SQL display with highlighting + copy + approach text
│   ├── OptimizerPanel.tsx    # SQL Optimizer changes list + performance notes
│   ├── CriticPanel.tsx       # Data Engineer review + execution plan + certification
│   ├── ChartPanel.tsx        # Recharts — smart $-prefix, empty data guard, auto chart type
│   ├── SchemaPanel.tsx       # Visual schema cards (read-only) + mock data badge
│   └── QueryHistory.tsx      # Horizontal chips with full-div click targets
└── lib/
    ├── types.ts              # All TypeScript interfaces (AgentStatus, OptimizationResult, etc.)
    ├── schema.ts             # Pharma supply chain DDL (6 tables) + example questions
    └── agents.ts             # 3 agent prompts + smart mock data generator
```

---

## Agent Architecture (3 Specialized Agents)

### Agent 1: SQL Architect (`SQL_ARCHITECT_PROMPT`)
- **Role**: Senior Software Developer
- **Job**: Designs the initial SQL query from natural language
- **Input**: Schema + question + conversation history
- **Output**: `{ query, explanation, approach, columns[] }`
- **Key**: Uses LIMIT (not TOP), correct forecast accuracy formula (1 - MAPE)

### Agent 2: SQL Optimizer (`SQL_OPTIMIZER_PROMPT`)
- **Role**: SQL Expert with 15+ years on billion-row datasets
- **Job**: Reviews, optimizes, and improves the SQL from Agent 1
- **Input**: Schema + question + Agent 1's SQL + explanation
- **Output**: `{ optimized_query, changes_made[], explanation, columns[], performance_notes }`
- **Behavior**: "No changes required" when query is already good

### Agent 3: Data Engineer (`DATA_ENGINEER_PROMPT`)
- **Role**: Principal Data Engineer (quality & governance)
- **Job**: Validates data integrity, schema compliance, pharma business rules
- **Input**: Schema + question + Agent 2's optimized SQL + performance notes
- **Output**: `{ items[], overall: "pass|warning|fail", summary, execution_plan }`

### Orchestrator (code-based, no API call)
- Detects chitchat (greetings, help, thanks) → responds instantly without agents
- Classifies question complexity (standard/moderate/complex)
- Routes analytical questions through the 3-agent pipeline

### Visualizer (code-based, no API call)
- Filters out ID columns (sku_id, product_id, etc.) from charts
- Smart metric detection with word-boundary matching (avoids false positives)
- Auto chart type: time+metric → line, 2 cols ≤6 rows → pie, label+metric → bar
- Smart titles from SQL patterns (TOP/LIMIT → "Top N X by Y")
- Currency prefix ($) only on revenue/sales columns

---

## Key Implementation Details

### Architecture
- **Custom hook pattern**: `useAgentPipeline` hook in `/src/hooks/` separates pipeline logic from UI layout
- **page.tsx is ~75 lines** — pure layout, all orchestration in the hook
- **Per-agent timeout**: 45s via `Promise.race` in `callClaude()` — prevents demo hangs
- **Bedrock Converse API**: Uses `@aws-sdk/client-bedrock-runtime` with `ConverseCommand`
- **No API key in UI**: Credentials from `~/.aws/credentials` (auto-refreshed on each request)

### Error Handling
- **SSE error check**: Separate `!res.ok` and `!res.body` guards (not combined)
- **JSON body validation**: `req.json()` wrapped in try/catch
- **Null guards**: Validates `sqlResult.query` exists before accessing, `changes_made` array guarded
- **Graceful fallbacks**: Optimizer/Engineer JSON parse failures use previous agent's output
- **AbortController**: Cancels in-flight requests, ignores AbortError in catch block
- **Error styling**: Error messages in chat render with red background

### UI/UX
- **Live elapsed timer**: `ElapsedTimer` component shows real-time seconds on running agents
- **Per-agent pulse colors**: purple/blue/amber/emerald/cyan (not all blue)
- **Right panel empty state**: Single centered message instead of 4 placeholder cards
- **Firefox scrollbar**: `scrollbar-width: thin` alongside webkit styles
- **Input limit**: 1000 characters max
- **Query history**: Full-div click target, always-visible delete button
- **Type-safe stream**: Runtime validation before setting state

### Mock Data
- **Schema is read-only**: Visual card view, no editing (prevents data mismatch)
- **ID column filtering**: `isIDColumn()` excludes `*_id` and `ndc_code` from charts
- **Metric detection**: Word-boundary regex avoids false positives (e.g., `forecast_type`)
- **Confidence capped**: `Math.min(1.0, ...)` prevents values > 1.0
- **Smart $ prefix**: Only on revenue/sales columns, not qty/count
- **UUID IDs**: `crypto.randomUUID()` instead of `Date.now()`

---

## Pharma Schema (6 tables)

- **PRODUCTS**: product_id, product_name, brand_name, therapeutic_area, dosage_form, strength, launch_date, status
- **MARKETS**: market_id, market_name, region, currency_code, regulatory_body
- **SKU_MASTER**: sku_id → product_id + market_id, ndc_code, pack_size, units_per_case
- **FORECAST_FACT**: forecast_id → sku_id + calendar_id, forecast_qty, forecast_rev, confidence, forecast_type
- **ACTUALS_FACT**: actual_id → sku_id + calendar_id, actual_qty, actual_rev, channel, data_source
- **CALENDAR**: calendar_id, full_date, year, quarter, month, month_name, fiscal_year, fiscal_quarter

---

## Design System

- **Background**: `navy` (#0a0a1a)
- **Surfaces**: gray-900/50 with gray-800/60 borders
- **Agent colors**: purple (orchestrator), blue (architect), amber (optimizer), emerald (engineer), cyan (visualizer)
- **Per-agent pulse**: pulse-purple, pulse-blue, pulse-amber, pulse-emerald, pulse-cyan
- **Header badges**: 3 colored agent badges + Amazon Bedrock badge (orange)
- **Error messages**: Red-tinted chat bubbles (bg-red-900/30)
- **Status badges**: Colored pills (PASS / WARNING / FAIL / NO CHANGES)
- **Chart values**: $ prefix only for revenue/sales, plain numbers for qty/count

---

## Build & Dev

```bash
npm run dev          # Dev server → http://localhost:3000
npm run build        # Production build (verified: 206 kB, zero errors)
npm run lint         # ESLint
```

### Environment (.env.local — gitignored)
```
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=us.anthropic.claude-opus-4-6-v1
```

---

## Remaining Work / Future Enhancements

- [ ] Real database connection (DuckDB/SQLite for local, Athena/Redshift for AWS)
- [ ] SQL diff view in OptimizerPanel (show before/after changes)
- [ ] Data-driven pipeline definition (array of steps instead of imperative code)
- [ ] Gmail MCP integration for emailing query results
- [ ] Export to CSV/PDF
- [ ] Dark/light theme toggle

---

## Rules

- **Model**: `us.anthropic.claude-opus-4-6-v1` via Bedrock for all agent calls
- **Auth**: AWS credentials only — no API key in UI
- **Pharma accuracy**: Product names, therapeutic areas, channels must be BMS-realistic
- **Schema is read-only**: Editing disabled to prevent mock data mismatch
- **No custom cursor** — known to cause lag
- **Push to GitHub** after changes
- **Update this CLAUDE.md** after any code changes

---

*Last updated: 2026-04-04 — Build: 206 kB first load, zero errors, 3-agent Bedrock pipeline with timeouts, custom hook architecture*
