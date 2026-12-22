import React, { useState } from 'react';
import { Plus, Trash2, Copy, ChevronUp, ChevronDown, Palette, Sparkles, BarChart3, Wallet, AlignLeft, X } from 'lucide-react';
import { draftDeckFromOutline, buildSummarySlide, querySafeTool } from '../aiActions.js';
import { dataSetToSlides } from '../formatters.js';

const THEMES = {
  indigo: {
    name: 'Indigo',
    bar: 'bg-brand-600',
    title: 'text-brand-700 dark:text-brand-300',
    card: 'bg-brand-50 dark:bg-brand-950/50 border-brand-200 dark:border-brand-800',
    swatch: 'bg-brand-600',
  },
  slate: {
    name: 'Slate',
    bar: 'bg-slate-800',
    title: 'text-slate-900 dark:text-slate-100',
    card: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700',
    swatch: 'bg-slate-800',
  },
  emerald: {
    name: 'Emerald',
    bar: 'bg-emerald-600',
    title: 'text-emerald-700 dark:text-emerald-300',
    card: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800',
    swatch: 'bg-emerald-600',
  },
  crimson: {
    name: 'Crimson',
    bar: 'bg-red-600',
    title: 'text-red-700 dark:text-red-300',
    card: 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800',
    swatch: 'bg-red-600',
  },
};

export default function SlidesEditor({ content, canEdit, onChange, styleConfig, darkMode, onNotify }) {
  const fontFamily = styleConfig?.fontFamily;
  const fontSize = styleConfig?.fontSize ? `${styleConfig.fontSize}px` : undefined;
  const useCustomBg = styleConfig?.bgColor && !(darkMode && styleConfig.bgColor.toLowerCase() === '#ffffff');
  const useCustomText = styleConfig?.textColor && !(darkMode && styleConfig.textColor.toLowerCase() === '#1e293b' || darkMode && styleConfig.textColor.toLowerCase() === '#0f172a');
  const accentColor = styleConfig?.accentColor || '#d97706';
  const slides = content?.slides || [
    { id: 's1', title: 'Untitled Slide', subtitle: '', bullets: ['Add key points here'], footer: 'Grace Office' },
  ];
  const themeKey = content?.theme && THEMES[content.theme] ? content.theme : 'indigo';
  const theme = THEMES[themeKey];
  const [activeIdx, setActiveIdx] = useState(0);
  const [draftOpen, setDraftOpen] = useState(false);
  const [draftTopic, setDraftTopic] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const notify = (msg) => (onNotify ? onNotify(msg) : null);

  const safeIdx = Math.min(activeIdx, Math.max(slides.length - 1, 0));
  const slide = slides[safeIdx];

  function updateSlide(patch) {
    const next = slides.map((s, i) => (i === safeIdx ? { ...s, ...patch } : s));
    onChange({ ...content, theme: themeKey, slides: next });
  }

  function addSlide() {
    const newSlide = {
      id: `s-${Date.now()}`,
      title: `Slide ${slides.length + 1}`,
      subtitle: 'Key takeaway',
      bullets: ['Point 1', 'Point 2'],
      footer: 'Grace Office',
    };
    const next = [...slides, newSlide];
    onChange({ ...content, theme: themeKey, slides: next });
    setActiveIdx(next.length - 1);
  }

  function duplicateSlide() {
    const copy = { ...slide, id: `s-${Date.now()}`, title: `${slide.title} (Copy)`, bullets: [...(slide.bullets || [])] };
    const next = [...slides.slice(0, safeIdx + 1), copy, ...slides.slice(safeIdx + 1)];
    onChange({ ...content, theme: themeKey, slides: next });
    setActiveIdx(safeIdx + 1);
  }

  function deleteSlide(idx) {
    if (slides.length <= 1) return;
    const next = slides.filter((_, i) => i !== idx);
    onChange({ ...content, theme: themeKey, slides: next });
    setActiveIdx(Math.max(0, Math.min(safeIdx, next.length - 1)));
  }

  function moveSlide(dir) {
    const target = safeIdx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [item] = next.splice(safeIdx, 1);
    next.splice(target, 0, item);
    onChange({ ...content, theme: themeKey, slides: next });
    setActiveIdx(target);
  }

  function handleBuildDraftDeck() {
    const newSlides = draftDeckFromOutline(draftTopic, draftNotes);
    onChange({ ...content, theme: themeKey, slides: newSlides });
    setActiveIdx(0);
    setDraftOpen(false);
    setDraftTopic('');
    setDraftNotes('');
    notify(`Drafted ${newSlides.length} slide(s) from your outline!`);
  }

  function handleSummarizeDeck() {
    const summarySlide = buildSummarySlide(slides);
    const next = [...slides, summarySlide];
    onChange({ ...content, theme: themeKey, slides: next });
    setActiveIdx(next.length - 1);
    notify('Added Executive Summary slide.');
  }

  function handleSmartTakeawaySlide() {
    const nextSlide = {
      id: `take-${Date.now()}`,
      title: `Action Plan — ${slide?.title || 'Key Points'}`,
      subtitle: 'Next Steps & Owners',
      bullets: [
        'Assign clear owner for each priority item',
        'Set target completion date and milestone review',
        'Confirm numbers against live company records',
      ],
      footer: 'Grace Office Action Plan',
    };
    const next = [...slides.slice(0, safeIdx + 1), nextSlide, ...slides.slice(safeIdx + 1)];
    onChange({ ...content, theme: themeKey, slides: next });
    setActiveIdx(safeIdx + 1);
    notify('Added Action Plan slide.');
  }

  async function handleBuildSalesDeck() {
    try {
      const res = await querySafeTool('get_sales', { month: '2026-11' });
      const deck = dataSetToSlides(res);
      onChange({ ...deck, theme: themeKey });
      setActiveIdx(0);
      notify(`Built ${deck.slides.length}-slide deck from Nov 2026 sales.`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleBuildBudgetDeck() {
    try {
      const res = await querySafeTool('get_budget', { quarter: 'Q4' });
      const deck = dataSetToSlides(res);
      onChange({ ...deck, theme: themeKey });
      setActiveIdx(0);
      notify(`Built ${deck.slides.length}-slide deck from Q4 budget.`);
    } catch (err) {
      notify(err.message);
    }
  }

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 min-w-0 bg-slate-100 dark:bg-slate-950">
      {/* AI PowerPoint Actions Bar */}
      <div className="no-print px-3 py-1.5 bg-gradient-to-r from-amber-50/90 via-orange-50/60 to-slate-50 dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900 border-b border-amber-200/70 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 pr-1.5 shrink-0">
          <Sparkles className="w-3.5 h-3.5" /> PowerPoint AI
        </span>
        <button
          type="button"
          onClick={() => setDraftOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 hover:border-amber-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <Sparkles className="w-3 h-3 text-amber-600" /> Draft from Outline
        </button>
        <button
          type="button"
          onClick={handleBuildSalesDeck}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 hover:border-amber-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <BarChart3 className="w-3 h-3 text-blue-600" /> Build Sales Deck
        </button>
        <button
          type="button"
          onClick={handleBuildBudgetDeck}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 hover:border-amber-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <Wallet className="w-3 h-3 text-emerald-600" /> Build Budget Deck
        </button>
        <button
          type="button"
          onClick={handleSmartTakeawaySlide}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 hover:border-amber-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <Plus className="w-3 h-3 text-indigo-600" /> Action Plan Slide
        </button>
        <button
          type="button"
          onClick={handleSummarizeDeck}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 hover:border-amber-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <AlignLeft className="w-3 h-3 text-slate-600 dark:text-slate-300" /> Summary Slide
        </button>
      </div>

      {/* Draft Deck Modal */}
      {draftOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Sparkles className="w-4 h-4 text-amber-500" /> Draft Slides from Outline
              </div>
              <button onClick={() => setDraftOpen(false)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Presentation Topic</label>
                <input
                  value={draftTopic}
                  onChange={(e) => setDraftTopic(e.target.value)}
                  placeholder="e.g., Q1 2027 Campus Upgrade Plan"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Bullet Points (one per line)</label>
                <textarea
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  rows={5}
                  placeholder={"Upgrade Wi-Fi in Block B\nInstall 4 new fire extinguishers\nTrain staff on Grace Office\nComplete audit by Feb 2027"}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDraftOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleBuildDraftDeck}
                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
              >
                Generate Slides
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          {canEdit && (
            <>
              <button
                onClick={addSlide}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-600 text-white hover:bg-brand-700 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Slide
              </button>
              <button
                onClick={duplicateSlide}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium"
                title="Duplicate slide"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => moveSlide(-1)}
                disabled={safeIdx === 0}
                className="p-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                title="Move up"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => moveSlide(1)}
                disabled={safeIdx === slides.length - 1}
                className="p-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                title="Move down"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {/* Theme picker */}
        <div className="flex items-center gap-2">
          <Palette className="w-3.5 h-3.5 text-slate-400" />
          <div className="flex items-center gap-1.5">
            {Object.entries(THEMES).map(([k, t]) => (
              <button
                key={k}
                disabled={!canEdit}
                onClick={() => onChange({ ...content, theme: k, slides })}
                title={`${t.name} theme`}
                className={`w-5 h-5 rounded-full ${t.swatch} transition ${
                  k === themeKey ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900 scale-110' : 'opacity-70 hover:opacity-100'
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-slate-500 ml-2 font-medium">
            Slide {safeIdx + 1} / {slides.length}
          </span>
        </div>
      </div>

      {/* Main Layout: Slide Strip + 16:9 Stage */}
      <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden">
        {/* Thumbnails */}
        <div className="w-40 sm:w-44 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-y-auto overscroll-contain min-h-0 p-2.5 pb-12 space-y-2 shrink-0 hidden sm:block">
          {slides.map((s, idx) => (
            <div
              key={s.id || idx}
              onClick={() => setActiveIdx(idx)}
              className={`group relative rounded-lg border-2 cursor-pointer overflow-hidden transition bg-white dark:bg-slate-950 ${
                idx === safeIdx ? 'border-brand-500 shadow-sm' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              <div className={`h-1.5 ${theme.bar}`} />
              <div className="p-2 min-h-[70px]">
                <div className="text-[10px] font-bold text-slate-400 mb-0.5">{idx + 1}</div>
                <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100 line-clamp-2 leading-tight">
                  {s.title || 'Untitled'}
                </div>
                <div className="text-[9px] text-slate-400 line-clamp-1 mt-0.5">{s.subtitle}</div>
              </div>
              {canEdit && slides.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSlide(idx);
                  }}
                  title="Delete slide"
                  className="opacity-0 group-hover:opacity-100 absolute top-2 right-1 p-1 rounded bg-white/90 dark:bg-slate-900/90 text-red-500 hover:bg-red-50 transition"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Canvas Editor */}
        <div className="flex-1 min-h-0 min-w-0 overflow-auto overscroll-contain p-4 sm:p-8 pb-20 flex flex-col items-center">
          <div
            className="w-full max-w-4xl min-w-[320px] min-h-[420px] aspect-[16/9] my-auto bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800 flex flex-col shrink-0"
            style={{
              fontFamily,
              backgroundColor: useCustomBg ? styleConfig.bgColor : undefined,
            }}
          >
            <div className="h-2.5 w-full rounded-t-2xl shrink-0" style={{ backgroundColor: accentColor }} />

            <div className="flex-1 p-6 sm:p-10 flex flex-col gap-4">
              <input
                type="text"
                disabled={!canEdit}
                value={slide.title || ''}
                onChange={(e) => updateSlide({ title: e.target.value })}
                placeholder="Slide Title"
                style={{ color: accentColor }}
                className="text-2xl sm:text-3xl font-bold bg-transparent focus:outline-none border-b border-transparent focus:border-slate-300 dark:focus:border-slate-700 pb-1"
              />

              <input
                type="text"
                disabled={!canEdit}
                value={slide.subtitle || ''}
                onChange={(e) => updateSlide({ subtitle: e.target.value })}
                placeholder="Subtitle or key takeaway..."
                className="text-sm sm:text-base text-slate-500 dark:text-slate-400 bg-transparent focus:outline-none border-b border-transparent focus:border-slate-200 dark:focus:border-slate-700 pb-1"
              />

              {/* Optional KPI cards (generated by AI or preset) */}
              {Array.isArray(slide.kpi) && slide.kpi.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-1">
                  {slide.kpi.slice(0, 3).map((k, kIdx) => (
                    <div key={kIdx} className={`rounded-xl border px-4 py-3 ${theme.card}`}>
                      <div className={`text-xl font-bold ${theme.title}`}>{k.value}</div>
                      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">{k.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Editable Bullets */}
              <div className="flex-1 space-y-2 pt-1">
                {(slide.bullets || []).map((b, bIdx) => (
                  <div key={bIdx} className="flex items-start gap-2.5 group">
                    <span className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ backgroundColor: accentColor }} />
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={b}
                      onChange={(e) => {
                        const nextBullets = [...(slide.bullets || [])];
                        nextBullets[bIdx] = e.target.value;
                        updateSlide({ bullets: nextBullets });
                      }}
                      style={{
                        fontSize,
                        color: useCustomText ? styleConfig.textColor : undefined,
                      }}
                      className="flex-1 bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none border-b border-transparent focus:border-slate-200 dark:focus:border-slate-700"
                    />
                    {canEdit && (slide.bullets || []).length > 1 && (
                      <button
                        onClick={() => updateSlide({ bullets: (slide.bullets || []).filter((_, i) => i !== bIdx) })}
                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {canEdit && (
                  <button
                    onClick={() => updateSlide({ bullets: [...(slide.bullets || []), 'New bullet point'] })}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline pt-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add bullet point
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
                <input
                  type="text"
                  disabled={!canEdit}
                  value={slide.footer || ''}
                  onChange={(e) => updateSlide({ footer: e.target.value })}
                  placeholder="Footer text"
                  className="bg-transparent focus:outline-none w-1/2"
                />
                <span>
                  {safeIdx + 1} / {slides.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
