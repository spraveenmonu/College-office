import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType } from 'docx';
import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import { jsPDF } from 'jspdf';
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

function hexToRgb(hex) {
  const clean = String(hex || '#2563eb').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Generates and downloads a real PDF file directly in the browser.
 * Defaults: paperSize = 'a4', orientation = 'portrait', colorMode = 'bw'.
 * Always uses a pure white page (#FFFFFF) and pure black body text (#000000)
 * in BOTH light and dark mode!
 */
export function exportPdf(title, moduleName, content, options = {}, contacts = []) {
  const paperSize = options.paperSize || 'a4';
  const orientation = options.orientation || (moduleName === 'slides' ? 'landscape' : 'portrait');
  const isColor = options.colorMode === 'color';
  const accentRgb = isColor ? hexToRgb(options.accentColor || '#2563eb') : [0, 0, 0];

  const doc = new jsPDF({ orientation, unit: 'mm', format: paperSize });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = margin;

  const paintWhitePage = () => {
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageW, pageH, 'F');
    doc.setTextColor(0, 0, 0);
  };

  const ensureSpace = (needed = 8) => {
    if (y + needed > pageH - margin) {
      doc.addPage(paperSize, orientation);
      paintWhitePage();
      y = margin;
    }
  };

  const writeWrapped = (text, size = 10, bold = false, rgb = [0, 0, 0], gap = 2.5) => {
    const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    const lines = doc.splitTextToSize(clean, contentW);
    const lineH = size * 0.45;
    for (const line of lines) {
      ensureSpace(lineH + 1);
      doc.text(line, margin, y);
      y += lineH;
    }
    y += gap;
  };

  const drawSimpleTable = (headers, dataRows) => {
    if (!headers.length) return;
    const colW = contentW / headers.length;
    const rowH = 7;
    doc.setFontSize(8.2);

    const drawHeader = () => {
      ensureSpace(rowH + 2);
      if (isColor) {
        doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
        doc.setTextColor(255, 255, 255);
      } else {
        doc.setFillColor(240, 240, 240);
        doc.setTextColor(0, 0, 0);
      }
      doc.setDrawColor(isColor ? accentRgb[0] : 0, isColor ? accentRgb[1] : 0, isColor ? accentRgb[2] : 0);
      doc.setFont('helvetica', 'bold');
      headers.forEach((h, ci) => {
        const x = margin + ci * colW;
        doc.rect(x, y, colW, rowH, 'FD');
        doc.text(String(h ?? '').slice(0, 22), x + 1.5, y + 4.8);
      });
      y += rowH;
    };

    drawHeader();
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    dataRows.forEach((row) => {
      if (y + rowH > pageH - margin) {
        doc.addPage(paperSize, orientation);
        paintWhitePage();
        y = margin;
        drawHeader();
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0, 0, 0);
      }
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(0, 0, 0);
      headers.forEach((_, ci) => {
        const x = margin + ci * colW;
        doc.rect(x, y, colW, rowH, 'D');
        doc.text(String(row[ci] ?? '').slice(0, 24), x + 1.5, y + 4.8);
      });
      y += rowH;
    });
    y += 4;
  };

  paintWhitePage();

  // Top accent rule (black in B&W mode, module color in Color mode)
  doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.setLineWidth(isColor ? 1.2 : 0.6);
  doc.line(margin, y, pageW - margin, y);
  y += 6;

  writeWrapped(title || 'Grace Office Document', 16, true, accentRgb, 4);

  if (moduleName === 'docs') {
    const tmp = document.createElement('div');
    tmp.innerHTML = content?.html || '';
    for (const node of tmp.childNodes) {
      if (node.nodeType !== 1) continue;
      const tag = node.tagName.toLowerCase();
      if (tag === 'h1') writeWrapped(node.textContent, 14, true, accentRgb, 3);
      else if (tag === 'h2') writeWrapped(node.textContent, 12, true, accentRgb, 2.5);
      else if (tag === 'h3') writeWrapped(node.textContent, 11, true, [0, 0, 0], 2);
      else if (tag === 'ul' || tag === 'ol') {
        Array.from(node.querySelectorAll('li')).forEach((li, idx) => {
          const prefix = tag === 'ol' ? `${idx + 1}. ` : '• ';
          writeWrapped(prefix + (li.textContent || ''), 9.5, false, [0, 0, 0], 1.5);
        });
        y += 2;
      } else if (tag === 'table') {
        const trs = Array.from(node.querySelectorAll('tr'));
        if (trs.length > 0) {
          const headers = Array.from(trs[0].querySelectorAll('th, td')).map((c) => c.textContent?.trim() || '');
          const dataRows = trs.slice(1).map((tr) => Array.from(tr.querySelectorAll('th, td')).map((c) => c.textContent?.trim() || ''));
          drawSimpleTable(headers, dataRows);
        }
      } else if (tag === 'hr') {
        ensureSpace(4);
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.3);
        doc.line(margin, y, pageW - margin, y);
        y += 4;
      } else {
        writeWrapped(node.textContent, 9.8, false, [0, 0, 0], 2.5);
      }
    }
  } else if (moduleName === 'sheets') {
    const cols = content?.columns || [];
    const rawRows = content?.rows || [];
    const evalRows = rawRows.map((row) => row.map((cell) => evaluateSheetCell(cell, rawRows)));
    drawSimpleTable(cols, evalRows);
  } else if (moduleName === 'slides') {
    const slides = content?.slides || [];
    slides.forEach((s, idx) => {
      if (idx > 0) {
        doc.addPage(paperSize, orientation);
        paintWhitePage();
        y = margin;
        doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
        doc.setLineWidth(isColor ? 1.2 : 0.6);
        doc.line(margin, y, pageW - margin, y);
        y += 6;
      }
      writeWrapped(`Slide ${idx + 1}: ${s.title || 'Untitled'}`, 16, true, accentRgb, 3);
      if (s.subtitle) writeWrapped(s.subtitle, 11, false, [0, 0, 0], 4);
      if (Array.isArray(s.kpi) && s.kpi.length > 0) {
        writeWrapped(s.kpi.map((k) => `${k.label}: ${k.value}`).join('   |   '), 10.5, true, [0, 0, 0], 4);
      }
      (s.bullets || []).filter(Boolean).forEach((b) => writeWrapped(`• ${b}`, 10.5, false, [0, 0, 0], 2.5));
      if (s.footer) {
        doc.setFontSize(8.5);
        doc.setTextColor(0, 0, 0);
        doc.text(String(s.footer), margin, pageH - 10);
      }
    });
  } else {
    // Notes
    const cat = String(content?.category || 'notes').toUpperCase();
    const sev = String(content?.severity || 'INFO').toUpperCase();
    writeWrapped(`Category: ${cat}   |   Priority: ${sev}`, 9.5, true, [0, 0, 0], 3);
    if (content?.summary) writeWrapped(content.summary, 10, false, [0, 0, 0], 3);
    if (content?.assemblyPoint) writeWrapped(`Location / Assembly Point: ${content.assemblyPoint}`, 10, true, [0, 0, 0], 4);
    writeWrapped('Action Checklist', 11.5, true, accentRgb, 2);
    (content?.steps || []).forEach((s, i) => writeWrapped(`${i + 1}. ${s}`, 9.8, false, [0, 0, 0], 2));
    if (content?.equipmentLocations) {
      y += 2;
      writeWrapped(`Equipment / Details: ${content.equipmentLocations}`, 9.5, false, [0, 0, 0], 2.5);
    }
    if (content?.notes) writeWrapped(`Additional Notes: ${content.notes}`, 9.5, false, [0, 0, 0], 4);
    if (Array.isArray(contacts) && contacts.length > 0) {
      const catMatches = contacts.filter((c) => c.category === content?.category || c.priority === 1).slice(0, 6);
      if (catMatches.length > 0) {
        writeWrapped('Verified Contacts', 11.5, true, accentRgb, 2);
        drawSimpleTable(
          ['Name', 'Role', 'Phone', 'Availability'],
          catMatches.map((c) => [c.name, c.role, c.phone, c.availability]),
        );
      }
    }
  }

  // Page numbering footer (pure black text)
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0);
    doc.text(`Grace Office • ${paperSize.toUpperCase()} (${isColor ? 'Color' : 'Black & White'})`, margin, pageH - 6);
    doc.text(`Page ${p} of ${totalPages}`, pageW - margin, pageH - 6, { align: 'right' });
  }

  doc.save(safeName(title, 'pdf'));
}
