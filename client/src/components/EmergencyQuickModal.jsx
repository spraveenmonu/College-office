import React from 'react';
import { X, AlertTriangle, Phone, MapPin, WifiOff, ArrowRight } from 'lucide-react';
import { EMERGENCY_CATEGORY_META } from '../templates.js';

export default function EmergencyQuickModal({ open, onClose, bundle, offlineMode, onOpenPlaybook }) {
  if (!open) return null;
  const contacts = bundle?.contacts || [];
  const playbooks = bundle?.playbooks || [];
  const topContacts = contacts.filter((c) => c.priority === 1);

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-3xl max-h-[88vh] rounded-2xl border-2 border-red-500 shadow-2xl overflow-hidden flex flex-col">
        {/* Red Emergency Header */}
        <div className="bg-red-600 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <div>
              <h2 className="text-lg font-bold leading-tight">Notes — Quick Access</h2>
              <p className="text-xs text-red-100">Ready response notes &amp; verified contacts</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {offlineMode && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded bg-white/20">
                <WifiOff className="w-3 h-3" /> OFFLINE CACHE
              </span>
            )}
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/20 transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Playbooks Grid */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Open Note Playbook</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {playbooks.map((pb) => {
                const cat = pb.content?.category || pb.template_type;
                const meta = EMERGENCY_CATEGORY_META[cat] || EMERGENCY_CATEGORY_META.fire;
                return (
                  <button
                    key={pb.id}
                    onClick={() => {
                      onOpenPlaybook(pb);
                      onClose();
                    }}
                    className={`text-left p-4 rounded-xl border-l-4 ${meta.accent} border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:shadow-md transition flex items-center justify-between gap-2`}
                  >
                    <div>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${meta.badge}`}>
                        {meta.label}
                      </span>
                      <div className="font-bold text-sm text-slate-900 dark:text-white mt-1.5">{pb.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" /> {pb.content?.assemblyPoint || 'See playbook'}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority 1 Hotlines */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Priority 1 Contacts</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {topContacts.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200/80 dark:border-red-900/60"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">{c.name}</span>
                    <span className="text-[10px] uppercase font-bold text-red-600">{c.category}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300">{c.role}</div>
                  <a
                    href={`tel:${c.phone}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-red-700 dark:text-red-300 mt-1 hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" /> {c.phone}
                  </a>
                  <div className="text-[10px] text-slate-500 mt-0.5">{c.location} &bull; {c.availability}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
