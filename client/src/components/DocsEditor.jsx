import React, { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Highlighter,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Table as TableIcon,
  Undo2,
  Redo2,
  Plus,
  Trash2,
  Sparkles,
  Wand2,
  ListChecks,
  Mail,
  BarChart3,
} from 'lucide-react';
import {
  extractActionItemsHtml,
  formatAsMemoHtml,
  polishPlainText,
  summarizeToBullets,
  querySafeTool,
} from '../aiActions.js';
import { dataSetToHtml } from '../formatters.js';

function ToolBtn({ onClick, active, disabled, title, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-1.5 rounded-md transition text-xs flex items-center gap-1 ${
        active
          ? 'bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
      } disabled:opacity-35`}
    >
      {children}
    </button>
  );
}

export default function DocsEditor({ fileId, fileTitle, content, canEdit, onChange, styleConfig, darkMode, userName, onNotify }) {
  const fontFamily = styleConfig?.fontFamily;
  const fontSize = styleConfig?.fontSize ? `${styleConfig.fontSize}px` : undefined;
  const useCustomBg = styleConfig?.bgColor && !(darkMode && styleConfig.bgColor.toLowerCase() === '#ffffff');
  const useCustomText = styleConfig?.textColor && !(darkMode && styleConfig.textColor.toLowerCase() === '#0f172a');
  const accentColor = styleConfig?.accentColor || '#2563eb';
  const notify = (msg) => (onNotify ? onNotify(msg) : null);
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder: 'Start writing, pick a template, or ask the AI assistant to pull live database data...',
      }),
    ],
    content: content?.html || '<p></p>',
    editable: canEdit,
    onUpdate: ({ editor: ed }) => {
      onChange({ html: ed.getHTML() });
    },
  });

  // Sync external updates (switching files or AI inserts)
  useEffect(() => {
    if (!editor) return;
    const nextHtml = content?.html || '<p></p>';
    if (editor.getHTML() !== nextHtml) {
      editor.commands.setContent(nextHtml, false);
    }
  }, [fileId, content?.html, editor]);

  useEffect(() => {
    if (editor) editor.setEditable(Boolean(canEdit));
  }, [canEdit, editor]);

  if (!editor) return null;

  function handlePolish() {
    const plain = editor.getText().trim();
    if (!plain) return notify('Add some text first.');
    const polished = polishPlainText(plain);
    const html = `${editor.getHTML()}<hr/><h3>AI Polished Version</h3><p>${polished}</p>`;
    editor.commands.setContent(html, true);
    onChange({ html });
    notify('AI polished text added below.');
  }

  function handleSummarize() {
    const plain = editor.getText().trim();
    if (!plain) return notify('Add some text first.');
    const bullets = summarizeToBullets(plain);
    const html = `${editor.getHTML()}<hr/><h2>AI Executive Summary</h2><ul>${bullets.map((b) => `<li>${b}</li>`).join('')}</ul>`;
    editor.commands.setContent(html, true);
    onChange({ html });
    notify('Executive summary added!');
  }

  function handleActionItems() {
    const block = extractActionItemsHtml(editor.getHTML());
    const html = `${editor.getHTML()}<hr/>${block}`;
    editor.commands.setContent(html, true);
    onChange({ html });
    notify('AI action items table inserted.');
  }

  function handleFormatMemo() {
    const memo = formatAsMemoHtml(fileTitle, editor.getHTML(), userName);
    editor.commands.setContent(memo, true);
    onChange({ html: memo });
    notify('Formatted as official memo.');
  }

  async function handleInsertNovSales() {
    try {
      const res = await querySafeTool('get_sales', { month: '2026-11' });
      const block = dataSetToHtml(res);
      const html = `${editor.getHTML()}<hr/>${block}`;
      editor.commands.setContent(html, true);
      onChange({ html });
      notify(`Inserted ${res.rowCount} verified Nov 2026 sales rows.`);
    } catch (err) {
      notify(err.message);
    }
  }

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 min-w-0 bg-slate-100/70 dark:bg-slate-950">
      {/* AI Quick Actions Bar */}
      <div className="no-print px-3 py-1.5 bg-gradient-to-r from-brand-50/90 via-indigo-50/70 to-slate-50 dark:from-brand-950/40 dark:via-slate-900 dark:to-slate-900 border-b border-brand-200/60 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300 pr-1.5 shrink-0">
          <Sparkles className="w-3.5 h-3.5" /> Word AI
        </span>
        <button
          type="button"
          onClick={handlePolish}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-brand-200 dark:border-slate-700 hover:border-brand-400 text-[11px] font-semibold text-slate-700 dark:text-slate-100 whitespace-nowrap transition shadow-sm"
        >
          <Wand2 className="w-3 h-3 text-brand-600" /> Polish
        </button>
        <button
          type="button"
          onClick={handleSummarize}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-brand-200 dark:border-slate-700 hover:border-brand-400 text-[11px] font-semibold text-slate-700 dark:text-slate-100 whitespace-nowrap transition shadow-sm"
        >
          <AlignLeft className="w-3 h-3 text-emerald-600" /> Summarize
        </button>
        <button
          type="button"
          onClick={handleActionItems}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-brand-200 dark:border-slate-700 hover:border-brand-400 text-[11px] font-semibold text-slate-700 dark:text-slate-100 whitespace-nowrap transition shadow-sm"
        >
          <ListChecks className="w-3 h-3 text-indigo-600" /> Action Items
        </button>
        <button
          type="button"
          onClick={handleFormatMemo}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-brand-200 dark:border-slate-700 hover:border-brand-400 text-[11px] font-semibold text-slate-700 dark:text-slate-100 whitespace-nowrap transition shadow-sm"
        >
          <Mail className="w-3 h-3 text-amber-600" /> Format Memo
        </button>
        <button
          type="button"
          onClick={handleInsertNovSales}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-brand-200 dark:border-slate-700 hover:border-brand-400 text-[11px] font-semibold text-slate-700 dark:text-slate-100 whitespace-nowrap transition shadow-sm"
        >
          <BarChart3 className="w-3 h-3 text-blue-600" /> Insert Nov Sales
        </button>
      </div>

      {/* Formatting Toolbar */}
      <div className="no-print px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1 shrink-0">
        <ToolBtn onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo">
          <Undo2 className="w-4 h-4" />
        </ToolBtn>
        <ToolBtn onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo">
          <Redo2 className="w-4 h-4" />
        </ToolBtn>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

        <ToolBtn
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          active={editor.isActive('heading', { level: 1 })}
          title="Heading 1"
        >
          <Heading1 className="w-4 h-4" />
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          active={editor.isActive('heading', { level: 2 })}
          title="Heading 2"
        >
          <Heading2 className="w-4 h-4" />
        </ToolBtn>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

        <ToolBtn
          onClick={() => editor.chain().focus().toggleBold().run()}
          active={editor.isActive('bold')}
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().toggleItalic().run()}
          active={editor.isActive('italic')}
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          active={editor.isActive('underline')}
          title="Underline"
        >
          <UnderlineIcon className="w-4 h-4" />
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          active={editor.isActive('highlight')}
          title="Highlight"
        >
          <Highlighter className="w-4 h-4" />
        </ToolBtn>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

        <ToolBtn
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          active={editor.isActive({ textAlign: 'left' })}
          title="Align left"
        >
          <AlignLeft className="w-4 h-4" />
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          active={editor.isActive({ textAlign: 'center' })}
          title="Align center"
        >
          <AlignCenter className="w-4 h-4" />
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          active={editor.isActive({ textAlign: 'right' })}
          title="Align right"
        >
          <AlignRight className="w-4 h-4" />
        </ToolBtn>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

        <ToolBtn
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          active={editor.isActive('bulletList')}
          title="Bullet list"
        >
          <List className="w-4 h-4" />
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          active={editor.isActive('orderedList')}
          title="Numbered list"
        >
          <ListOrdered className="w-4 h-4" />
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          active={editor.isActive('blockquote')}
          title="Quote"
        >
          <Quote className="w-4 h-4" />
        </ToolBtn>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

        <ToolBtn
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          title="Insert 3x3 table"
        >
          <TableIcon className="w-4 h-4" />
          <span className="hidden xl:inline font-medium">Table</span>
        </ToolBtn>
        {editor.isActive('table') && (
          <>
            <ToolBtn onClick={() => editor.chain().focus().addRowAfter().run()} title="Add row">
              <Plus className="w-3.5 h-3.5" />
              <span>Row</span>
            </ToolBtn>
            <ToolBtn onClick={() => editor.chain().focus().addColumnAfter().run()} title="Add column">
              <Plus className="w-3.5 h-3.5" />
              <span>Col</span>
            </ToolBtn>
            <ToolBtn onClick={() => editor.chain().focus().deleteTable().run()} title="Delete table">
              <Trash2 className="w-3.5 h-3.5 text-red-500" />
            </ToolBtn>
          </>
        )}
      </div>

      {/* Paper Canvas */}
      <div className="flex-1 min-h-0 min-w-0 overflow-auto overscroll-contain p-4 sm:p-8 pb-20">
        <div
          className="max-w-4xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm px-6 sm:px-12 py-8 sm:py-10 text-slate-900 dark:text-slate-100 transition-colors overflow-x-auto"
          style={{
            fontFamily,
            fontSize,
            backgroundColor: useCustomBg ? styleConfig.bgColor : undefined,
            color: useCustomText ? styleConfig.textColor : undefined,
            borderTopWidth: '4px',
            borderTopColor: accentColor,
          }}
        >
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
