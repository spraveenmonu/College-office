import React, { useEffect, useState } from 'react';
import { X, History, RotateCcw, Loader2 } from 'lucide-react';
import { apiRequest } from '../api.js';

export default function VersionHistoryModal({ open, onClose, fileId, canEdit, onRestored }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !fileId) return;
    setLoading(true);
    apiRequest(`/api/files/${fileId}/versions`)
      .then((d) => setVersions(d.versions || []))
      .catch(() => setVersions([]))
      .finally(() => setLoading(false));
  }, [open, fileId]);

  if (!open) return null;

  async function restore(versionId) {
    try {
      const data = await apiRequest(`/api/files/${fileId}/versions/${versionId}/restore`, { method: 'POST' });
      onRestored(data.file);
      onClose();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <History className="w-4 h-4 text-brand-600" />
            Version History
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-xs text-slate-500 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading snapshots...
            </div>
          ) : versions.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">No version history yet. Save the file to create a snapshot.</div>
          ) : (
            versions.map((v, idx) => (
              <div
                key={v.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-brand-600">v{v.version_number}</span>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-100">{v.note}</span>
                    {idx === 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">Latest</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {v.saved_by} &bull; {v.created_at}
                  </div>
                </div>
                {canEdit && idx > 0 && (
                  <button
                    onClick={() => restore(v.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" /> Restore
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
