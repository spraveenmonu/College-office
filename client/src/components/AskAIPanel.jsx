import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Database,
  ShieldAlert,
  CheckCircle2,
  FileText,
  Table2,
  Presentation,
  Wand2,
  AlignLeft,
  X,
  Info,
  Loader2,
} from 'lucide-react';
import { apiRequest } from '../api.js';

const SAMPLE_PROMPTS_BY_ROLE = {
  admin: [
    'Make a sales report for November',
    'Show Q4 budget summary',
    'Show confidential payroll report',
    'Show sales for January 2025',
    'Show low stock inventory items',
    'Get fire emergency contacts',
  ],
  manager: [
    'Make a sales report for November',
    'Show overdue invoices',
    'Show Q4 budget summary',
    'Show sales for January 2025',
    'Show payroll salaries',
    'Get IT outage emergency contacts',
  ],
  staff: [
    'Get fire emergency contacts',
    'Show low stock inventory items',
    'Show department headcount',
    'Make a sales report for November',
    'Show payroll salaries',
    'Show office announcements',
  ],
};

function renderMarkdownLite(text) {
  const lines = String(text || '').split('\n');
  const elements = [];
  let tableBuffer = [];

  const flushTable = (keyPrefix) => {
    if (tableBuffer.length < 2) {
      tableBuffer = [];
      return;
    }
    const header = tableBuffer[0].split('|').map((c) => c.trim()).filter(Boolean);
    const body = tableBuffer
      .slice(2)
      .map((row) => row.split('|').map((c) => c.trim()).filter(Boolean))
      .filter((r) => r.length > 0);
    elements.push(
      <div key={`${keyPrefix}-tbl`} className="overflow-x-auto my-2 rounded-lg border border-slate-200 dark:border-slate-700">
        <table className="w-full text-[11px] border-collapse">
          <thead className="bg-slate-100 dark:bg-slate-800">
            <tr>
              {header.map((h, i) => (
                <th key={i} className="px-2 py-1 text-left font-bold border-b border-slate-200 dark:border-slate-700 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((r, ri) => (
              <tr key={ri} className="border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                {r.map((c, ci) => (
                  <td key={ci} className="px-2 py-1 whitespace-nowrap">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    );
    tableBuffer = [];
  };

  const inlineFormat = (str) =>
    str
      .split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)
      .filter(Boolean)
      .map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={idx}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code key={idx} className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-[10px]">
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('*') && part.endsWith('*')) {
          return <em key={idx}>{part.slice(1, -1)}</em>;
        }
        return part;
      });

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      tableBuffer.push(line);
      return;
    }
    if (tableBuffer.length > 0) flushTable(idx);

    if (!line) {
      elements.push(<div key={idx} className="h-1.5" />);
    } else if (line.startsWith('### ')) {
      elements.push(
        <div key={idx} className="font-bold text-xs text-slate-900 dark:text-white mt-1 mb-0.5">
          {line.slice(4)}
        </div>,
      );
    } else if (line.startsWith('- ')) {
      elements.push(
        <div key={idx} className="flex gap-1.5 text-xs leading-relaxed">
          <span className="text-brand-500 font-bold">•</span>
          <span>{inlineFormat(line.slice(2))}</span>
        </div>,
      );
    } else {
      elements.push(
        <p key={idx} className="text-xs leading-relaxed">
          {inlineFormat(line)}
        </p>,
      );
    }
  });
  if (tableBuffer.length > 0) flushTable('end');
  return elements;
}

export default function AskAIPanel({
  user,
  activeModule,
  aiStatus,
  onClose,
  onInsertIntoDoc,
  onCreateSheetFromData,
  onCreateSlidesFromData,
  onTransformDoc,
}) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi **${user?.name?.split(' ')[0] || 'there'}**! I only answer database questions using **safe, pre-written tool functions** checked against your **${user?.role}** role.\n\nIf the database has no matching rows, I will reply **"No data found"** instead of guessing.`,
      toolCalls: [],
      dataSets: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const prompts = SAMPLE_PROMPTS_BY_ROLE[user?.role] || SAMPLE_PROMPTS_BY_ROLE.staff;

  async function sendPrompt(text) {
    const prompt = String(text ?? input).trim();
    if (!prompt || loading) return;
    setInput('');

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: prompt };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await apiRequest('/api/ai/ask', {
        method: 'POST',
        body: JSON.stringify({ prompt, module: activeModule }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          toolCalls: res.toolCalls || [],
          dataSets: res.dataSets || [],
          mode: res.mode,
          warning: res.warning,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: `**Error:** ${err.message}`,
          toolCalls: [],
          dataSets: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside className="no-print w-80 xl:w-96 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shrink-0 h-full overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-brand-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-tight">Ask AI</div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {aiStatus?.mode === 'claude' ? `Claude API (${aiStatus.model})` : 'Hardcoded Data • Tool-Calling Mode'}
            </div>
          </div>
        </div>
        <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Banner */}
      <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
        <Info className="w-3 h-3 text-brand-500 shrink-0" />
        <span>
          {aiStatus?.mode === 'claude'
            ? 'Live Claude tool-calling active • Zero guessing'
            : 'Standalone browser mode • Strict safe query functions & RBAC enforced'}
        </span>
      </div>

      {/* Quick Doc Actions (Extra feature: Rewrite & Summarize) */}
      {activeModule === 'docs' && (
        <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5">
          <button
            onClick={() => onTransformDoc('rewrite')}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold transition"
          >
            <Wand2 className="w-3 h-3 text-brand-600" /> AI Rewrite
          </button>
          <button
            onClick={() => onTransformDoc('summarize')}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold transition"
          >
            <AlignLeft className="w-3 h-3 text-emerald-600" /> Summarize
          </button>
        </div>
      )}

      {/* Chat Messages */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-3">
        {messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={`max-w-[94%] rounded-2xl px-3 py-2.5 space-y-2 ${
                m.role === 'user'
                  ? 'bg-brand-600 text-white text-xs rounded-br-sm'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 rounded-bl-sm'
              }`}
            >
              {/* Tool Call Trace Badges */}
              {m.toolCalls && m.toolCalls.length > 0 && (
                <div className="space-y-1">
                  {m.toolCalls.map((tc, i) => (
                    <div
                      key={i}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-mono border w-full ${
                        tc.denied
                          ? 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                          : tc.empty
                            ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      {tc.denied ? (
                        <ShieldAlert className="w-3 h-3 shrink-0" />
                      ) : tc.empty ? (
                        <Database className="w-3 h-3 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                      )}
                      <span className="truncate">
                        {tc.tool}({Object.keys(tc.params || {}).length ? JSON.stringify(tc.params) : ''}) →{' '}
                        {tc.denied ? 'DENIED' : `${tc.rowCount} row(s)`}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {m.role === 'user' ? <div>{m.text}</div> : <div className="space-y-1">{renderMarkdownLite(m.text)}</div>}

              {m.warning && <div className="text-[10px] text-amber-600 dark:text-amber-400 italic">{m.warning}</div>}

              {/* One-click formatting buttons when real DB rows were returned */}
              {m.dataSets && m.dataSets.length > 0 && (
                <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-700 flex flex-wrap gap-1.5">
                  <button
                    onClick={() => onInsertIntoDoc(m.dataSets[0])}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-[10px] font-semibold text-blue-700 dark:text-blue-300 transition"
                  >
                    <FileText className="w-3 h-3" /> Send to Word
                  </button>
                  <button
                    onClick={() => onCreateSheetFromData(m.dataSets[0])}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 transition"
                  >
                    <Table2 className="w-3 h-3" /> Create Sheet
                  </button>
                  <button
                    onClick={() => onCreateSlidesFromData(m.dataSets[0])}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-[10px] font-semibold text-amber-700 dark:text-amber-300 transition"
                  >
                    <Presentation className="w-3 h-3" /> Create PowerPoint
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-500" />
            Running safe database query...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Sample Prompt Chips */}
      <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Try a Prompt</div>
        <div className="flex flex-wrap gap-1">
          {prompts.slice(0, 4).map((p) => (
            <button
              key={p}
              onClick={() => sendPrompt(p)}
              disabled={loading}
              className="text-[10px] px-2 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-brand-400 hover:text-brand-600 transition text-left"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt();
        }}
        className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-end gap-2"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendPrompt();
            }
          }}
          rows={2}
          placeholder="Ask about sales, budgets, inventory, payroll, or emergency contacts..."
          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="p-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white disabled:opacity-50 transition shrink-0"
          title="Send to AI"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
