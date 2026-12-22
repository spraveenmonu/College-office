import React from 'react';
import {
  Save,
  Download,
  StickyNote,
  Moon,
  Sun,
  Sparkles,
  History,
  Database,
  CheckCircle2,
  Loader2,
  Printer,
  ArrowLeft,
  PanelLeft,
  FileText,
  Table2,
  Presentation,
} from 'lucide-react';
import { getModuleLabel } from '../appearance.js';

const APP_ICONS = {
  docs: FileText,
  sheets: Table2,
  slides: Presentation,
  emergency: StickyNote,
};

const ROLE_STYLES = {
  admin: 'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200 dark:border-purple-800',
  manager: 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  staff: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
};

export default function TopBar({
  user,
  activeModule,
  accentColor,
  fileTitle,
  onTitleChange,
  canEdit,
  dirty,
  saving,
  lastSaved,
  onBackHome,
  sidebarOpen,
  onToggleSidebar,
  onSave,
  onExport,
  onOpenPrint,
  onOpenVersions,
  onOpenDataExplorer,
  onOpenEmergencyModal,
  aiOpen,
  onToggleAI,
  darkMode,
  onToggleDark,
}) {
  const Icon = APP_ICONS[activeModule] || FileText;
  const appLabel = getModuleLabel(activeModule);
  const exportLabel =
    activeModule === 'docs'
      ? '.docx'
      : activeModule === 'sheets'
        ? '.xlsx'
        : activeModule === 'slides'
          ? '.pptx'
          : 'Print';

  return (
    <header className="no-print h-14 px-3 sm:px-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 z-20">
      {/* Left: Back to Home + App Identity + Sidebar Toggle + Editable Title */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition shrink-0"
          title="Back to All Apps"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">All Apps</span>
        </button>

        <button
          onClick={onToggleSidebar}
          className={`p-1.5 rounded-lg border transition shrink-0 ${
            sidebarOpen
              ? 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title={sidebarOpen ? 'Hide side panel' : 'Show files & style panel'}
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 shrink-0 pl-1">
          <div
            className="w-7 h-7 rounded-lg text-white flex items-center justify-center shadow-sm"
            style={{ backgroundColor: accentColor || '#2563eb' }}
          >
            <Icon className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm hidden md:inline tracking-tight">{appLabel}</span>
        </div>

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block mx-0.5" />

        <div className="flex items-center gap-2 min-w-0 flex-1 max-w-md">
          <input
            type="text"
            value={fileTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            disabled={!canEdit}
            aria-label="Document title"
            placeholder="Untitled"
            className="w-full bg-transparent font-semibold text-sm text-slate-900 dark:text-white px-2 py-1 rounded-md border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-brand-500 focus:bg-slate-50 dark:focus:bg-slate-950 focus:outline-none truncate disabled:opacity-80"
          />
          {dirty ? (
            <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap hidden sm:inline">
              Unsaved
            </span>
          ) : lastSaved ? (
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 hidden lg:inline-flex items-center gap-1 whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          ) : null}
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {canEdit && (
          <button
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 text-xs font-semibold transition disabled:opacity-60"
            title="Save changes (Ctrl+S)"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Save</span>
          </button>
        )}

        <button
          onClick={onOpenVersions}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Version history"
        >
          <History className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenPrint}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition"
          title="Print or Download A4 PDF (Black & White default)"
        >
          <Printer className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Print / PDF</span>
        </button>

        {activeModule !== 'emergency' && (
          <button
            onClick={onExport}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition"
            title={`Export as ${exportLabel}`}
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{exportLabel}</span>
          </button>
        )}

        <button
          onClick={onOpenDataExplorer}
          className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition"
          title="Inspect safe DB tools & audit logs"
        >
          <Database className="w-3.5 h-3.5" />
          <span>DB</span>
        </button>

        <button
          onClick={onToggleDark}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Toggle dark mode"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          onClick={onToggleAI}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
            aiOpen
              ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Ask AI</span>
        </button>

        <span
          className={`hidden xl:inline-flex items-center px-2 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
            ROLE_STYLES[user?.role] || ROLE_STYLES.staff
          }`}
        >
          {user?.role}
        </span>

        {activeModule !== 'emergency' && (
          <button
            onClick={onOpenEmergencyModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition"
            title="Quick Access Notes & Live Contacts"
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Notes</span>
          </button>
        )}
      </div>
    </header>
  );
}
