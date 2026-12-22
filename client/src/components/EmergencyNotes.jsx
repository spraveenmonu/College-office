import React, { useState } from 'react';
import {
  Phone,
  MapPin,
  Clock,
  ShieldAlert,
  WifiOff,
  CheckCircle2,
  Plus,
  Trash2,
  AlertTriangle,
  Sparkles,
  Zap,
  ShieldCheck,
  X,
} from 'lucide-react';
import { EMERGENCY_CATEGORY_META } from '../templates.js';
import { NOTE_SCENARIOS, condenseSteps, checkNoteReadiness, querySafeTool } from '../aiActions.js';

export default function EmergencyNotes({
  file,
  content,
  canEdit,
  contacts,
  incidents,
  offlineMode,
  syncedAt,
  onChange,
  styleConfig,
  darkMode,
  onNotify,
}) {
  const fontFamily = styleConfig?.fontFamily;
  const fontSize = styleConfig?.fontSize ? `${styleConfig.fontSize}px` : undefined;
  const useCustomBg = styleConfig?.bgColor && !(darkMode && styleConfig.bgColor.toLowerCase() === '#ffffff');
  const useCustomText = styleConfig?.textColor && !(darkMode && styleConfig.textColor.toLowerCase() === '#0f172a');
  const accentColor = styleConfig?.accentColor || '#dc2626';
  const [readiness, setReadiness] = useState(null);
  const [showScenarios, setShowScenarios] = useState(false);
  const notify = (msg) => (onNotify ? onNotify(msg) : null);
  const category = content?.category || file?.template_type || 'fire';
  const meta = EMERGENCY_CATEGORY_META[category] || EMERGENCY_CATEGORY_META.fire;
  const steps = content?.steps || [];

  const relevantContacts = contacts.filter((c) => c.category === category || c.priority === 1).slice(0, 6);
  const relevantIncidents = incidents.filter((inc) => inc.category === category).slice(0, 4);

  function updateField(field, val) {
    onChange({ ...content, [field]: val });
  }

  function handleCondense() {
    const condensed = condenseSteps(steps);
    updateField('steps', condensed);
    notify(`Condensed checklist to ${condensed.length} urgent steps.`);
  }

  function handleApplyScenario(sc) {
    onChange({
      ...content,
      category: sc.category,
      severity: sc.severity,
      summary: sc.summary,
      assemblyPoint: sc.assemblyPoint,
      steps: [...sc.steps],
      equipmentLocations: sc.equipmentLocations,
      notes: sc.notes,
    });
    setShowScenarios(false);
    setReadiness(null);
    notify(`Applied "${sc.label}" checklist! Click Save to keep.`);
  }

  async function handleAttachContacts() {
    try {
      const res = await querySafeTool('get_emergency_contacts', { category });
      const lines = (res.rows || []).map((c) => `${c.name} (${c.role}): ${c.phone}`).join('\n');
      const existing = content?.notes ? `${content.notes}\n\n` : '';
      updateField('notes', `${existing}Verified Quick-Dial Contacts (${category.toUpperCase()}):\n${lines}`);
      notify(`Attached ${res.rowCount} verified contact(s) into notes.`);
    } catch (err) {
      notify(err.message);
    }
  }

  function handleReadinessCheck() {
    setReadiness(checkNoteReadiness(file?.title, content, contacts));
  }

  return (
    <div
      className="flex-1 h-full min-h-0 min-w-0 overflow-auto overscroll-contain bg-slate-50 dark:bg-slate-950"
      style={{
        fontFamily,
        fontSize,
        color: useCustomText ? styleConfig.textColor : undefined,
      }}
    >
      {/* AI Notes Actions Bar */}
      <div className="no-print px-4 py-1.5 bg-gradient-to-r from-red-50/90 via-rose-50/60 to-slate-50 dark:from-red-950/35 dark:via-slate-900 dark:to-slate-900 border-b border-red-200/70 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto sticky top-0 z-10">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-300 pr-1.5 shrink-0">
          <Sparkles className="w-3.5 h-3.5" /> Notes AI
        </span>
        <button
          type="button"
          onClick={() => setShowScenarios((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-red-200 dark:border-slate-700 hover:border-red-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <Sparkles className="w-3 h-3 text-red-600" /> Generate Checklist
        </button>
        <button
          type="button"
          onClick={handleCondense}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-red-200 dark:border-slate-700 hover:border-red-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <Zap className="w-3 h-3 text-amber-600" /> Condense to 3 Steps
        </button>
        <button
          type="button"
          onClick={handleAttachContacts}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-red-200 dark:border-slate-700 hover:border-red-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <Phone className="w-3 h-3 text-blue-600" /> Attach Live Contacts
        </button>
        <button
          type="button"
          onClick={handleReadinessCheck}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-red-200 dark:border-slate-700 hover:border-red-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <ShieldCheck className="w-3 h-3 text-emerald-600" /> Readiness Check
        </button>
      </div>

      <div className="max-w-5xl mx-auto p-4 sm:p-6 pb-20 space-y-5">
        {/* Scenario Picker Drawer */}
        {showScenarios && (
          <div className="no-print p-4 rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Pick a Ready Scenario to Generate
              </div>
              <button onClick={() => setShowScenarios(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {NOTE_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => handleApplyScenario(sc)}
                  className="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-red-400 hover:bg-red-50/40 dark:hover:bg-red-950/30 transition"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{sc.label}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">{sc.summary}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Readiness Audit Banner */}
        {readiness && (
          <div className="no-print p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 shadow-sm flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  Readiness Score: {readiness.score}% ({readiness.passed}/{readiness.total})
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                {readiness.checks.map((ck) => (
                  <div key={ck.label} className={ck.ok ? 'text-emerald-700 dark:text-emerald-300 font-medium' : 'text-amber-600 font-medium'}>
                    {ck.ok ? '✓' : '○'} {ck.label}
                  </div>
                ))}
              </div>
            </div>
            <button onClick={() => setReadiness(null)} className="text-slate-400 hover:text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {/* Alert Banner */}
        <div
          className="rounded-2xl bg-white dark:bg-slate-900 border-l-4 border border-slate-200 dark:border-slate-800 shadow-sm p-5"
          style={{
            borderLeftColor: accentColor,
            backgroundColor: useCustomBg ? styleConfig.bgColor : undefined,
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                {canEdit ? (
                  <>
                    <select
                      value={category}
                      onChange={(e) => updateField('category', e.target.value)}
                      className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border border-transparent focus:outline-none cursor-pointer ${meta.badge}`}
                    >
                      <option value="fire">Fire</option>
                      <option value="medical">Medical</option>
                      <option value="it_outage">IT Outage</option>
                      <option value="evacuation">Evacuation</option>
                      <option value="security">General / Security</option>
                    </select>
                    <select
                      value={content?.severity || 'INFO'}
                      onChange={(e) => updateField('severity', e.target.value)}
                      className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-600 text-white focus:outline-none cursor-pointer"
                    >
                      <option value="INFO">INFO</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                  </>
                ) : (
                  <>
                    <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full ${meta.badge}`}>
                      {meta.label} Note
                    </span>
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-600 text-white">
                      {content?.severity || 'INFO'}
                    </span>
                  </>
                )}
                {offlineMode && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    <WifiOff className="w-3 h-3" /> Offline Cached Copy
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white pt-1">{file?.title}</h1>
              {canEdit ? (
                <textarea
                  value={content?.summary || ''}
                  onChange={(e) => updateField('summary', e.target.value)}
                  rows={2}
                  className="w-full text-sm text-slate-600 dark:text-slate-300 bg-transparent border border-transparent focus:border-slate-300 dark:focus:border-slate-700 rounded-md p-1 -ml-1 focus:outline-none"
                />
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-300">{content?.summary}</p>
              )}
            </div>
            <div className="text-[11px] text-slate-400 text-right">
              <div>Live DB Synced</div>
              <div className="font-mono">{syncedAt ? new Date(syncedAt).toLocaleString() : 'Local Cache'}</div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-4 text-xs">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-semibold">
              <MapPin className="w-4 h-4 text-red-500 shrink-0" />
              <span>Assembly / Command Point:</span>
              {canEdit ? (
                <input
                  value={content?.assemblyPoint || ''}
                  onChange={(e) => updateField('assemblyPoint', e.target.value)}
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-2 py-0.5 font-normal min-w-[240px]"
                />
              ) : (
                <span className="font-normal">{content?.assemblyPoint}</span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Action Steps Checklist */}
          <div
            className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 space-y-4"
            style={{ backgroundColor: useCustomBg ? styleConfig.bgColor : undefined }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                <ShieldAlert className="w-5 h-5 text-red-600" />
                Immediate Action Checklist
              </h2>
              {canEdit && (
                <button
                  onClick={() => updateField('steps', [...steps, 'New safety instruction'])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Step
                </button>
              )}
            </div>

            <ol className="space-y-2.5">
              {steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 group"
                >
                  <span
                    className="w-6 h-6 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: accentColor }}
                  >
                    {idx + 1}
                  </span>
                  {canEdit ? (
                    <input
                      value={step}
                      onChange={(e) => {
                        const next = [...steps];
                        next[idx] = e.target.value;
                        updateField('steps', next);
                      }}
                      className="flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                  ) : (
                    <span className="flex-1 text-sm text-slate-800 dark:text-slate-100 leading-relaxed">{step}</span>
                  )}
                  {canEdit && steps.length > 1 && (
                    <button
                      onClick={() => updateField('steps', steps.filter((_, i) => i !== idx))}
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ol>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Equipment Locations</div>
              {canEdit ? (
                <textarea
                  value={content?.equipmentLocations || ''}
                  onChange={(e) => updateField('equipmentLocations', e.target.value)}
                  rows={2}
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2"
                />
              ) : (
                <p className="text-sm text-slate-700 dark:text-slate-300">{content?.equipmentLocations}</p>
              )}
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500 pt-1">Additional Notes</div>
              {canEdit ? (
                <textarea
                  value={content?.notes || ''}
                  onChange={(e) => updateField('notes', e.target.value)}
                  rows={3}
                  placeholder="Write additional notes, reminders, or updates..."
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2 focus:outline-none focus:ring-2 focus:ring-red-400"
                />
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">{content?.notes}</p>
              )}
            </div>
          </div>

          {/* Live Emergency Contacts from Database */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-red-200 dark:border-red-900/70 shadow-sm p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-red-700 dark:text-red-300 flex items-center gap-1.5">
                  <Phone className="w-4 h-4" />
                  Live Emergency Contacts
                </h2>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  DB Verified
                </span>
              </div>

              <div className="space-y-2.5">
                {relevantContacts.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl bg-red-50/50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-xs text-slate-900 dark:text-white">{c.name}</div>
                      <span className="text-[10px] uppercase font-bold text-red-600 dark:text-red-400">{c.category}</span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">{c.role}</div>
                    <a
                      href={`tel:${c.phone}`}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-red-700 dark:text-red-300 hover:underline pt-0.5"
                    >
                      <Phone className="w-3.5 h-3.5" /> {c.phone}
                    </a>
                    {c.alt_phone && <div className="text-[10px] text-slate-500">Alt: {c.alt_phone}</div>}
                    <div className="flex items-center gap-1 text-[10px] text-slate-500">
                      <Clock className="w-3 h-3" /> {c.availability}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {relevantIncidents.length > 0 && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  Related Past Incidents
                </h3>
                {relevantIncidents.map((inc) => (
                  <div key={inc.id} className="text-xs p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-100">{inc.title}</span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                        <CheckCircle2 className="w-3 h-3" /> {inc.status}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">{inc.reported_date} &bull; {inc.location}</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">{inc.resolution_summary}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
