import React, { useEffect, useState } from 'react';
import { X, Database, Lock, CheckCircle2, Play } from 'lucide-react';
import { apiRequest } from '../api.js';

export default function DataExplorerModal({ open, onClose, userRole }) {
  const [overview, setOverview] = useState(null);
  const [selectedResult, setSelectedResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedResult(null);
    setError('');
    apiRequest('/api/data/overview')
      .then((d) => setOverview(d))
      .catch((e) => setError(e.message));
  }, [open]);

  if (!open) return null;

  async function runTool(toolName) {
    setError('');
    try {
      const res = await apiRequest('/api/data/query', {
        method: 'POST',
        body: JSON.stringify({ tool: toolName, params: {} }),
      });
      setSelectedResult(res);
    } catch (e) {
      setSelectedResult(null);
      setError(e.message);
    }
  }

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[85vh] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-brand-600" />
            <h2 className="font-bold text-sm">Safe Database Tool Registry</h2>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Role: {userRole}
            </span>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Tools list */}
          <div className="lg:col-span-2 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">
              Approved Read-Only Functions
            </div>
            {(overview?.tools || []).map((t) => (
              <div
                key={t.name}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{t.name}()</span>
                  {t.accessible ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                      <CheckCircle2 className="w-3 h-3" /> Allowed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-500">
                      <Lock className="w-3 h-3" /> {t.allowedRoles.join('/')}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{t.description}</p>
                <button
                  onClick={() => runTool(t.name)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:underline pt-0.5"
                >
                  <Play className="w-3 h-3" /> Test query as {userRole}
                </button>
              </div>
            ))}
          </div>

          {/* Result viewer */}
          <div className="lg:col-span-3 flex flex-col min-h-0">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">Live Query Output</div>
            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 mb-2">
                {error}
              </div>
            )}
            {selectedResult ? (
              <div className="flex-1 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
                <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 mb-2 font-bold">
                  {selectedResult.tool}() → {selectedResult.rowCount} real row(s)
                </div>
                {selectedResult.rows?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px] border-collapse">
                      <thead className="bg-slate-200/70 dark:bg-slate-800">
                        <tr>
                          {Object.keys(selectedResult.rows[0]).map((col) => (
                            <th key={col} className="px-2 py-1.5 text-left font-bold whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {selectedResult.rows.map((r, ri) => (
                          <tr key={ri} className="border-t border-slate-200 dark:border-slate-800">
                            {Object.values(r).map((val, ci) => (
                              <td key={ci} className="px-2 py-1 whitespace-nowrap">
                                {String(val ?? '')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-xs text-amber-600">No data found.</div>
                )}
              </div>
            ) : (
              <div className="flex-1 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center p-8 text-xs text-slate-400 text-center">
                Click &ldquo;Test query&rdquo; on any function on the left to verify real database rows and RBAC enforcement.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
