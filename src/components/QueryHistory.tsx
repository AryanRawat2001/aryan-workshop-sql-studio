"use client";

import { History, X } from "lucide-react";
import { SavedQuery } from "@/lib/types";

interface QueryHistoryProps {
  queries: SavedQuery[];
  onLoad: (query: SavedQuery) => void;
  onDelete: (id: string) => void;
}

export default function QueryHistory({
  queries,
  onLoad,
  onDelete,
}: QueryHistoryProps) {
  if (queries.length === 0) return null;

  return (
    <div className="flex items-center gap-2 px-4 py-2 border-t border-gray-800/60 bg-gray-950/50 overflow-x-auto">
      <History className="w-3.5 h-3.5 text-gray-600 shrink-0" />
      <span className="text-[10px] text-gray-600 shrink-0 uppercase tracking-wider">
        History
      </span>
      {queries.map((q) => (
        <div
          key={q.id}
          onClick={() => onLoad(q)}
          className="flex items-center gap-1 bg-gray-800/60 hover:bg-gray-700/60 rounded-md px-2.5 py-1 text-[11px] text-gray-400 cursor-pointer shrink-0 group transition-colors"
        >
          <span className="truncate max-w-[140px]">
            {q.name}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(q.id);
            }}
            className="opacity-40 group-hover:opacity-100 ml-0.5 transition-opacity"
          >
            <X className="w-3 h-3 text-gray-600 hover:text-red-400" />
          </button>
        </div>
      ))}
    </div>
  );
}
