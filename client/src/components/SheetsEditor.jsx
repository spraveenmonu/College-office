import React, { useState } from 'react';
import { Plus, Trash2, Calculator, Sparkles, Sigma, TrendingUp, Eraser, BarChart3, Wallet, X } from 'lucide-react';
import { evaluateSheetCell, dataSetToSheet } from '../formatters.js';
import { autoAddTotalRow, cleanSheetGrid, analyzeSheetInsights, querySafeTool } from '../aiActions.js';

function colLetter(idx) {
  let s = '';
  let n = idx;
  while (n >= 0) {
    s = String.fromCharCode((n % 26) + 65) + s;
    n = Math.floor(n / 26) - 1;
  }
  return s;
}

export default function SheetsEditor({ content, canEdit, onChange, styleConfig, darkMode, onNotify }) {
  const fontFamily = styleConfig?.fontFamily;
  const fontSize = styleConfig?.fontSize ? `${styleConfig.fontSize}px` : undefined;
  const useCustomBg = styleConfig?.bgColor && !(darkMode && styleConfig.bgColor.toLowerCase() === '#ffffff');
  const useCustomText = styleConfig?.textColor && !(darkMode && styleConfig.textColor.toLowerCase() === '#0f172a');
  const accentColor = styleConfig?.accentColor || '#059669';
  const columns = content?.columns || ['Column A', 'Column B', 'Column C'];
  const rows = content?.rows || [['', '', '']];
  const [selected, setSelected] = useState({ r: 0, c: 0 });
  const [editing, setEditing] = useState(null);
  const [insights, setInsights] = useState(null);
  const notify = (msg) => (onNotify ? onNotify(msg) : null);

  const selectedRaw = rows[selected.r]?.[selected.c] ?? '';
  const selectedRef = `${colLetter(selected.c)}${selected.r + 2}`;

  function updateCell(rIdx, cIdx, val) {
    const nextRows = rows.map((row, ri) => (ri === rIdx ? row.map((cell, ci) => (ci === cIdx ? val : cell)) : row));
    onChange({ columns, rows: nextRows });
  }

  function updateHeader(cIdx, val) {
    const nextCols = columns.map((col, ci) => (ci === cIdx ? val : col));
    onChange({ columns: nextCols, rows });
  }

  function addRow() {
    onChange({ columns, rows: [...rows, columns.map(() => '')] });
  }

  function addColumn() {
    const nextCols = [...columns, `Column ${colLetter(columns.length)}`];
    const nextRows = rows.map((row) => [...row, '']);
    onChange({ columns: nextCols, rows: nextRows });
  }

  function deleteRow(rIdx) {
    if (rows.length <= 1) return;
    onChange({ columns, rows: rows.filter((_, i) => i !== rIdx) });
  }

  function deleteColumn(cIdx) {
    if (columns.length <= 1) return;
    onChange({
      columns: columns.filter((_, i) => i !== cIdx),
      rows: rows.map((row) => row.filter((_, i) => i !== cIdx)),
    });
  }

  function handleAutoTotal() {
    const result = autoAddTotalRow(columns, rows);
    onChange({ columns: result.columns, rows: result.rows });
    notify(result.addedCount ? `Added live =SUM totals for ${result.addedCount} column(s).` : 'No numeric columns detected for totals.');
  }

  function handleCleanGrid() {
    const result = cleanSheetGrid(columns, rows);
    onChange({ columns: result.columns, rows: result.rows });
    notify(`Grid cleaned${result.removedRows ? ` (removed ${result.removedRows} blank row(s))` : ''}.`);
  }

  function handleInsights() {
    setInsights(analyzeSheetInsights(columns, rows));
  }

  async function handleLoadBudget() {
    try {
      const res = await querySafeTool('get_budget', { quarter: 'Q4' });
      const sheet = dataSetToSheet(res);
      onChange(sheet);
      setInsights(analyzeSheetInsights(sheet.columns, sheet.rows));
      notify(`Loaded ${res.rowCount} Q4 budget rows with live totals.`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleLoadSales() {
    try {
      const res = await querySafeTool('get_sales', { month: '2026-11' });
      const sheet = dataSetToSheet(res);
      onChange(sheet);
      setInsights(analyzeSheetInsights(sheet.columns, sheet.rows));
      notify(`Loaded ${res.rowCount} Nov 2026 sales rows with live totals.`);
    } catch (err) {
      notify(err.message);
    }
  }

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 min-w-0 bg-slate-50 dark:bg-slate-950">
      {/* AI Spreadsheet Actions Bar */}
      <div className="no-print px-3 py-1.5 bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-slate-50 dark:from-emerald-950/35 dark:via-slate-900 dark:to-slate-900 border-b border-emerald-200/70 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 pr-1.5 shrink-0">
          <Sparkles className="w-3.5 h-3.5" /> Sheets AI
        </span>
        <button
          type="button"
          onClick={handleAutoTotal}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 hover:border-emerald-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <Sigma className="w-3 h-3 text-emerald-600" /> Auto-Total
        </button>
        <button
          type="button"
          onClick={handleInsights}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 hover:border-emerald-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <TrendingUp className="w-3 h-3 text-blue-600" /> Insights
        </button>
        <button
          type="button"
          onClick={handleLoadBudget}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 hover:border-emerald-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <Wallet className="w-3 h-3 text-amber-600" /> Load Q4 Budget
        </button>
        <button
          type="button"
          onClick={handleLoadSales}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 hover:border-emerald-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <BarChart3 className="w-3 h-3 text-indigo-600" /> Load Nov Sales
        </button>
        <button
          type="button"
          onClick={handleCleanGrid}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 hover:border-emerald-400 text-[11px] font-semibold whitespace-nowrap transition shadow-sm"
        >
          <Eraser className="w-3 h-3 text-slate-600 dark:text-slate-300" /> Clean Grid
        </button>
      </div>

      {/* Dismissible AI Insights Panel */}
      {insights && (
        <div className="no-print mx-4 mt-3 p-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Instant Sheet Insights
            </div>
            <ul className="space-y-0.5 text-slate-700 dark:text-slate-200">
              {insights.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
          </div>
          <button onClick={() => setInsights(null)} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Toolbar + Formula Bar */}
      <div className="px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 shrink-0">
        {canEdit && (
          <>
            <button
              onClick={addRow}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Row
            </button>
            <button
              onClick={addColumn}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Column
            </button>
            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
          </>
        )}

        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <span
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono font-bold text-white"
            style={{ backgroundColor: accentColor }}
          >
            <Calculator className="w-3.5 h-3.5" />
            {selectedRef}
          </span>
          <input
            type="text"
            value={selectedRaw}
            disabled={!canEdit}
            onChange={(e) => updateCell(selected.r, selected.c, e.target.value)}
            placeholder="Value or formula (e.g. =SUM(C2:C5) or =C2-D2)"
            className="flex-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <span className="text-[11px] text-slate-400 hidden xl:inline">
          Formulas: <code className="font-mono">=SUM</code>, <code className="font-mono">=AVG</code>, <code className="font-mono">=MIN</code>, <code className="font-mono">=MAX</code>, <code className="font-mono">=C2-D2</code>
        </span>
      </div>

      {/* Spreadsheet Grid */}
      <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain p-4 pb-12">
        <div
          className="w-full overflow-x-auto bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-sm"
          style={{
            fontFamily,
            backgroundColor: useCustomBg ? styleConfig.bgColor : undefined,
            borderTopWidth: '3px',
            borderTopColor: accentColor,
          }}
        >
          <table className="min-w-full w-max border-collapse" style={{ fontSize: fontSize || '12px' }}>
            <thead className="sticky top-0 z-10">
              {/* Excel column letters */}
              <tr className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                <th className="w-10 border-b border-r border-slate-300 dark:border-slate-700 p-1 text-center font-mono">#</th>
                {columns.map((_, cIdx) => (
                  <th
                    key={`letter-${cIdx}`}
                    className="border-b border-r border-slate-300 dark:border-slate-700 px-2 py-1 font-mono font-semibold text-center relative group min-w-[125px]"
                  >
                    <span>{colLetter(cIdx)}</span>
                    {canEdit && columns.length > 1 && (
                      <button
                        onClick={() => deleteColumn(cIdx)}
                        title={`Remove column ${colLetter(cIdx)}`}
                        className="opacity-0 group-hover:opacity-100 absolute right-1 top-1 p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-950 text-red-500 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </th>
                ))}
                <th className="w-8 border-b border-slate-300 dark:border-slate-700" />
              </tr>

              {/* Editable Header Row (Row 1) */}
              <tr className="bg-slate-50 dark:bg-slate-800/70">
                <td className="border-b border-r border-slate-300 dark:border-slate-700 text-center font-mono text-slate-400 bg-slate-100 dark:bg-slate-800">
                  1
                </td>
                {columns.map((col, cIdx) => (
                  <th key={`hdr-${cIdx}`} className="border-b border-r border-slate-300 dark:border-slate-700 p-0">
                    <input
                      type="text"
                      value={col}
                      disabled={!canEdit}
                      onChange={(e) => updateHeader(cIdx, e.target.value)}
                      className="w-full px-2.5 py-2 bg-transparent font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:bg-emerald-50/70 dark:focus:bg-emerald-950/40"
                    />
                  </th>
                ))}
                <td className="border-b border-slate-300 dark:border-slate-700" />
              </tr>
            </thead>

            <tbody>
              {rows.map((row, rIdx) => {
                const isTotalRow = String(row[0] || '').toUpperCase() === 'TOTAL';
                return (
                  <tr
                    key={`row-${rIdx}`}
                    className={
                      isTotalRow
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/25 font-bold'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="border-b border-r border-slate-200 dark:border-slate-700 text-center font-mono text-slate-400 bg-slate-100 dark:bg-slate-800/90">
                      {rIdx + 2}
                    </td>
                    {columns.map((_, cIdx) => {
                      const raw = row[cIdx] ?? '';
                      const isSel = selected.r === rIdx && selected.c === cIdx;
                      const isEdit = editing?.r === rIdx && editing?.c === cIdx;
                      const displayVal = String(raw).startsWith('=') ? evaluateSheetCell(raw, rows) : raw;
                      const isFormula = String(raw).startsWith('=');
                      return (
                        <td
                          key={`cell-${rIdx}-${cIdx}`}
                          onClick={() => setSelected({ r: rIdx, c: cIdx })}
                          onDoubleClick={() => canEdit && setEditing({ r: rIdx, c: cIdx })}
                          className={`border-b border-r border-slate-200 dark:border-slate-700 p-0 cursor-cell ${
                            isSel ? 'ring-2 ring-inset ring-emerald-500 z-10' : ''
                          }`}
                        >
                          {isEdit ? (
                            <input
                              type="text"
                              autoFocus
                              value={raw}
                              onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                              onBlur={() => setEditing(null)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === 'Escape') setEditing(null);
                              }}
                              className="w-full px-2.5 py-2 bg-white dark:bg-slate-950 font-mono focus:outline-none"
                            />
                          ) : (
                            <div
                              className={`px-2.5 py-2 min-h-[32px] truncate ${
                                isFormula ? 'font-semibold font-mono' : 'text-slate-800 dark:text-slate-100'
                              }`}
                              style={{
                                color: isFormula ? accentColor : useCustomText ? styleConfig.textColor : undefined,
                              }}
                              title={isFormula ? `Formula: ${raw}` : String(raw)}
                            >
                              {displayVal}
                            </div>
                          )}
                        </td>
                      );
                    })}
                    <td className="border-b border-slate-200 dark:border-slate-700 text-center">
                      {canEdit && rows.length > 1 && (
                        <button
                          onClick={() => deleteRow(rIdx)}
                          title="Delete row"
                          className="p-1 text-slate-300 hover:text-red-500 transition"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-2.5 text-xs text-slate-400">
          Double-click any cell or use the formula bar above to edit. Changes auto-calculate live and export cleanly to <strong className="text-slate-600 dark:text-slate-300">.xlsx</strong>.
        </div>
      </div>
    </div>
  );
}
