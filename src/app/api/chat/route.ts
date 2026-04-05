import { NextRequest } from "next/server";
import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";
import {
  SQL_ARCHITECT_PROMPT,
  SQL_OPTIMIZER_PROMPT,
  DATA_ENGINEER_PROMPT,
  generateMockData,
} from "@/lib/agents";

const AWS_REGION = process.env.AWS_REGION || "us-east-1";
const MODEL_ID =
  process.env.BEDROCK_MODEL_ID || "us.anthropic.claude-opus-4-6-v1";

// Bedrock client — picks up credentials from env vars or ~/.aws/credentials
const bedrock = new BedrockRuntimeClient({ region: AWS_REGION });

// ── Call Claude via Bedrock Converse API ───────────────────────────

const AGENT_TIMEOUT_MS = 45_000; // 45s per agent call

async function callClaude(
  system: string,
  userMessage: string
): Promise<{ text: string; duration: number }> {
  const start = Date.now();

  const command = new ConverseCommand({
    modelId: MODEL_ID,
    system: [{ text: system }],
    messages: [
      {
        role: "user",
        content: [{ text: userMessage }],
      },
    ],
    inferenceConfig: {
      maxTokens: 4096,
    },
  });

  // Race against timeout to prevent demo from hanging
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Agent timed out after 45s")), AGENT_TIMEOUT_MS)
  );

  const response = await Promise.race([
    bedrock.send(command),
    timeoutPromise,
  ]);

  const textBlock = response.output?.message?.content?.find(
    (b) => "text" in b
  );
  if (!textBlock || !("text" in textBlock) || !textBlock.text) {
    throw new Error("No text in Bedrock response");
  }

  return { text: textBlock.text, duration: Date.now() - start };
}

// ── JSON Extractor ────────────────────────────────────────────────

function extractJSON(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) return text.slice(start, end + 1);

  return text;
}

// ── Chitchat / greeting detector ──────────────────────────────────

function isChitchat(question: string): boolean {
  const q = question.toLowerCase().trim().replace(/[^a-z\s]/g, "");
  const chitchatPatterns = [
    /^(hi|hey|hello|howdy|sup|yo|hola|namaste|greetings)\s*$/,
    /^(hi|hey|hello|howdy)\s+(there|everyone|buddy|mate|claude)\s*$/,
    /^how\s+are\s+you/,
    /^whats\s+up/,
    /^good\s+(morning|afternoon|evening|night)/,
    /^thanks?\s*$/,
    /^thank\s+you/,
    /^(bye|goodbye|see\s+you|cya)/,
    /^(who|what)\s+are\s+you/,
    /^help\s*$/,
    /^test\s*$/,
  ];
  return chitchatPatterns.some((p) => p.test(q));
}

const CHITCHAT_RESPONSES: Record<string, string> = {
  greeting:
    "Hey! I'm your SQL Studio assistant powered by Claude Opus 4.6. I can help you query pharma supply chain data — ask me things like:\n\n• \"Show total revenue by therapeutic area\"\n• \"Top 5 SKUs by sales volume in the US\"\n• \"Compare actual vs forecast for Oncology\"\n\nWhat would you like to analyze?",
  thanks: "You're welcome! Let me know if you have more data questions.",
  bye: "Goodbye! Come back anytime you need pharma data insights.",
  help: "I turn natural language questions into SQL queries for pharma supply chain data. Try asking about revenue, forecasts, products, markets, or channels. Three AI agents (Architect, Optimizer, Engineer) collaborate to generate and validate the SQL.",
  who: "I'm SQL Studio — a multi-agent SQL intelligence platform. I use 3 specialized AI agents (SQL Architect, SQL Optimizer, Data Engineer) to turn your questions into validated SQL queries against a pharma supply chain database.",
};

function getChitchatResponse(question: string): string {
  const q = question.toLowerCase().trim();
  if (/thank/.test(q)) return CHITCHAT_RESPONSES.thanks;
  if (/bye|goodbye|see\s+you/.test(q)) return CHITCHAT_RESPONSES.bye;
  if (/who|what\s+are\s+you/.test(q)) return CHITCHAT_RESPONSES.who;
  if (/help/.test(q)) return CHITCHAT_RESPONSES.help;
  return CHITCHAT_RESPONSES.greeting;
}

// ── SSE Stream Handler ────────────────────────────────────────────

export async function POST(req: NextRequest) {
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { question, schema, history } = body;

  if (!question || !schema) {
    return Response.json(
      { error: "Question and schema are required." },
      { status: 400 }
    );
  }

  // ── Handle chitchat without calling agents ──────────────────
  if (isChitchat(question)) {
    const response = getChitchatResponse(question);
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        const send = (data: Record<string, unknown>) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
          );
        };
        send({
          step: "complete",
          result: {
            sql: null,
            optimized: null,
            critique: null,
            chart: null,
            response,
          },
        });
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
        );
      };

      try {
        // Build conversation context for multi-turn
        const conversationCtx = (history || [])
          .slice(-10)
          .map(
            (m: { role: string; content: string }) =>
              `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`
          )
          .join("\n");

        const contextBlock = conversationCtx
          ? `Previous conversation:\n${conversationCtx}\n\n`
          : "";

        // ═══════════════════════════════════════════════════════
        // STEP 1: Orchestrator — Analyzing question
        // ═══════════════════════════════════════════════════════
        send({
          step: "orchestrator",
          status: "running",
          output: "Analyzing question complexity and routing to agent pipeline...",
        });

        const questionLower = question.toLowerCase();
        const complexity =
          (questionLower.includes("compare") || questionLower.includes("vs")
            ? 1
            : 0) +
          (questionLower.includes("trend") ||
          questionLower.includes("over time")
            ? 1
            : 0) +
          (questionLower.includes("forecast") &&
          questionLower.includes("actual")
            ? 1
            : 0) +
          (questionLower.includes("top") || questionLower.includes("rank")
            ? 1
            : 0) +
          (questionLower.includes("channel") &&
          questionLower.includes("market")
            ? 1
            : 0);
        const complexityLabel =
          complexity >= 2
            ? "complex"
            : complexity === 1
              ? "moderate"
              : "standard";

        send({
          step: "orchestrator",
          status: "done",
          output: `Question classified as ${complexityLabel} query. Routing: SQL Architect → SQL Optimizer → Data Engineer → Visualizer`,
          duration: 50,
        });

        // ═══════════════════════════════════════════════════════
        // STEP 2: SQL Architect — Generate initial query
        // ═══════════════════════════════════════════════════════
        send({
          step: "sql-architect",
          status: "running",
          output: "Designing SQL query from natural language...",
        });

        const architectResult = await callClaude(
          SQL_ARCHITECT_PROMPT,
          `${contextBlock}Database Schema:\n${schema}\n\nQuestion: ${question}`
        );

        let sqlResult;
        try {
          sqlResult = JSON.parse(extractJSON(architectResult.text));
        } catch {
          throw new Error(
            "SQL Architect failed to generate a valid query. Please rephrase your question."
          );
        }

        if (!sqlResult.query || typeof sqlResult.query !== "string") {
          throw new Error("SQL Architect did not return a query. Please try a more specific question.");
        }

        send({
          step: "sql-architect",
          status: "done",
          data: { sql: sqlResult },
          duration: architectResult.duration,
          output: `Generated ${sqlResult.query.split("\n").length}-line SQL query with ${(sqlResult.columns || []).length} output columns`,
        });

        // ═══════════════════════════════════════════════════════
        // STEP 3: SQL Optimizer — Review & optimize
        // ═══════════════════════════════════════════════════════
        send({
          step: "sql-optimizer",
          status: "running",
          output: "Reviewing query for correctness and performance...",
        });

        const optimizerResult = await callClaude(
          SQL_OPTIMIZER_PROMPT,
          `Database Schema:\n${schema}\n\nOriginal Business Question: ${question}\n\nSQL Query to Review:\n${sqlResult.query}\n\nArchitect's Explanation: ${sqlResult.explanation}`
        );

        let optimizedResult;
        try {
          optimizedResult = JSON.parse(extractJSON(optimizerResult.text));
        } catch {
          optimizedResult = {
            optimized_query: sqlResult.query,
            changes_made: [
              "Optimizer returned non-JSON — using original query",
            ],
            explanation: sqlResult.explanation,
            columns: sqlResult.columns,
            performance_notes: "Unable to parse optimizer output",
          };
        }

        const finalQuery = optimizedResult.optimized_query || sqlResult.query;
        const finalColumns = optimizedResult.columns || sqlResult.columns;

        send({
          step: "sql-optimizer",
          status: "done",
          data: {
            optimized: { ...optimizedResult, optimized_query: finalQuery },
          },
          duration: optimizerResult.duration,
          output: (optimizedResult.changes_made || [])[0]?.toLowerCase().includes("no changes")
            ? "No changes needed — query is well-structured"
            : `${(optimizedResult.changes_made || []).length} optimization(s) applied`,
        });

        // ═══════════════════════════════════════════════════════
        // STEP 4: Data Engineer — Validate & certify
        // ═══════════════════════════════════════════════════════
        send({
          step: "data-engineer",
          status: "running",
          output: "Validating data integrity and pharma business rules...",
        });

        const engineerResult = await callClaude(
          DATA_ENGINEER_PROMPT,
          `Database Schema:\n${schema}\n\nOriginal Business Question: ${question}\n\nFinal Optimized SQL:\n${finalQuery}\n\nOptimizer Notes: ${optimizedResult.performance_notes || "N/A"}`
        );

        let critiqueResult;
        try {
          critiqueResult = JSON.parse(extractJSON(engineerResult.text));
        } catch {
          critiqueResult = {
            items: [
              {
                type: "info" as const,
                message:
                  "Data Engineer returned non-JSON response — review manually.",
              },
            ],
            overall: "warning" as const,
            summary: engineerResult.text.slice(0, 200),
          };
        }

        send({
          step: "data-engineer",
          status: "done",
          data: { critique: critiqueResult },
          duration: engineerResult.duration,
          output: `Certification: ${(critiqueResult.overall || "warning").toUpperCase()} — ${critiqueResult.items?.length || 0} findings`,
        });

        // ═══════════════════════════════════════════════════════
        // STEP 5: Visualizer — Generate mock data + chart
        // ═══════════════════════════════════════════════════════
        send({
          step: "visualizer",
          status: "running",
          output: "Generating visualization from query structure...",
        });

        const vizStart = Date.now();
        const chartResult = generateMockData(finalQuery, finalColumns || []);
        const vizDuration = Date.now() - vizStart;

        send({
          step: "visualizer",
          status: "done",
          data: { chart: chartResult },
          duration: vizDuration,
          output: chartResult
            ? `${chartResult.type.toUpperCase()} chart with ${chartResult.data.length} data points`
            : "No visualization generated",
        });

        // ═══════════════════════════════════════════════════════
        // COMPLETE
        // ═══════════════════════════════════════════════════════
        const finalSqlResult = {
          query: finalQuery,
          explanation: optimizedResult.explanation || sqlResult.explanation,
          columns: finalColumns,
          approach: sqlResult.approach,
        };

        send({
          step: "complete",
          result: {
            sql: finalSqlResult,
            optimized: optimizedResult,
            critique: critiqueResult,
            chart: chartResult,
            response: finalSqlResult.explanation,
          },
        });
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : "Unknown error occurred";
        send({ step: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
