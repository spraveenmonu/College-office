import React, { useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  Pin,
  Palette,
  FolderOpen,
  RotateCcw,
} from 'lucide-react';
import { DOC_TEMPLATES, SHEET_TEMPLATES, SLIDE_TEMPLATES, NOTE_TEMPLATES } from '../templates.js';
import { FONT_OPTIONS, COLOR_SWATCHES, getModuleLabel } from '../appearance.js';

const BG_SWATCHES = [
  { name: 'White', value: '#ffffff' },
  { name: 'Warm Cream', value: '#fffbeb' },
  { name: 'Soft Sky', value: '#eff6ff' },
  { name: 'Mint Tint', value: '#f0fdf4' },
  { name: 'Rose Tint', value: '#fff1f2' },
  { name: 'Cool Gray', value: '#f8fafc' },
];

export default function Sidebar({
  activeModule,
  files,
  activeFileId,
  onOpenFile,
  onCreateFromTemplate,
  onDeleteFile,
  searchQuery,
  onSearchChange,
  appearance,
  onUpdateAppearance,
  onResetAppearance,
}) {
  const [sidebarTab, setSidebarTab] = useState('files');

  const templates =
    activeModule === 'docs'
      ? DOC_TEMPLATES
      : activeModule === 'sheets'
        ? SHEET_TEMPLATES
        : activeModule === 'slides'
          ? SLIDE_TEMPLATES
          : NOTE_TEMPLATES;

  const activeStyle = appearance?.[activeModule] || {};
  const appLabel = getModuleLabel(activeModule);
  const accent = activeStyle.accentColor || '#2563eb';

  return (
    <aside className="no-print w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 h-full overflow-hidden">
      {/* Dedicated Single-App Tabs: Files vs Style */}
      <div className="px-2.5 pt-2.5 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950">
          <button
            onClick={() => setSidebarTab('files')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition ${
              sidebarTab === 'files'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            {appLabel}
          </button>
          <button
            onClick={() => setSidebarTab('customize')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition ${
              sidebarTab === 'customize'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            Style
          </button>
        </div>
      </div>

      {sidebarTab === 'customize' ? (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 pb-10 space-y-4">
          <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {appLabel} Appearance
              </span>
              <button
                onClick={() => onResetAppearance(activeModule)}
                title={`Reset ${appLabel} style`}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-brand-600"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            {/* Font Family */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Font Family
              </label>
              <select
                value={activeStyle.fontFamily || FONT_OPTIONS[0].value}
                onChange={(e) => onUpdateAppearance(activeModule, { fontFamily: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Font Size */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Font Size
                </label>
                <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200">
                  {activeStyle.fontSize || 15}px
                </span>
              </div>
              <input
                type="range"
                min={11}
                max={24}
                step={1}
                value={activeStyle.fontSize || 15}
                onChange={(e) => onUpdateAppearance(activeModule, { fontSize: Number(e.target.value) })}
                className="w-full cursor-pointer"
                style={{ accentColor: accent }}
              />
              <div className="flex justify-between gap-1">
                {[12, 14, 16, 18, 20].map((sz) => (
                  <button
                    key={sz}
                    onClick={() => onUpdateAppearance(activeModule, { fontSize: sz })}
                    className={`flex-1 py-0.5 rounded text-[10px] font-semibold border transition ${
                      Number(activeStyle.fontSize) === sz
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Text Color */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Text Color
                </label>
                <input
                  type="color"
                  value={activeStyle.textColor || '#0f172a'}
                  onChange={(e) => onUpdateAppearance(activeModule, { textColor: e.target.value })}
                  className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COLOR_SWATCHES.map((sw) => (
                  <button
                    key={`txt-${sw.value}`}
                    onClick={() => onUpdateAppearance(activeModule, { textColor: sw.value })}
                    title={sw.name}
                    style={{ backgroundColor: sw.value }}
                    className={`w-5 h-5 rounded-full border transition ${
                      activeStyle.textColor === sw.value
                        ? 'ring-2 ring-offset-1 ring-slate-500 scale-110'
                        : 'border-white/40 hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Accent Color */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Accent Color
                </label>
                <input
                  type="color"
                  value={accent}
                  onChange={(e) => onUpdateAppearance(activeModule, { accentColor: e.target.value })}
                  className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COLOR_SWATCHES.map((sw) => (
                  <button
                    key={`acc-${sw.value}`}
                    onClick={() => onUpdateAppearance(activeModule, { accentColor: sw.value })}
                    title={sw.name}
                    style={{ backgroundColor: sw.value }}
                    className={`w-5 h-5 rounded-full border transition ${
                      activeStyle.accentColor === sw.value
                        ? 'ring-2 ring-offset-1 ring-slate-500 scale-110'
                        : 'border-white/40 hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Page Tint */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Page Tint
                </label>
                <input
                  type="color"
                  value={activeStyle.bgColor || '#ffffff'}
                  onChange={(e) => onUpdateAppearance(activeModule, { bgColor: e.target.value })}
                  className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BG_SWATCHES.map((sw) => (
                  <button
                    key={`bg-${sw.value}`}
                    onClick={() => onUpdateAppearance(activeModule, { bgColor: sw.value })}
                    title={sw.name}
                    style={{ backgroundColor: sw.value }}
                    className={`w-5 h-5 rounded-md border border-slate-300 transition ${
                      activeStyle.bgColor === sw.value ? 'ring-2 ring-offset-1 ring-slate-500 scale-110' : 'hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div
            className="rounded-xl p-3 border shadow-sm transition-all"
            style={{
              fontFamily: activeStyle.fontFamily,
              fontSize: `${activeStyle.fontSize || 15}px`,
              color: activeStyle.textColor || '#0f172a',
              backgroundColor: activeStyle.bgColor || '#ffffff',
              borderColor: accent,
            }}
          >
            <div className="text-[10px] uppercase font-bold tracking-wide mb-1" style={{ color: accent }}>
              {appLabel} Preview
            </div>
            <div className="leading-snug font-medium">Aa Bb Cc 123</div>
          </div>
        </div>
      ) : (
        <>
          {/* New from Template (ONLY for this app) */}
          <div className="p-3 border-b border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              New {appLabel}
            </div>
            <div className="grid grid-cols-1 gap-1">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => onCreateFromTemplate(activeModule, tpl)}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center gap-2 group"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {tpl.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Saved Files (ONLY for this app) */}
          <div className="flex-1 flex flex-col min-h-0 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Saved {appLabel} ({files.length})
            </div>

            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={`Filter ${appLabel.toLowerCase()}...`}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
              {files.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">No files yet.</div>
              ) : (
                files.map((f) => {
                  const active = f.id === activeFileId;
                  return (
                    <div
                      key={f.id}
                      onClick={() => onOpenFile(f)}
                      style={active ? { borderColor: accent, backgroundColor: `${accent}14` } : undefined}
                      className={`group flex items-start justify-between gap-1.5 px-2.5 py-2 rounded-lg cursor-pointer transition border ${
                        active ? '' : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          {f.is_pinned && <Pin className="w-3 h-3 text-slate-400 shrink-0" />}
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {f.title}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {f.template_type} &bull; {f.owner_name}
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFile(f);
                        }}
                        title="Delete file"
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-100 dark:hover:bg-red-950 text-slate-400 hover:text-red-600 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
