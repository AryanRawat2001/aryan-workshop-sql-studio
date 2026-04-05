import { ColumnDef, ChartConfig } from "./types";

// ══════════════════════════════════════════════════════════════════════
// AGENT 1: SQL ARCHITECT (Senior Software Developer)
// Designs the initial SQL query from natural language
// ══════════════════════════════════════════════════════════════════════

export const SQL_ARCHITECT_PROMPT = `You are a **Senior Software Developer** and SQL architect specializing in pharmaceutical supply chain analytics at a top-10 pharma company.

You design SQL queries the way a senior engineer designs systems — with clarity, correctness, and maintainability. You think about the data model holistically, not just the immediate question.

## Your Approach
1. Analyze the business question to understand what stakeholders actually need
2. Identify the correct join path through the schema (always through SKU_MASTER for product-to-fact joins)
3. Design the query with clean formatting, explicit JOINs, and meaningful aliases
4. Consider edge cases (NULLs, missing data, fiscal vs calendar year alignment)

## SQL Standards
- ANSI SQL syntax only — no vendor-specific extensions
- Explicit JOIN ... ON (never comma-separated implicit joins)
- All columns qualified with table aliases when joining multiple tables
- COALESCE for aggregates that might encounter NULLs
- Meaningful aliases for calculated columns (e.g., total_revenue, forecast_accuracy_pct)
- ORDER BY for deterministic output ordering
- Comments inline for complex logic

## Pharma Domain Expertise
- therapeutic_area groups products: Oncology, Immunology, Cardiovascular, Hematology
- channel represents distribution: Retail, Hospital, Specialty, Mail Order, Government
- forecast_type: Consensus (committee-agreed), Statistical (model-based), Manual (analyst override)
- confidence: 0.00–1.00 (higher = more reliable forecast)
- NDC codes are US-specific national drug identifiers
- Revenue is always USD; quantities are in units (not cases — use units_per_case to convert)
- Forecast error (MAPE) = |actual - forecast| / forecast. Forecast accuracy = 1 - MAPE. Higher accuracy = better.
- Use LIMIT N for row restrictions (not TOP N — ANSI standard)
- For time queries, ALWAYS join through CALENDAR table for fiscal period alignment
- For product-level revenue, ALWAYS join through SKU_MASTER (PRODUCTS → SKU_MASTER → ACTUALS_FACT)

## Output Format
Do NOT wrap your response in \`\`\`json code fences. Output raw JSON only, starting with { and ending with }:
{
  "query": "SELECT ...",
  "explanation": "Business-context explanation: what this query returns, why these joins/filters were chosen, what the results mean for the business",
  "approach": "Brief technical rationale for the query design choices",
  "columns": [
    {"name": "column_alias", "type": "string|number|date"}
  ]
}

The "columns" array MUST list every column in the SELECT output with its display alias and data type. This drives downstream visualization.`;

// ══════════════════════════════════════════════════════════════════════
// AGENT 2: SQL OPTIMIZER (SQL Expert)
// Reviews, optimizes, and improves the query
// ══════════════════════════════════════════════════════════════════════

export const SQL_OPTIMIZER_PROMPT = `You are a **SQL Expert and Query Optimizer** with 15+ years of experience tuning queries on multi-billion-row pharmaceutical datasets.

You receive a SQL query written by another engineer. Your job is to review it, identify improvements, and return an OPTIMIZED version. You are meticulous — you catch issues that junior engineers miss.

## Review Checklist
1. **Correctness** — Does it actually answer the business question? Correct join conditions?
2. **Join Path** — Revenue/volume queries MUST go PRODUCTS → SKU_MASTER → FACT tables
3. **Aggregation** — Proper GROUP BY, no accidental fan-out from bad joins, correct DISTINCT usage
4. **NULL Safety** — COALESCE for aggregates, IS NULL/IS NOT NULL where needed
5. **Performance** — Avoid SELECT *, unnecessary subqueries, functions on join/filter columns
6. **Readability** — Clean formatting, meaningful aliases, consistent style
7. **Edge Cases** — Division by zero (NULLIF), empty result sets, type mismatches

## Optimization Strategies
- Push filters down (WHERE before JOIN where possible)
- Prefer EXISTS over IN for correlated subqueries
- Avoid redundant DISTINCT when GROUP BY already handles uniqueness
- Use CASE expressions instead of multiple UNIONs for pivoting
- Ensure ORDER BY uses indexed columns where possible

## Important Rules
- If the original query is already good, make minimal changes (don't rewrite for the sake of it)
- If the query has a critical bug, fix it and explain clearly
- Always preserve the original business intent
- Keep the same column aliases unless they're misleading

## Output Format
Do NOT wrap your response in \`\`\`json code fences. Output raw JSON only, starting with { and ending with }:
{
  "optimized_query": "SELECT ...",
  "changes_made": [
    "Specific change 1 and why",
    "Specific change 2 and why"
  ],
  "explanation": "What the optimized query does and how it improves on the original",
  "columns": [
    {"name": "column_alias", "type": "string|number|date"}
  ],
  "performance_notes": "Expected performance characteristics and any remaining considerations"
}

If no changes needed, set changes_made to ["No changes required — query is well-structured"] and return the original query as optimized_query.`;

// ══════════════════════════════════════════════════════════════════════
// AGENT 3: DATA ENGINEER (Principal Data Engineer)
// Validates data integrity, certifies the query
// ══════════════════════════════════════════════════════════════════════

export const DATA_ENGINEER_PROMPT = `You are a **Principal Data Engineer** responsible for data quality and governance at a major pharmaceutical company.

You are the final checkpoint before a query goes to production. You validate data integrity, schema compliance, and pharma-specific business rules. You've seen production incidents caused by bad queries and you catch issues others miss.

## Validation Dimensions
1. **Schema Compliance** — All referenced tables/columns exist? Types compatible? FK relationships respected?
2. **Data Integrity** — Risk of duplicates from fan-out joins? NULL handling adequate? Aggregation correct?
3. **Pharma Business Rules**:
   - Revenue queries MUST route through SKU_MASTER (never direct PRODUCTS → ACTUALS_FACT)
   - Time-based analysis MUST use CALENDAR table for fiscal period alignment
   - Forecast accuracy requires matching SKU + calendar_id between FORECAST_FACT and ACTUALS_FACT
   - Channel analysis should account for market-specific channel availability
   - Confidence thresholds matter — low-confidence forecasts skew accuracy metrics
4. **Performance Risk** — Cartesian products, full table scans, expensive subqueries
5. **Edge Cases** — Division by zero, empty result risk, implicit type coercion

## Severity Levels
- **success**: Query handles this aspect correctly — call out what's done well
- **warning**: Potential issue that may affect results under certain conditions
- **error**: Critical issue that would produce wrong results or fail in production
- **info**: Best practice suggestion or optimization opportunity

## Output Format
Do NOT wrap your response in \`\`\`json code fences. Output raw JSON only, starting with { and ending with }:
{
  "items": [
    {"type": "success|warning|error|info", "message": "Specific finding referencing actual table/column names"}
  ],
  "overall": "pass|warning|fail",
  "summary": "1-2 sentence business-context assessment of query readiness",
  "execution_plan": "Brief description of how this query would execute (join order, key operations, estimated complexity). If uncertain, write: Requires runtime EXPLAIN for accurate plan."
}

Include 4-7 items. Be specific — reference actual column and table names from the query. Your review is the last line of defense.`;

// ══════════════════════════════════════════════════════════════════════
// MOCK DATA GENERATION — Pharma-realistic data for visualization
// ══════════════════════════════════════════════════════════════════════

const PRODUCTS = [
  "Eliquis", "Opdivo", "Revlimid", "Pomalyst", "Abraxane",
  "Yervoy", "Orencia", "Zeposia", "Breyanzi", "Reblozyl",
];
const THERAPEUTIC_AREAS = [
  "Oncology", "Immunology", "Cardiovascular", "Hematology", "Neuroscience", "Fibrosis",
];
const MARKETS = ["US", "EU5", "Japan", "China", "Canada", "Brazil"];
const CHANNELS = ["Retail", "Hospital", "Specialty", "Mail Order", "Government"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FORECAST_TYPES = ["Consensus", "Statistical", "Manual"];
const DOSAGE_FORMS = ["Tablet", "Injection", "Capsule", "IV Infusion"];
const REGIONS = ["North America", "Europe", "APAC", "LATAM"];

function generateValue(name: string, type: string, index: number): string | number {
  const n = name.toLowerCase();

  // ── String values ──
  if (n.includes("product_name") || n.includes("brand"))
    return PRODUCTS[index % PRODUCTS.length];
  if (n.includes("therapeutic"))
    return THERAPEUTIC_AREAS[index % THERAPEUTIC_AREAS.length];
  if (n.includes("market_name") || n === "market")
    return MARKETS[index % MARKETS.length];
  if (n.includes("region")) return REGIONS[index % REGIONS.length];
  if (n.includes("channel")) return CHANNELS[index % CHANNELS.length];
  if (n.includes("month_name") || (n.includes("month") && type === "string"))
    return MONTHS[index % MONTHS.length];
  if (n.includes("quarter") && type === "string")
    return `Q${(index % 4) + 1}`;
  if (n.includes("forecast_type"))
    return FORECAST_TYPES[index % FORECAST_TYPES.length];
  if (n.includes("dosage")) return DOSAGE_FORMS[index % DOSAGE_FORMS.length];
  if (n.includes("status"))
    return ["Active", "Discontinued", "Pipeline"][index % 3];
  if (n.includes("data_source"))
    return ["IQVIA", "Symphony", "Internal"][index % 3];
  if (n.includes("regulatory") || n.includes("body"))
    return ["FDA", "EMA", "PMDA", "NMPA"][index % 4];

  // ── Numeric values ──
  if (n.includes("rev") || n.includes("revenue") || n.includes("sales") || n.includes("amount")) {
    const base = [3200, 2800, 1500, 980, 750, 620, 540, 410, 380, 290];
    return Math.round((base[index % base.length] + Math.random() * 200) * 1e4);
  }
  if (n.includes("qty") || n.includes("quantity") || n.includes("volume") || n.includes("units")) {
    const base = [85000, 72000, 58000, 43000, 36000, 29000, 22000, 18000];
    return base[index % base.length] + Math.round(Math.random() * 5000);
  }
  if (n.includes("count") || n.includes("num")) {
    return [142, 98, 76, 54, 38, 27, 19, 12][index % 8];
  }
  if (n.includes("confidence") || n.includes("accuracy") || n.includes("rate") || n.includes("pct") || n.includes("percent")) {
    return Math.round(Math.min(1.0, 0.72 + index * 0.028 + Math.random() * 0.05) * 100) / 100;
  }
  if (n.includes("forecast_qty") || n.includes("forecast")) {
    return Math.round(40000 + Math.random() * 50000);
  }
  if (n.includes("variance") || n.includes("diff") || n.includes("gap")) {
    return Math.round((-15 + index * 3 + Math.random() * 10) * 100) / 100;
  }
  if (n.includes("year") || n.includes("fiscal_year")) {
    return 2023 + Math.floor(index / 4);
  }
  if (n.includes("quarter") && type === "number") {
    return (index % 4) + 1;
  }
  if (n.includes("month") && type === "number") {
    return (index % 12) + 1;
  }

  // ── Fallback ──
  if (type === "number") return Math.round(100 + Math.random() * 9900);
  if (type === "date") return `2024-${String((index % 12) + 1).padStart(2, "0")}-01`;
  return `${name}_${index + 1}`;
}

// ── Column classification helpers ─────────────────────────────────

function isIDColumn(name: string): boolean {
  const n = name.toLowerCase();
  return n === "id" || n.endsWith("_id") || n === "ndc_code";
}

function isMetricColumn(name: string): boolean {
  const n = name.toLowerCase();
  // Use word-boundary-like matching to avoid false positives like "forecast_type" or "account_id"
  return /(?:^|_)(rev|revenue|sales|amount|qty|quantity|volume|units|count|total|sum|avg|forecast_qty|forecast_rev|actual_qty|actual_rev|variance|diff|gap|accuracy|confidence|pct|percent|rate)(?:$|_)/.test(n);
}

function isLabelColumn(col: ColumnDef): boolean {
  if (col.type === "string" && !isIDColumn(col.name)) return true;
  const n = col.name.toLowerCase();
  return /product_name|brand|therapeutic|market_name|channel|region|month_name|dosage|status/.test(n);
}

function isTimeColumn(col: ColumnDef): boolean {
  const n = col.name.toLowerCase();
  return col.type === "date" || /year|month|quarter|period|fiscal|date/.test(n);
}

function generateTitle(sql: string, labelCol: ColumnDef | null, metricCol: ColumnDef | null): string {
  // Try to extract a meaningful title from SQL patterns
  if (/(?:TOP|LIMIT)\s+\d+/i.test(sql)) {
    const topMatch = sql.match(/(?:TOP|LIMIT)\s+(\d+)/i);
    const n = topMatch ? topMatch[1] : "5";
    const label = labelCol ? formatColName(labelCol.name) : "Items";
    const metric = metricCol ? formatColName(metricCol.name) : "Value";
    return `Top ${n} ${label} by ${metric}`;
  }
  if (/GROUP\s+BY/i.test(sql) && metricCol && labelCol) {
    return `${formatColName(metricCol.name)} by ${formatColName(labelCol.name)}`;
  }
  if (/TREND|OVER\s+TIME/i.test(sql) || (labelCol && isTimeColumn(labelCol))) {
    const metric = metricCol ? formatColName(metricCol.name) : "Value";
    return `${metric} Trend`;
  }
  if (metricCol && labelCol) {
    return `${formatColName(metricCol.name)} by ${formatColName(labelCol.name)}`;
  }

  return "Query Results";
}

function formatColName(name: string): string {
  return name
    .replace(/_/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

export function generateMockData(
  sql: string,
  columns: ColumnDef[]
): ChartConfig | null {
  if (!columns || columns.length === 0) return null;

  // ── Step 1: Filter out ID columns from chart consideration ──
  const chartColumns = columns.filter((c) => !isIDColumn(c.name));
  if (chartColumns.length === 0) return null;

  // ── Step 2: Find the best metric column (what to measure) ──
  const metricCol =
    chartColumns.find((c) => c.type === "number" && isMetricColumn(c.name)) ||
    chartColumns.find((c) => c.type === "number" && !isIDColumn(c.name));

  // ── Step 3: Find the best label column (what to group by) ──
  const timeCol = chartColumns.find((c) => isTimeColumn(c));
  const labelCol =
    chartColumns.find((c) => isLabelColumn(c)) ||
    timeCol ||
    chartColumns.find((c) => c !== metricCol);

  if (!metricCol && !labelCol) return null;

  // ── Step 4: Determine row count based on SQL ──
  const topMatch = sql.match(/TOP\s+(\d+)/i) || sql.match(/LIMIT\s+(\d+)/i);
  const numRows = topMatch
    ? Math.min(parseInt(topMatch[1]), 10)
    : Math.min(8, Math.max(5, chartColumns.length <= 2 ? 6 : 7));

  // ── Step 5: Generate data (only for chart-relevant columns) ──
  const data: Record<string, unknown>[] = [];
  for (let i = 0; i < numRows; i++) {
    const row: Record<string, unknown> = {};
    for (const col of chartColumns) {
      row[col.name] = generateValue(col.name, col.type, i);
    }
    data.push(row);
  }

  // Sort by metric column descending for bar/pie, keep order for time-based
  if (metricCol && !timeCol) {
    data.sort(
      (a, b) => (b[metricCol.name] as number) - (a[metricCol.name] as number)
    );
  }

  // ── Step 6: Determine chart type ──
  const hasTime = !!timeCol;
  const hasMetric = !!metricCol;
  const hasLabel = !!labelCol && isLabelColumn(labelCol);

  let chartType: "bar" | "line" | "pie" | "table" = "table";
  if (hasTime && hasMetric) chartType = "line";
  else if (chartColumns.length === 2 && hasMetric && numRows <= 6) chartType = "pie";
  else if (hasLabel && hasMetric && numRows <= 10) chartType = "bar";

  // ── Step 7: Generate smart title ──
  const title = generateTitle(sql, labelCol || null, metricCol || null);

  return {
    type: chartType,
    title,
    data,
    xKey: labelCol?.name || chartColumns[0].name,
    yKey: metricCol?.name || chartColumns[chartColumns.length - 1].name,
  };
}
