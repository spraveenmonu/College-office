import React, { useState, useEffect } from 'react';
import { X, Printer, Download, Check } from 'lucide-react';
import { getModuleLabel } from '../appearance.js';

export default function PrintModal({ open, onClose, activeModule, fileTitle, onDownloadPdf, onPrint }) {
  const [paperSize, setPaperSize] = useState('a4'); // Default: A4
  const [orientation, setOrientation] = useState('portrait');
  const [colorMode, setColorMode] = useState('bw'); // Default: Black & White

  useEffect(() => {
    if (open) {
      // Always reset to clean requested defaults: A4 + Black & White
      setPaperSize('a4');
      setColorMode('bw');
      setOrientation(activeModule === 'slides' ? 'landscape' : 'portrait');
    }
  }, [open, activeModule]);

  if (!open) return null;

  const opts = { paperSize, orientation, colorMode };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-slate-700 dark:text-slate-200" />
            <h2 className="font-bold text-sm">Print &amp; Download PDF</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <strong className="text-slate-800 dark:text-slate-100">{getModuleLabel(activeModule)}:</strong>{' '}
            {fileTitle || 'Untitled'}
          </div>

          {/* Color Mode (Default: Black & White) */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Print Color
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setColorMode('bw')}
                className={`p-3 rounded-xl border-2 text-left transition ${
                  colorMode === 'bw'
                    ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="w-5 h-5 rounded-full bg-white border-2 border-black inline-block" />
                  {colorMode === 'bw' && <Check className="w-4 h-4 text-slate-900 dark:text-white" />}
                </div>
                <div className="text-xs font-bold mt-2">Black &amp; White</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Default • White page, black text</div>
              </button>

              <button
                type="button"
                onClick={() => setColorMode('color')}
                className={`p-3 rounded-xl border-2 text-left transition ${
                  colorMode === 'color'
                    ? 'border-brand-600 bg-brand-50 dark:bg-brand-950/50'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-600 via-emerald-500 to-amber-500 inline-block" />
                  {colorMode === 'color' && <Check className="w-4 h-4 text-brand-600 dark:text-brand-400" />}
                </div>
                <div className="text-xs font-bold mt-2">Color</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">White page with accent colors</div>
              </button>
            </div>
          </div>

          {/* Paper Size (Default: A4) & Orientation */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Paper Size
              </label>
              <select
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="a4">A4 (Default — 210×297 mm)</option>
                <option value="letter">Letter (8.5×11 in)</option>
                <option value="legal">Legal (8.5×14 in)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Orientation
              </label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
          </div>

          {/* Explicit White Page / Black Text Preview */}
          <div className="rounded-xl p-3 border border-slate-300 bg-white text-black flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div
                className="text-xs font-bold"
                style={{ color: colorMode === 'color' ? '#1d4ed8' : '#000000' }}
              >
                Print Preview ({paperSize.toUpperCase()} • {orientation})
              </div>
              <div className="text-[11px] text-black">
                {colorMode === 'bw'
                  ? 'Pure white background & pure black text (works in Dark & Light mode).'
                  : 'Pure white background with color accents (works in Dark & Light mode).'}
              </div>
            </div>
            <div
              className="w-8 h-10 rounded border border-black shrink-0 flex flex-col justify-center gap-1 px-1.5 bg-white"
              aria-hidden="true"
            >
              <span
                className="h-1 w-full rounded-sm"
                style={{ backgroundColor: colorMode === 'color' ? '#2563eb' : '#000000' }}
              />
              <span className="h-0.5 w-full bg-black" />
              <span className="h-0.5 w-4/5 bg-black" />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onDownloadPdf(opts);
                onClose();
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-xs font-bold transition"
            >
              <Download className="w-4 h-4" />
              Download PDF ({paperSize.toUpperCase()})
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onPrint(opts);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition"
            >
              <Printer className="w-4 h-4" />
              Print Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
