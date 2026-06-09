# 🧠 SQL Studio — Multi-Agent SQL Intelligence

> Ask a question in plain English → three specialized AI agents collaborate to **generate, optimize, and certify** the SQL → results stream back as charts and tables.

![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=for-the-badge&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Claude](https://img.shields.io/badge/Claude_Opus-via_Bedrock-D97757?style=for-the-badge&logo=anthropic&logoColor=white)
![AWS Bedrock](https://img.shields.io/badge/Amazon_Bedrock-232F3E?style=for-the-badge&logo=amazonaws&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

A multi-agent SQL intelligence platform built for a workshop on **Claude Code + Amazon
Bedrock**. Users ask natural-language questions about a pharma supply-chain dataset; a pipeline
of three specialized Claude agents turns the question into a correct, optimized, and validated
SQL query, then visualizes the result — all streamed live to the UI.

---

## ✨ Highlights

- **3-agent pipeline**, each with a distinct role and system prompt:
  1. **SQL Architect** — designs the initial query from the natural-language question, choosing
     the correct join path through the schema.
  2. **SQL Optimizer** — rewrites for performance and clarity (indexes, join order, predicate
     pushdown) while preserving semantics.
  3. **Data Engineer (Critic)** — validates correctness against the schema, flags risks, and
     certifies the final query.
- **Code-based orchestration** — a lightweight router answers chit-chat instantly and only
  spins up the full agent pipeline for analytical questions (no wasted model calls).
- **Live SSE streaming** — each agent's status and output streams to the UI as it works.
- **Auto-visualization** — every query declares its output columns/types, which drives
  automatic chart selection (via Recharts).
- **Powered by Claude Opus via Amazon Bedrock** (`@aws-sdk/client-bedrock-runtime`).

---

## 🏗️ Architecture

```
User question
     │
     ▼
 /api/chat  ──────────────►  SSE status events to the UI
     │
     ▼
 Orchestrator (code-based routing — no model call)
     ├─ Chit-chat?    → instant reply
     └─ Analytical?   → 3-agent pipeline:
            SQL Architect → SQL Optimizer → Data Engineer (Critic)
                                   │
                                   ▼
                       Validated SQL + columns
                                   │
                                   ▼
                       Charts + table (Recharts)
```

---

## 🛠️ Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 14 (App Router), React 18, TypeScript |
| AI | Claude Opus via **Amazon Bedrock** (`@aws-sdk/client-bedrock-runtime`) |
| UI | Tailwind CSS, lucide-react icons, Recharts |
| Streaming | Server-Sent Events from a Next.js Route Handler |

---

## 🚀 Getting Started

```bash
git clone https://github.com/AryanRawat2001/aryan-workshop-sql-studio.git
cd aryan-workshop-sql-studio
npm install

# Configure AWS Bedrock access
cp .env.local.example .env.local   # then add your AWS credentials / region

npm run dev
```

Open **http://localhost:3000** and ask a question about the pharma supply-chain dataset
(e.g. *"Top 5 products by revenue in Oncology last quarter"*).

> **Note:** results are computed over a mock pharma dataset for demo purposes; the focus is
> the agentic SQL-generation pipeline, not a live warehouse connection.

---

## 📂 Project Structure

```
src/
├── app/
│   ├── api/chat/route.ts     # SSE endpoint + orchestrator
│   ├── page.tsx              # main UI
│   └── globals.css
├── components/               # SchemaPanel, SQLPanel, OptimizerPanel,
│                             # CriticPanel, ChartPanel, ChatPanel, …
├── hooks/useAgentPipeline.ts # client-side pipeline state
└── lib/
    ├── agents.ts             # the 3 agent system prompts
    ├── schema.ts             # pharma supply-chain schema
    └── types.ts
```

---

## 📝 Note

Built as an internal workshop demo on multi-agent systems with Claude Code + Amazon Bedrock.
The pharma schema and data are illustrative.
