"use client";

import { useState, ReactNode } from "react";
import { Copy, Check, Code2 } from "lucide-react";
import { SQLResult } from "@/lib/types";

const SQL_KEYWORDS = new Set([
  "SELECT", "FROM", "WHERE", "JOIN", "LEFT", "RIGHT", "INNER", "OUTER",
  "FULL", "CROSS", "ON", "AND", "OR", "NOT", "IN", "IS", "NULL", "AS",
  "GROUP", "BY", "ORDER", "HAVING", "LIMIT", "OFFSET", "DISTINCT", "ALL",
  "UNION", "INTERSECT", "EXCEPT", "EXISTS", "BETWEEN", "LIKE", "CASE",
  "WHEN", "THEN", "ELSE", "END", "CAST", "COALESCE", "NULLIF", "WITH",
  "OVER", "PARTITION", "ROW_NUMBER", "RANK", "DENSE_RANK", "ASC", "DESC",
  "COUNT", "SUM", "AVG", "MAX", "MIN", "INSERT", "UPDATE", "DELETE",
  "CREATE", "TABLE", "INDEX", "VIEW", "INTO", "VALUES", "SET", "TOP",
  "FETCH", "NEXT", "ROWS", "ONLY", "EXTRACT",
]);

function highlightSQL(sql: string): ReactNode[] {
  return sql.split(/(\b\w+\b|'[^']*'|\d+\.?\d*)/g).map((token, i) => {
    if (!token) return null;
    if (SQL_KEYWORDS.has(token.toUpperCase())) {
      return (
        <span key={i} className="text-purple-400 font-semibold">
          {token.toUpperCase()}
        </span>
      );
    }
    if (/^\d+\.?\d*$/.test(token)) {
      return (
        <span key={i} className="text-amber-400">
          {token}
        </span>
      );
    }
    if (/^'.*'$/.test(token)) {
      return (
        <span key={i} className="text-emerald-400">
          {token}
        </span>
      );
    }
    return <span key={i}>{token}</span>;
  });
}

interface SQLPanelProps {
  result: SQLResult | null;
}

export default function SQLPanel({ result }: SQLPanelProps) {
  const [copied, setCopied] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 p-8 text-center">
        <Code2 className="w-8 h-8 text-gray-700 mx-auto mb-2" />
        <p className="text-sm text-gray-600">SQL output will appear here</p>
      </div>
    );
  }

  const copySQL = () => {
    navigator.clipboard.writeText(result.query);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl bg-gray-900/50 border border-gray-800/60 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-gray-800/40 border-b border-gray-800/60">
        <div className="flex items-center gap-2">
          <Code2 className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-xs font-medium text-gray-300">
            Generated SQL
          </span>
          <span className="text-[10px] text-gray-500">SQL Architect</span>
        </div>
        <button
          onClick={copySQL}
          className="flex items-center gap-1 text-xs text-gray-500 hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 text-sm font-mono leading-relaxed overflow-x-auto">
        <code>{highlightSQL(result.query)}</code>
      </pre>
      <div className="px-4 py-3 border-t border-gray-800/40 space-y-2">
        <p className="text-sm text-gray-400 leading-relaxed">
          {result.explanation}
        </p>
        {result.approach && (
          <p className="text-xs text-gray-500 leading-relaxed italic">
            Approach: {result.approach}
          </p>
        )}
      </div>
    </div>
  );
}
