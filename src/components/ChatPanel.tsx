"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Loader2, MessageSquare } from "lucide-react";
import { Message } from "@/lib/types";

interface ChatPanelProps {
  messages: Message[];
  onSend: (message: string) => void;
  loading: boolean;
  examples: string[];
}

export default function ChatPanel({
  messages,
  onSend,
  loading,
  examples,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSend(input.trim());
    setInput("");
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <MessageSquare className="w-10 h-10 text-gray-700 mb-3" />
            <p className="text-sm text-gray-400 mb-1">
              Ask a question about your pharma data
            </p>
            <p className="text-xs text-gray-600 mb-5">
              The agent pipeline will generate SQL, review it, and visualize
              results
            </p>
            <div className="space-y-2 w-full">
              {examples.slice(0, 4).map((q, i) => (
                <button
                  key={i}
                  onClick={() => onSend(q)}
                  disabled={loading}
                  className="w-full text-left text-xs text-gray-400 bg-gray-900/50 hover:bg-gray-800/80 border border-gray-800/60 hover:border-gray-700 rounded-lg px-3 py-2 transition-colors disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isError = msg.role === "assistant" && msg.content.startsWith("Error:");
            return (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-blue-600/90 text-white"
                      : isError
                        ? "bg-red-900/30 text-red-200 border border-red-700/40"
                        : "bg-gray-800/80 text-gray-200 border border-gray-700/40"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-gray-800/60"
      >
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your data..."
            maxLength={1000}
            className="flex-1 bg-gray-900 border border-gray-700/60 rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500/50 focus:border-blue-500/50 transition-colors"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-3.5 py-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
