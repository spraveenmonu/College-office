import React from 'react';
import {
  FileText,
  Table2,
  Presentation,
  StickyNote,
  ArrowRight,
  Plus,
  Sparkles,
  Moon,
  Sun,
  LogOut,
  Database,
} from 'lucide-react';

const APP_CARDS = [
  {
    id: 'docs',
    title: 'Word',
    subtitle: 'Documents, Letters, Reports & Invoices',
    description: 'Full rich-text editor with tables, templates, custom fonts & colors, and .docx export.',
    icon: FileText,
    defaultAccent: '#2563eb',
    newLabel: 'New Document',
  },
  {
    id: 'sheets',
    title: 'Sheets',
    subtitle: 'Budgets, Sales Trackers & Inventory',
    description: 'Editable spreadsheet grid with live formulas (=SUM, =AVG, =C2-D2) and .xlsx export.',
    icon: Table2,
    defaultAccent: '#059669',
    newLabel: 'New Sheet',
  },
  {
    id: 'slides',
    title: 'PowerPoint',
    subtitle: 'Pitch Decks, Reviews & Onboarding',
    description: '16:9 visual slide editor with themes, KPI cards, bullets, and .pptx export.',
    icon: Presentation,
    defaultAccent: '#d97706',
    newLabel: 'New Presentation',
  },
  {
    id: 'emergency',
    title: 'Notes',
    subtitle: 'Quick Notes, Checklists & Contacts',
    description: 'Editable playbooks for Fire, Medical, IT Outage & Evacuation with verified hotlines.',
    icon: StickyNote,
    defaultAccent: '#dc2626',
    newLabel: 'New Note',
  },
];

export default function HomeHub({
  user,
  allFiles,
  appearance,
  darkMode,
  onToggleDark,
  onOpenApp,
  onCreateNewInApp,
  onOpenFile,
  onOpenDataExplorer,
  onOpenQuickNotes,
  onLogout,
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Clean Top Header */}
      <header className="h-16 px-4 sm:px-8 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-base leading-tight tracking-tight">Grace Office</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Choose an individual app to open &amp; edit</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenDataExplorer}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <Database className="w-3.5 h-3.5" /> DB Tools
          </button>

          <button
            onClick={onToggleDark}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Toggle dark mode"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenQuickNotes}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition"
          >
            <StickyNote className="w-3.5 h-3.5" /> Notes
          </button>

          <div className="hidden md:flex items-center gap-2 pl-2 ml-1 border-l border-slate-200 dark:border-slate-700">
            <div className="text-right leading-tight">
              <div className="text-xs font-bold">{user?.name}</div>
              <div className="text-[10px] uppercase font-semibold text-slate-400">{user?.role}</div>
            </div>
            <button
              onClick={onLogout}
              title="Sign out"
              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Launcher Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-10 space-y-8">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {user?.name?.split(' ')[0] || 'there'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Open <strong>Word</strong>, <strong>Sheets</strong>, <strong>PowerPoint</strong>, or <strong>Notes</strong> as its own dedicated editor. Everything is editable and saved automatically in your browser.
          </p>
        </div>

        {/* 4 Individual App Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {APP_CARDS.map((card) => {
            const Icon = card.icon;
            const accent = appearance?.[card.id]?.accentColor || card.defaultAccent;
            const modFiles = allFiles.filter((f) => f.module === card.id);
            const recent = modFiles.slice(0, 3);

            return (
              <div
                key={card.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
                style={{ borderTopWidth: '4px', borderTopColor: accent }}
              >
                <div className="p-6 flex-1 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0"
                        style={{ backgroundColor: accent }}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold leading-tight">{card.title}</h2>
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                          {card.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                      {modFiles.length} {modFiles.length === 1 ? 'file' : 'files'}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {card.description}
                  </p>

                  {/* Recent files directly inside this app card */}
                  {recent.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Recent in {card.title}
                      </div>
                      <div className="space-y-1">
                        {recent.map((f) => (
                          <button
                            key={f.id}
                            onClick={() => onOpenFile(card.id, f)}
                            className="w-full text-left px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-800 text-xs font-semibold flex items-center justify-between gap-2 transition"
                          >
                            <span className="truncate">{f.title}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-auto pt-3 flex items-center gap-2.5">
                    <button
                      onClick={() => onOpenApp(card.id)}
                      style={{ backgroundColor: accent }}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-bold hover:opacity-90 transition shadow-sm"
                    >
                      Open {card.title}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onCreateNewInApp(card.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      {card.newLabel}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
