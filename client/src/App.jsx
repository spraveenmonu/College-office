import React, { useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest, getStoredUser, getStoredToken, clearSession } from './api.js';
import { dataSetToHtml, dataSetToSheet, dataSetToSlides, humanizeKey } from './formatters.js';
import { exportDocx, exportXlsx, exportPptx, exportPdf } from './exporters.js';
import { DOC_TEMPLATES, SHEET_TEMPLATES, SLIDE_TEMPLATES, NOTE_TEMPLATES } from './templates.js';
import {
  DEFAULT_MODULE_APPEARANCE,
  loadAppearance,
  saveAppearance,
  getModuleLabel,
} from './appearance.js';

import LoginScreen from './components/LoginScreen.jsx';
import HomeHub from './components/HomeHub.jsx';
import TopBar from './components/TopBar.jsx';
import Sidebar from './components/Sidebar.jsx';
import AskAIPanel from './components/AskAIPanel.jsx';
import DocsEditor from './components/DocsEditor.jsx';
import SheetsEditor from './components/SheetsEditor.jsx';
import SlidesEditor from './components/SlidesEditor.jsx';
import EmergencyNotes from './components/EmergencyNotes.jsx';
import EmergencyQuickModal from './components/EmergencyQuickModal.jsx';
import VersionHistoryModal from './components/VersionHistoryModal.jsx';
import DataExplorerModal from './components/DataExplorerModal.jsx';
import PrintModal from './components/PrintModal.jsx';

const EMERGENCY_CACHE_KEY = 'grace_office_emergency_offline_bundle';

const TEMPLATES_BY_MODULE = {
  docs: DOC_TEMPLATES,
  sheets: SHEET_TEMPLATES,
  slides: SLIDE_TEMPLATES,
  emergency: NOTE_TEMPLATES,
};

export default function App() {
  const [user, setUser] = useState(() => (getStoredToken() ? getStoredUser() : null));
  // null = Home App Hub launcher; 'docs' | 'sheets' | 'slides' | 'emergency' = dedicated single app
  const [activeModule, setActiveModule] = useState(null);
  const [allFiles, setAllFiles] = useState([]);
  const [files, setFiles] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState({ mode: 'hardcoded', model: 'Built-in Tool-Calling Engine' });

  const [emergencyBundle, setEmergencyBundle] = useState(() => {
    try {
      const raw = localStorage.getItem(EMERGENCY_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [offlineMode, setOfflineMode] = useState(false);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [dataExplorerOpen, setDataExplorerOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [toast, setToast] = useState('');

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('grace_office_dark') === 'true');
  const [appearance, setAppearance] = useState(() => loadAppearance());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('grace_office_dark', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    saveAppearance(appearance);
  }, [appearance]);

  const handleUpdateAppearance = useCallback((modId, patch) => {
    setAppearance((prev) => ({
      ...prev,
      [modId]: { ...prev[modId], ...patch },
    }));
  }, []);

  const handleResetAppearance = useCallback((modId) => {
    setAppearance((prev) => ({
      ...prev,
      [modId]: { ...DEFAULT_MODULE_APPEARANCE[modId] },
    }));
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }, []);

  const refreshAllFiles = useCallback(async () => {
    if (!user) return [];
    try {
      const data = await apiRequest('/api/files');
      setAllFiles(data.files || []);
      return data.files || [];
    } catch {
      return [];
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    apiRequest('/api/ai/status').then((d) => setAiStatus(d)).catch(() => {});
    apiRequest('/api/emergency/bundle')
      .then((bundle) => {
        setEmergencyBundle(bundle);
        setOfflineMode(false);
        localStorage.setItem(EMERGENCY_CACHE_KEY, JSON.stringify(bundle));
      })
      .catch(() => setOfflineMode(true));
    refreshAllFiles();
  }, [user, refreshAllFiles]);

  useEffect(() => {
    if (!getStoredToken()) return;
    apiRequest('/api/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => {
        clearSession();
        setUser(null);
      });
  }, []);

  const loadFiles = useCallback(
    async (mod = activeModule, q = searchQuery) => {
      if (!user || !mod) return [];
      try {
        const params = new URLSearchParams({ module: mod });
        if (q.trim()) params.set('q', q.trim());
        const data = await apiRequest(`/api/files?${params.toString()}`);
        setFiles(data.files || []);
        refreshAllFiles();
        return data.files || [];
      } catch {
        return [];
      }
    },
    [user, activeModule, searchQuery, refreshAllFiles],
  );

  const openFileById = useCallback(async (fileObj) => {
    if (!fileObj) return;
    try {
      const data = await apiRequest(`/api/files/${fileObj.id}`);
      setActiveFile(data.file);
      setDraftTitle(data.file.title);
      setDraftContent(data.file.content);
      setDirty(false);
      setLastSaved(data.file.updated_at);
    } catch {
      if (fileObj.content) {
        setActiveFile(fileObj);
        setDraftTitle(fileObj.title);
        setDraftContent(fileObj.content);
        setDirty(false);
      }
    }
  }, []);

  const skipAutoOpenRef = useRef(false);

  useEffect(() => {
    if (!user || !activeModule) return;
    let cancelled = false;
    (async () => {
      const list = await loadFiles(activeModule, searchQuery);
      if (cancelled) return;
      if (skipAutoOpenRef.current) {
        skipAutoOpenRef.current = false;
        return;
      }
      if (!activeFile || activeFile.module !== activeModule) {
        if (list.length > 0) {
          await openFileById(list[0]);
        } else {
          setActiveFile(null);
          setDraftTitle('');
          setDraftContent(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, activeModule]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user || !activeModule) return;
    const t = setTimeout(() => loadFiles(activeModule, searchQuery), 180);
    return () => clearTimeout(t);
  }, [searchQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = useCallback(
    async (overrideTitle, overrideContent, note = 'Saved changes') => {
      if (!activeFile) return;
      setSaving(true);
      try {
        const data = await apiRequest(`/api/files/${activeFile.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: overrideTitle ?? draftTitle,
            content: overrideContent ?? draftContent,
            note,
          }),
        });
        setActiveFile(data.file);
        setDraftTitle(data.file.title);
        setDirty(false);
        setLastSaved(data.file.updated_at);
        await loadFiles(activeModule, searchQuery);
        if (activeModule === 'emergency') {
          apiRequest('/api/emergency/bundle').then((b) => setEmergencyBundle(b)).catch(() => {});
        }
        showToast('Saved.');
      } catch (err) {
        showToast(`Save failed: ${err.message}`);
      } finally {
        setSaving(false);
      }
    },
    [activeFile, draftTitle, draftContent, activeModule, searchQuery, loadFiles, showToast],
  );

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSave]);

  async function createFile(mod, title, templateType, content) {
    try {
      const data = await apiRequest('/api/files', {
        method: 'POST',
        body: JSON.stringify({ title, module: mod, template_type: templateType, content, visibility: 'org' }),
      });
      setActiveModule(mod);
      setActiveFile(data.file);
      setDraftTitle(data.file.title);
      setDraftContent(data.file.content);
      setDirty(false);
      setLastSaved(data.file.updated_at);
      await loadFiles(mod, '');
      setSearchQuery('');
      if (mod === 'emergency') {
        apiRequest('/api/emergency/bundle').then((b) => setEmergencyBundle(b)).catch(() => {});
      }
      showToast(`Created "${data.file.title}"`);
      return data.file;
    } catch (err) {
      showToast(err.message);
      return null;
    }
  }

  async function handleCreateFromTemplate(mod, tpl) {
    const label = `${tpl.name} — ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    await createFile(mod, label, tpl.id, JSON.parse(JSON.stringify(tpl.content)));
  }

  async function handleCreateNewInApp(mod) {
    const list = TEMPLATES_BY_MODULE[mod] || DOC_TEMPLATES;
    await handleCreateFromTemplate(mod, list[0]);
  }

  async function handleDeleteFile(fileObj) {
    if (!window.confirm(`Delete "${fileObj.title}"?`)) return;
    try {
      await apiRequest(`/api/files/${fileObj.id}`, { method: 'DELETE' });
      const list = await loadFiles(activeModule, searchQuery);
      if (activeFile?.id === fileObj.id) {
        if (list.length > 0) openFileById(list[0]);
        else {
          setActiveFile(null);
          setDraftTitle('');
          setDraftContent(null);
        }
      }
      if (activeModule === 'emergency') {
        apiRequest('/api/emergency/bundle').then((b) => setEmergencyBundle(b)).catch(() => {});
      }
      showToast('Deleted.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleExport() {
    if (!activeFile) return;
    try {
      if (activeModule === 'docs') {
        await exportDocx(draftTitle, draftContent?.html || '');
        showToast('Exported Word (.docx) file.');
      } else if (activeModule === 'sheets') {
        exportXlsx(draftTitle, draftContent);
        showToast('Exported Excel (.xlsx) file.');
      } else if (activeModule === 'slides') {
        await exportPptx(draftTitle, draftContent);
        showToast('Exported PowerPoint (.pptx) file.');
      } else {
        setPrintOpen(true);
      }
    } catch (err) {
      showToast(`Export error: ${err.message}`);
    }
  }

  function handleDownloadPdf(opts) {
    if (!activeFile) return;
    try {
      exportPdf(
        draftTitle,
        activeModule,
        draftContent,
        { ...opts, accentColor: appearance?.[activeModule]?.accentColor || '#2563eb' },
        emergencyBundle?.contacts || [],
      );
      showToast(`Downloaded ${opts.paperSize.toUpperCase()} PDF (${opts.colorMode === 'bw' ? 'Black & White' : 'Color'}).`);
    } catch (err) {
      showToast(`PDF error: ${err.message}`);
    }
  }

  function handlePrintNow(opts) {
    // Apply chosen print mode (default 'bw' -> white page + pure black text in both light & dark mode)
    document.documentElement.setAttribute('data-print-mode', opts.colorMode || 'bw');

    // Inject dynamic @page size/orientation rule (default A4 portrait)
    let styleEl = document.getElementById('grace-dynamic-print-page');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'grace-dynamic-print-page';
      document.head.appendChild(styleEl);
    }
    const sizeCss = opts.paperSize === 'letter' ? 'letter' : opts.paperSize === 'legal' ? 'legal' : 'A4';
    const orientCss = opts.orientation === 'landscape' ? 'landscape' : 'portrait';
    styleEl.textContent = `@media print { @page { size: ${sizeCss} ${orientCss}; margin: 12mm; } }`;

    // Small tick so attributes apply cleanly before browser print snapshot
    setTimeout(() => {
      window.print();
    }, 60);
  }

  async function handleInsertIntoDoc(dataSet) {
    const htmlBlock = dataSetToHtml(dataSet);
    if (activeModule === 'docs' && activeFile) {
      const merged = { html: `${draftContent?.html || ''}\n<hr/>\n${htmlBlock}` };
      setDraftContent(merged);
      setDirty(true);
      await handleSave(draftTitle, merged, `Inserted ${dataSet.tool} data`);
    } else {
      const title = `${humanizeKey(dataSet.tool.replace(/^get_/, ''))} Report`;
      await createFile('docs', title, 'report', { html: `<h1>${title}</h1>\n${htmlBlock}` });
    }
  }

  async function handleCreateSheetFromData(dataSet) {
    const sheetData = dataSetToSheet(dataSet);
    const title = `${humanizeKey(dataSet.tool.replace(/^get_/, ''))} Sheet`;
    await createFile('sheets', title, 'sales', sheetData);
  }

  async function handleCreateSlidesFromData(dataSet) {
    const deck = dataSetToSlides(dataSet);
    const title = `${humanizeKey(dataSet.tool.replace(/^get_/, ''))} Deck`;
    await createFile('slides', title, 'monthly', deck);
  }

  async function handleTransformDoc(action) {
    if (activeModule !== 'docs' || !activeFile) return;
    const temp = document.createElement('div');
    temp.innerHTML = draftContent?.html || '';
    const plain = (temp.innerText || temp.textContent || '').trim();
    if (!plain) {
      showToast('Add some text to your document first.');
      return;
    }
    showToast(action === 'summarize' ? 'Summarizing document...' : 'Rewriting document...');
    try {
      const res = await apiRequest('/api/ai/transform', {
        method: 'POST',
        body: JSON.stringify({ text: plain, action }),
      });
      const sectionTitle = action === 'summarize' ? 'AI Summary' : 'AI Rewrite';
      const formatted = String(res.result || '')
        .split('\n')
        .filter((l) => l.trim())
        .map((l) => (l.trim().startsWith('- ') ? `<li>${l.trim().slice(2)}</li>` : `<p>${l.replace(/^###\s*/, '')}</p>`))
        .join('');
      const wrapped = formatted.includes('<li>') ? `<ul>${formatted}</ul>` : formatted;
      const next = { html: `${draftContent?.html || ''}\n<hr/>\n<h2>${sectionTitle}</h2>\n${wrapped}` };
      setDraftContent(next);
      setDirty(true);
      showToast(`${sectionTitle} appended! Click Save to keep.`);
    } catch (err) {
      showToast(err.message);
    }
  }

  function handleLogout() {
    clearSession();
    setUser(null);
    setActiveModule(null);
    setActiveFile(null);
    setFiles([]);
    setAllFiles([]);
  }

  if (!user) {
    return <LoginScreen onLogin={(u) => setUser(u)} />;
  }

  // HOME HUB: Clean Launcher for Individual Apps (NOT all crammed into one dashboard!)
  if (!activeModule) {
    return (
      <>
        <HomeHub
          user={user}
          allFiles={allFiles}
          appearance={appearance}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((v) => !v)}
          onOpenApp={(mod) => {
            setActiveModule(mod);
            setActiveFile(null);
            setSearchQuery('');
            setSidebarOpen(true);
          }}
          onCreateNewInApp={handleCreateNewInApp}
          onOpenFile={async (mod, fileObj) => {
            skipAutoOpenRef.current = true;
            setActiveModule(mod);
            setSearchQuery('');
            await openFileById(fileObj);
          }}
          onOpenDataExplorer={() => setDataExplorerOpen(true)}
          onOpenQuickNotes={() => setEmergencyModalOpen(true)}
          onLogout={handleLogout}
        />

        <EmergencyQuickModal
          open={emergencyModalOpen}
          onClose={() => setEmergencyModalOpen(false)}
          bundle={emergencyBundle}
          offlineMode={offlineMode}
          onOpenPlaybook={async (pb) => {
            setActiveModule('emergency');
            await openFileById(pb);
          }}
        />

        <DataExplorerModal
          open={dataExplorerOpen}
          onClose={() => setDataExplorerOpen(false)}
          userRole={user.role}
        />

        {toast && (
          <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-lg">
            {toast}
          </div>
        )}
      </>
    );
  }

  // INDIVIDUAL DEDICATED APP WORKSPACE (Word / Sheets / PowerPoint / Notes)
  const starterTemplates = TEMPLATES_BY_MODULE[activeModule] || [];
  const activeAccent = appearance?.[activeModule]?.accentColor || '#2563eb';

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopBar
        user={user}
        activeModule={activeModule}
        accentColor={activeAccent}
        fileTitle={draftTitle || ''}
        onTitleChange={(val) => {
          setDraftTitle(val);
          setDirty(true);
        }}
        canEdit={Boolean(activeFile)}
        dirty={dirty}
        saving={saving}
        lastSaved={lastSaved}
        onBackHome={() => {
          setActiveModule(null);
          setActiveFile(null);
          setAiOpen(false);
          refreshAllFiles();
        }}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onSave={() => handleSave()}
        onExport={handleExport}
        onOpenPrint={() => setPrintOpen(true)}
        onOpenVersions={() => setVersionsOpen(true)}
        onOpenDataExplorer={() => setDataExplorerOpen(true)}
        onOpenEmergencyModal={() => setEmergencyModalOpen(true)}
        aiOpen={aiOpen}
        onToggleAI={() => setAiOpen((v) => !v)}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((v) => !v)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {sidebarOpen && (
          <Sidebar
            activeModule={activeModule}
            files={files}
            activeFileId={activeFile?.id}
            onOpenFile={openFileById}
            onCreateFromTemplate={handleCreateFromTemplate}
            onDeleteFile={handleDeleteFile}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            appearance={appearance}
            onUpdateAppearance={handleUpdateAppearance}
            onResetAppearance={handleResetAppearance}
          />
        )}

        {/* Dedicated Full-Width Editable Workspace */}
        <main className="flex-1 min-w-0 min-h-0 h-full overflow-hidden flex flex-col">
          {!activeFile ? (
            <div className="h-full flex items-center justify-center p-8">
              <div className="text-center max-w-md space-y-4">
                <h2 className="text-lg font-bold">Create or open a {getModuleLabel(activeModule)} file</h2>
                <p className="text-sm text-slate-500">Pick a template to start editing right away:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {starterTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => handleCreateFromTemplate(activeModule, tpl)}
                      style={{ backgroundColor: activeAccent }}
                      className="px-3.5 py-2 rounded-lg text-white text-xs font-semibold hover:opacity-90"
                    >
                      + {tpl.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : activeModule === 'docs' ? (
            <DocsEditor
              fileId={activeFile.id}
              fileTitle={draftTitle}
              content={draftContent}
              canEdit={true}
              styleConfig={appearance.docs}
              darkMode={darkMode}
              userName={user?.name}
              onNotify={showToast}
              onChange={(next) => {
                setDraftContent(next);
                setDirty(true);
              }}
            />
          ) : activeModule === 'sheets' ? (
            <SheetsEditor
              content={draftContent}
              canEdit={true}
              styleConfig={appearance.sheets}
              darkMode={darkMode}
              onNotify={showToast}
              onChange={(next) => {
                setDraftContent(next);
                setDirty(true);
              }}
            />
          ) : activeModule === 'slides' ? (
            <SlidesEditor
              content={draftContent}
              canEdit={true}
              styleConfig={appearance.slides}
              darkMode={darkMode}
              onNotify={showToast}
              onChange={(next) => {
                setDraftContent(next);
                setDirty(true);
              }}
            />
          ) : (
            <EmergencyNotes
              file={activeFile}
              content={draftContent}
              canEdit={true}
              contacts={emergencyBundle?.contacts || []}
              incidents={emergencyBundle?.incidents || []}
              offlineMode={offlineMode}
              syncedAt={emergencyBundle?.syncedAt}
              styleConfig={appearance.emergency}
              darkMode={darkMode}
              onNotify={showToast}
              onChange={(next) => {
                setDraftContent(next);
                setDirty(true);
              }}
            />
          )}
        </main>

        {/* Optional Ask AI Drawer (opens only when clicked) */}
        {aiOpen && (
          <AskAIPanel
            user={user}
            activeModule={activeModule}
            aiStatus={aiStatus}
            onClose={() => setAiOpen(false)}
            onInsertIntoDoc={handleInsertIntoDoc}
            onCreateSheetFromData={handleCreateSheetFromData}
            onCreateSlidesFromData={handleCreateSlidesFromData}
            onTransformDoc={handleTransformDoc}
          />
        )}
      </div>

      {/* Modals */}
      <EmergencyQuickModal
        open={emergencyModalOpen}
        onClose={() => setEmergencyModalOpen(false)}
        bundle={emergencyBundle}
        offlineMode={offlineMode}
        onOpenPlaybook={async (pb) => {
          skipAutoOpenRef.current = true;
          setActiveModule('emergency');
          await openFileById(pb);
        }}
      />

      <VersionHistoryModal
        open={versionsOpen}
        onClose={() => setVersionsOpen(false)}
        fileId={activeFile?.id}
        canEdit={true}
        onRestored={(restoredFile) => {
          setActiveFile(restoredFile);
          setDraftContent(restoredFile.content);
          setDirty(false);
          showToast('Restored previous version.');
        }}
      />

      <DataExplorerModal
        open={dataExplorerOpen}
        onClose={() => setDataExplorerOpen(false)}
        userRole={user.role}
      />

      <PrintModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        activeModule={activeModule}
        fileTitle={draftTitle}
        onDownloadPdf={handleDownloadPdf}
        onPrint={handlePrintNow}
      />

      {toast && (
        <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
