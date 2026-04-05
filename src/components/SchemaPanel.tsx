"use client";

import { useState } from "react";
import {
  Database,
  ChevronDown,
  ChevronRight,
  Table2,
  Key,
  Link2,
  Hash,
  Type,
  Calendar,
  FlaskConical,
} from "lucide-react";

interface Column {
  name: string;
  type: string;
  isPK: boolean;
  isFK: boolean;
  fkRef: string | null;
  comment: string | null;
}

interface TableDef {
  name: string;
  columns: Column[];
}

function parseSchema(ddl: string): TableDef[] {
  const tables: TableDef[] = [];
  const tableRegex = /CREATE\s+TABLE\s+(\w+)\s*\(([\s\S]*?)\);/gi;
  let match;

  while ((match = tableRegex.exec(ddl)) !== null) {
    const tableName = match[1];
    const body = match[2];
    const columns: Column[] = [];

    for (const line of body.split("\n")) {
      const trimmed = line.trim().replace(/,\s*$/, "");
      if (!trimmed || /^(PRIMARY|UNIQUE|INDEX|CONSTRAINT|CHECK)/i.test(trimmed)) continue;

      const colMatch = trimmed.match(/^(\w+)\s+([\w(),.]+(?:\s*\([\d,]+\))?)/);
      if (!colMatch) continue;

      const name = colMatch[1];
      const type = colMatch[2];
      const isPK = /PRIMARY\s+KEY/i.test(trimmed);
      const fkMatch = trimmed.match(/REFERENCES\s+(\w+)\((\w+)\)/i);
      const commentMatch = trimmed.match(/--\s*(.+)$/);

      columns.push({
        name,
        type,
        isPK,
        isFK: !!fkMatch,
        fkRef: fkMatch ? `${fkMatch[1]}.${fkMatch[2]}` : null,
        comment: commentMatch ? commentMatch[1].trim() : null,
      });
    }

    if (columns.length > 0) {
      tables.push({ name: tableName, columns });
    }
  }

  return tables;
}

const TYPE_ICONS: Record<string, typeof Hash> = {
  INT: Hash,
  DECIMAL: Hash,
  VARCHAR: Type,
  DATE: Calendar,
};

function getTypeIcon(type: string) {
  const upper = type.toUpperCase();
  for (const [key, Icon] of Object.entries(TYPE_ICONS)) {
    if (upper.startsWith(key)) return Icon;
  }
  return Type;
}

const TABLE_COLORS: Record<string, string> = {
  PRODUCTS: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  MARKETS: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  SKU_MASTER: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  FORECAST_FACT: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  ACTUALS_FACT: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  CALENDAR: "text-pink-400 bg-pink-500/10 border-pink-500/20",
};

function TableCard({ table, defaultOpen }: { table: TableDef; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const color = TABLE_COLORS[table.name] || "text-gray-400 bg-gray-500/10 border-gray-500/20";
  const fkCount = table.columns.filter((c) => c.isFK).length;

  return (
    <div className={`rounded-lg border overflow-hidden transition-all ${open ? color.split(" ").slice(1).join(" ") : "border-gray-800/40 bg-gray-900/30"}`}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-white/[0.02] transition-colors"
      >
        {open ? (
          <ChevronDown className="w-3 h-3 text-gray-500 shrink-0" />
        ) : (
          <ChevronRight className="w-3 h-3 text-gray-500 shrink-0" />
        )}
        <Table2 className={`w-3.5 h-3.5 shrink-0 ${color.split(" ")[0]}`} />
        <span className={`text-[11px] font-semibold ${color.split(" ")[0]}`}>
          {table.name}
        </span>
        <span className="text-[10px] text-gray-600 ml-auto">
          {table.columns.length} cols
          {fkCount > 0 && ` · ${fkCount} FK`}
        </span>
      </button>

      {open && (
        <div className="border-t border-gray-800/30">
          {table.columns.map((col) => {
            const TypeIcon = getTypeIcon(col.type);
            return (
              <div
                key={col.name}
                className="flex items-center gap-2 px-3 py-1 text-[11px] hover:bg-white/[0.02] transition-colors"
              >
                {/* Key indicator */}
                <div className="w-4 flex justify-center shrink-0">
                  {col.isPK ? (
                    <Key className="w-3 h-3 text-amber-400" />
                  ) : col.isFK ? (
                    <Link2 className="w-3 h-3 text-cyan-400" />
                  ) : (
                    <span className="w-3" />
                  )}
                </div>

                {/* Column name */}
                <span className={`font-mono ${col.isPK ? "text-amber-300 font-semibold" : col.isFK ? "text-cyan-300" : "text-gray-300"}`}>
                  {col.name}
                </span>

                {/* Type */}
                <div className="flex items-center gap-1 ml-auto shrink-0">
                  <TypeIcon className="w-3 h-3 text-gray-600" />
                  <span className="text-[10px] text-gray-500 font-mono">
                    {col.type}
                  </span>
                </div>

                {/* FK reference */}
                {col.fkRef && (
                  <span className="text-[9px] text-cyan-500/70 shrink-0">
                    → {col.fkRef}
                  </span>
                )}
              </div>
            );
          })}

          {/* Column comments as a subtle footer */}
          {table.columns.some((c) => c.comment) && (
            <div className="px-3 py-1.5 border-t border-gray-800/20 space-y-0.5">
              {table.columns
                .filter((c) => c.comment)
                .slice(0, 3)
                .map((col) => (
                  <p key={col.name} className="text-[9px] text-gray-600">
                    <span className="text-gray-500">{col.name}:</span> {col.comment}
                  </p>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface SchemaPanelProps {
  schema: string;
}

export default function SchemaPanel({ schema }: SchemaPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const tables = parseSchema(schema);

  return (
    <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 hover:bg-gray-800/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Database className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-xs font-medium text-gray-300">
            Database Schema
          </span>
          <span className="text-[10px] text-gray-600">
            {tables.length} tables · {tables.reduce((a, t) => a + t.columns.length, 0)} columns
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-gray-500 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
        />
      </button>

      {expanded && (
        <div className="border-t border-gray-800/60">
          {/* Data source indicator */}
          <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/5 border-b border-amber-500/10">
            <FlaskConical className="w-3 h-3 text-amber-400" />
            <span className="text-[10px] text-amber-400 font-medium">
              Mock Data
            </span>
            <span className="text-[10px] text-gray-500">
              — Simulated BMS pharma data for demo purposes
            </span>
          </div>

          <div className="p-2 space-y-1.5 max-h-64 overflow-y-auto">
            {tables.map((table, i) => (
              <TableCard key={table.name} table={table} defaultOpen={i === 0} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
