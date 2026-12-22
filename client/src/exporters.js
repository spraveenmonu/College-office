import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType } from 'docx';
import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import { evaluateSheetCell } from './formatters.js';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function safeName(title, ext) {
  const base = String(title || 'grace-office-file')
    .replace(/[^a-z0-9-_ ]/gi, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase();
  return `${base || 'grace-office-file'}.${ext}`;
}

export async function exportDocx(title, html) {
  const container = document.createElement('div');
  container.innerHTML = html || '';
  const children = [];

  for (const node of container.childNodes) {
    if (node.nodeType !== 1) continue;
    const tag = node.tagName.toLowerCase();
    const text = (node.innerText || node.textContent || '').trim();

    if (tag === 'h1') {
      children.push(new Paragraph({ text, heading: HeadingLevel.HEADING_1, spacing: { after: 160 } }));
    } else if (tag === 'h2') {
      children.push(new Paragraph({ text, heading: HeadingLevel.HEADING_2, spacing: { before: 180, after: 100 } }));
    } else if (tag === 'h3') {
      children.push(new Paragraph({ text, heading: HeadingLevel.HEADING_3, spacing: { before: 140, after: 80 } }));
    } else if (tag === 'ul' || tag === 'ol') {
      for (const li of node.querySelectorAll('li')) {
        children.push(
          new Paragraph({
            text: (li.innerText || li.textContent || '').trim(),
            bullet: { level: 0 },
            spacing: { after: 60 },
          }),
        );
      }
    } else if (tag === 'table') {
      const trs = Array.from(node.querySelectorAll('tr'));
      if (trs.length > 0) {
        const tableRows = trs.map(
          (tr, rowIdx) =>
            new TableRow({
              children: Array.from(tr.querySelectorAll('th, td')).map(
                (cell) =>
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: (cell.innerText || cell.textContent || '').trim(),
                            bold: rowIdx === 0 || cell.tagName.toLowerCase() === 'th',
                            size: 20,
                          }),
                        ],
                      }),
                    ],
                  }),
              ),
            }),
        );
        children.push(new Table({ rows: tableRows, width: { size: 100, type: WidthType.PERCENTAGE } }));
        children.push(new Paragraph({ text: '', spacing: { after: 120 } }));
      }
    } else if (text) {
      children.push(new Paragraph({ children: [new TextRun({ text, size: 22 })], spacing: { after: 100 } }));
    }
  }

  if (children.length === 0) {
    children.push(new Paragraph({ text: title || 'Empty document' }));
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, safeName(title, 'docx'));
}

export function exportXlsx(title, content) {
  const columns = content?.columns || [];
  const rows = content?.rows || [];
  const evaluated = rows.map((row) =>
    row.map((cell) => {
      const val = evaluateSheetCell(cell, rows);
      const cleaned = String(val).replace(/[$,]/g, '').trim();
      if (cleaned !== '' && !Number.isNaN(Number(cleaned)) && !/^0\d+/.test(cleaned)) {
        return Number(cleaned);
      }
      return val;
    }),
  );
  const aoa = [columns, ...evaluated];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = columns.map((c) => ({ wch: Math.max(14, String(c).length + 4) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  XLSX.writeFile(wb, safeName(title, 'xlsx'));
}

const THEME_PALETTES = {
  indigo: { bg: 'F8FAFC', primary: '2948ED', accent: '1E293B', muted: '64748B', card: 'EEF4FF' },
  slate: { bg: 'FFFFFF', primary: '0F172A', accent: '334155', muted: '64748B', card: 'F1F5F9' },
  emerald: { bg: 'F0FDF4', primary: '047857', accent: '064E3B', muted: '475569', card: 'DCFCE7' },
  crimson: { bg: 'FEF2F2', primary: 'B91C1C', accent: '7F1D1D', muted: '475569', card: 'FEE2E2' },
};

export async function exportPptx(title, content) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = title || 'Presentation';

  const palette = THEME_PALETTES[content?.theme] || THEME_PALETTES.indigo;
  const slides = content?.slides || [];

  slides.forEach((s, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: palette.bg };

    // Top accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 10,
      h: 0.14,
      fill: { color: palette.primary },
    });

    slide.addText(s.title || `Slide ${idx + 1}`, {
      x: 0.65,
      y: 0.55,
      w: 8.7,
      h: 0.8,
      fontSize: 28,
      bold: true,
      color: palette.primary,
    });

    if (s.subtitle) {
      slide.addText(s.subtitle, {
        x: 0.65,
        y: 1.32,
        w: 8.7,
        h: 0.45,
        fontSize: 15,
        color: palette.muted,
      });
    }

    let bulletStartY = 1.95;

    if (Array.isArray(s.kpi) && s.kpi.length > 0) {
      const cardW = 2.7;
      s.kpi.slice(0, 3).forEach((item, kIdx) => {
        const x = 0.65 + kIdx * 2.95;
        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y: 1.9,
          w: cardW,
          h: 1.1,
          fill: { color: palette.card },
          line: { color: palette.primary, width: 1 },
        });
        slide.addText(String(item.value || ''), {
          x: x + 0.15,
          y: 2.02,
          w: cardW - 0.3,
          h: 0.5,
          fontSize: 22,
          bold: true,
          color: palette.primary,
        });
        slide.addText(String(item.label || ''), {
          x: x + 0.15,
          y: 2.55,
          w: cardW - 0.3,
          h: 0.32,
          fontSize: 11,
          color: palette.muted,
        });
      });
      bulletStartY = 3.25;
    }

    const bullets = (s.bullets || []).filter(Boolean);
    if (bullets.length > 0) {
      slide.addText(
        bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true, paraSpaceAfter: 10 } })),
        {
          x: 0.65,
          y: bulletStartY,
          w: 8.7,
          h: 3.1,
          fontSize: 15,
          color: palette.accent,
          valign: 'top',
        },
      );
    }

    slide.addText(`${s.footer || 'Grace Office'}  |  ${idx + 1} / ${slides.length}`, {
      x: 0.65,
      y: 5.15,
      w: 8.7,
      h: 0.3,
      fontSize: 9,
      color: palette.muted,
      align: 'right',
    });
  });

  await pptx.writeFile({ fileName: safeName(title, 'pptx') });
}
