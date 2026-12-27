import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileText,
  Highlighter,
  Keyboard,
  Loader2,
  Maximize2,
  Minimize2,
  MoreVertical,
  MousePointer2,
  NotebookPen,
  PanelLeft,
  PanelRight,
  PenTool,
  Printer,
  Redo2,
  RotateCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useReader } from '../context/ReaderContext';
import {
  downloadDocumentBlob,
  getDocumentFile,
  getExtractedPages,
} from '../services/documentDb';
import {
  extractPdfOutline,
  extractTxtOutline,
  formatFileSize,
  pdfjsLib,
} from '../services/pdfProcessor';
import {
  DocumentAnnotation,
  DocumentOutlineItem,
  ReaderTool,
  TxtFont,
  TxtTheme,
} from '../types/reader';
import { PdfPageCanvas, PdfThumbnail } from '../components/reader/PdfPageCanvas';
import { PomodoroWidget } from '../components/reader/PomodoroWidget';
import { ReaderRightPanel, RightPanelTab } from '../components/reader/ReaderRightPanel';
import { ThemeToggle } from '../components/ThemeToggle';

const ZOOM_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export const ReaderPage: React.FC = () => {
  const { documentId } = useParams();
  const { showToast } = useApp();
  const {
    documents,
    bookmarks,
    annotations,
    readerSettings,
    updateReaderSettings,
    toggleFavourite,
    markDocumentCompleted,
    recordReadingProgress,
    addReadingTime,
    addBookmark,
    updateBookmark,
    removeBookmark,
    addAnnotation,
    removeAnnotation,
    restoreAnnotationsForDoc,
    createDocNote,
  } = useReader();

  const doc = useMemo(() => documents.find((d) => d.id === documentId), [documents, documentId]);

  // Document loading state
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pagesText, setPagesText] = useState<string[]>([]);
  const [outline, setOutline] = useState<DocumentOutlineItem[]>([]);

  // View state
  const [currentPage, setCurrentPage] = useState(doc?.currentPage ?? 1);
  const [pageInput, setPageInput] = useState(String(doc?.currentPage ?? 1));
  const [scale, setScale] = useState(1.1);
  const [rotation, setRotation] = useState(0);
  const [tool, setTool] = useState<ReaderTool>('select');
  const [activeTab, setActiveTab] = useState<RightPanelTab>('notes');
  const [focusMode, setFocusMode] = useState(false);
  const [splitStudyMode, setSplitStudyMode] = useState(false);
  const [showControlsInFocus, setShowControlsInFocus] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [propsOpen, setPropsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [selectionPos, setSelectionPos] = useState<{ x: number; y: number } | null>(null);
  const [saveStatus, setSaveStatus] = useState<'Saved' | 'Saving…'>('Saved');
  const [editingBmId, setEditingBmId] = useState<string | null>(null);
  const [editingBmLabel, setEditingBmLabel] = useState('');

  // Undo/Redo stacks for annotations
  const [undoStack, setUndoStack] = useState<DocumentAnnotation[][]>([]);
  const [redoStack, setRedoStack] = useState<DocumentAnnotation[][]>([]);

  const canvasScrollRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const docId = doc?.id ?? '';

  // Load real PDF/TXT blob & extracted text from IndexedDB
  useEffect(() => {
    if (!doc) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    setLoading(true);
    setLoadError(null);
    setPdfDoc(null);

    (async () => {
      try {
        const [fileRec, textRec] = await Promise.all([
          getDocumentFile(doc.id),
          getExtractedPages(doc.id),
        ]);
        if (cancelled) return;
        if (!fileRec) {
          setLoadError('Document file was not found in browser storage. Please re-upload it from Documents.');
          setLoading(false);
          return;
        }
        const safeText = textRec ?? [];
        setPagesText(safeText);

        if (doc.kind === 'pdf') {
          loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(fileRec.buffer.slice(0)) });
          const loadedPdf = await loadingTask.promise;
          if (cancelled) {
            await loadingTask.destroy();
            return;
          }
          setPdfDoc(loadedPdf);
          const pdfOutline = await extractPdfOutline(loadedPdf);
          if (!cancelled) setOutline(pdfOutline);
        } else {
          setOutline(extractTxtOutline(safeText));
        }

        const startPage = Math.max(1, Math.min(doc.pageCount, doc.currentPage || 1));
        setCurrentPage(startPage);
        setPageInput(String(startPage));
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load document.');
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      loadingTask?.destroy().catch(() => {});
    };
  }, [doc?.id]);

  // Active reading time tracking (pauses when tab is hidden)
  useEffect(() => {
    if (!docId || loading || loadError) return;
    let lastActive = Date.now();
    const markActive = () => {
      lastActive = Date.now();
    };
    window.addEventListener('pointerdown', markActive, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });
    window.addEventListener('scroll', markActive, { passive: true });

    const interval = window.setInterval(() => {
      const idleMs = Date.now() - lastActive;
      if (document.visibilityState === 'visible' && idleMs < 120_000) {
        addReadingTime(docId, 5);
      }
    }, 5000);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('scroll', markActive);
    };
  }, [docId, loading, loadError, addReadingTime]);

  const docAnnotations = useMemo(
    () => annotations.filter((a) => a.documentId === docId),
    [annotations, docId]
  );

  const docBookmarks = useMemo(
    () => bookmarks.filter((b) => b.documentId === docId).sort((a, b) => a.page - b.page),
    [bookmarks, docId]
  );

  const searchMatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    const results: { page: number; snippet: string }[] = [];
    pagesText.forEach((txt, idx) => {
      const lower = txt.toLowerCase();
      const pos = lower.indexOf(q);
      if (pos !== -1) {
        const start = Math.max(0, pos - 36);
        const end = Math.min(txt.length, pos + q.length + 54);
        results.push({
          page: idx + 1,
          snippet: `${start > 0 ? '…' : ''}${txt.slice(start, end)}${end < txt.length ? '…' : ''}`,
        });
      }
    });
    return results.slice(0, 40);
  }, [searchTerm, pagesText]);

  const flashSaving = useCallback(() => {
    setSaveStatus('Saving…');
    window.setTimeout(() => setSaveStatus('Saved'), 450);
  }, []);

  const jumpToPage = useCallback(
    (page: number) => {
      if (!doc) return;
      const target = Math.max(1, Math.min(doc.pageCount, page));
      setCurrentPage(target);
      setPageInput(String(target));
      recordReadingProgress(doc.id, target, doc.pageCount);
      flashSaving();

      if (readerSettings.viewMode === 'continuous' && canvasScrollRef.current) {
        const el = canvasScrollRef.current.querySelector(`[data-page-number="${target}"]`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        canvasScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [doc, recordReadingProgress, readerSettings.viewMode, flashSaving]
  );

  const pushUndo = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-20), docAnnotations]);
    setRedoStack([]);
  }, [docAnnotations]);

  const handleAddDrawing = useCallback(
    (page: number, points: { x: number; y: number }[]) => {
      if (!doc) return;
      pushUndo();
      addAnnotation({
        documentId: doc.id,
        kind: 'draw',
        page,
        color: '#496F96',
        strokeWidth: 1,
        points,
      });
      flashSaving();
    },
    [doc, pushUndo, addAnnotation, flashSaving]
  );

  const handleEraseAnnotation = useCallback(
    (id: string) => {
      pushUndo();
      removeAnnotation(id);
      flashSaving();
    },
    [pushUndo, removeAnnotation, flashSaving]
  );

  const handleUndo = () => {
    if (!doc || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, docAnnotations]);
    setUndoStack((u) => u.slice(0, -1));
    restoreAnnotationsForDoc(doc.id, prev);
  };

  const handleRedo = () => {
    if (!doc || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, docAnnotations]);
    setRedoStack((r) => r.slice(0, -1));
    restoreAnnotationsForDoc(doc.id, next);
  };

  const handleFitWidth = () => {
    const w = canvasScrollRef.current?.clientWidth ?? 800;
    const next = Math.max(0.5, Math.min(2.2, Number(((w - 64) / 612).toFixed(2))));
    setScale(next);
  };

  const handleFitPage = () => {
    const h = canvasScrollRef.current?.clientHeight ?? 700;
    const next = Math.max(0.45, Math.min(2, Number(((h - 48) / 792).toFixed(2))));
    setScale(next);
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement && rootRef.current) {
      rootRef.current.requestFullscreen?.().catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleQuickBookmark = useCallback(() => {
    if (!doc) return;
    addBookmark(doc.id, currentPage, `Page ${currentPage}`, selectedText.slice(0, 80) || undefined);
    showToast(`Bookmarked page ${currentPage}`, 'success');
    flashSaving();
  }, [doc, currentPage, selectedText, addBookmark, showToast, flashSaving]);

  const handleHighlightSelection = useCallback(() => {
    if (!doc || !selectedText.trim()) {
      setTool((t) => (t === 'highlight' ? 'select' : 'highlight'));
      return;
    }
    pushUndo();
    addAnnotation({
      documentId: doc.id,
      kind: 'highlight',
      page: currentPage,
      text: selectedText.trim().slice(0, 240),
      color: '#EBCB7A',
    });
    showToast('Selection highlighted', 'success');
    setSelectionPos(null);
    flashSaving();
  }, [doc, selectedText, currentPage, pushUndo, addAnnotation, showToast, flashSaving]);

  const handleAddSelectionToNotes = () => {
    if (!doc || !selectedText.trim()) return;
    createDocNote({
      documentId: doc.id,
      title: `Excerpt — Page ${currentPage}`,
      content: `> ${selectedText.trim()}\n\n`,
      category: 'personal',
      pinned: false,
      sourcePage: currentPage,
      sourceExcerpt: selectedText.trim().slice(0, 140),
    });
    setActiveTab('notes');
    updateReaderSettings({ toolsOpen: true });
    setSelectionPos(null);
    showToast('Added excerpt to Notes', 'success');
  };

  // Capture text selection for floating contextual toolbar
  const handleMouseUp = () => {
    const sel = window.getSelection();
    const txt = sel?.toString().trim() ?? '';
    if (txt.length > 2) {
      const range = sel?.getRangeAt(0);
      const rect = range?.getBoundingClientRect();
      setSelectedText(txt);
      if (rect) {
        setSelectionPos({
          x: Math.max(120, Math.min(window.innerWidth - 180, rect.left + rect.width / 2)),
          y: Math.max(64, rect.top - 48),
        });
      }
    } else {
      setSelectionPos(null);
    }
  };

  // Keyboard Shortcuts
  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (focusMode) setFocusMode(false);
        else if (splitStudyMode) setSplitStudyMode(false);
        else if (searchOpen) setSearchOpen(false);
        else if (moreMenuOpen) setMoreMenuOpen(false);
        else if (propsOpen) setPropsOpen(false);
        else if (shortcutsOpen) setShortcutsOpen(false);
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowRight') jumpToPage(currentPage + 1);
      else if (e.key === 'ArrowLeft') jumpToPage(currentPage - 1);
      else if (e.key.toLowerCase() === 'f') setFocusMode((v) => !v);
      else if (e.key.toLowerCase() === 'n') {
        setActiveTab('notes');
        updateReaderSettings({ toolsOpen: true });
      } else if (e.key.toLowerCase() === 's') {
        setActiveTab('summary');
        updateReaderSettings({ toolsOpen: true });
      } else if (e.key.toLowerCase() === 'q') {
        setActiveTab('quiz');
        updateReaderSettings({ toolsOpen: true });
      } else if (e.key.toLowerCase() === 'b') {
        handleQuickBookmark();
      } else if (e.key.toLowerCase() === 'h') {
        handleHighlightSelection();
      } else if (e.key === '+' || e.key === '=') {
        setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))));
      } else if (e.key === '-') {
        setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))));
      } else if (e.key === '?') {
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    doc,
    currentPage,
    focusMode,
    splitStudyMode,
    searchOpen,
    moreMenuOpen,
    propsOpen,
    shortcutsOpen,
    jumpToPage,
    handleQuickBookmark,
    handleHighlightSelection,
    updateReaderSettings,
  ]);

  if (!doc) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-canvas text-ink p-6 gap-4 text-center">
        <FileText className="h-10 w-10 text-ink-muted" />
        <h1 className="font-display font-bold text-xl">Document not found</h1>
        <p className="text-sm text-ink-muted max-w-sm">
          This document may have been deleted or hasn’t been uploaded yet.
        </p>
        <Link
          to="/documents"
          className="h-10 px-5 rounded-btn bg-primary text-primary-foreground text-sm font-medium inline-flex items-center"
        >
          Back to Documents
        </Link>
      </div>
    );
  }

  const pagesToRender = useMemo(() => {
    if (readerSettings.viewMode === 'single') return [currentPage];
    if (readerSettings.viewMode === 'double') {
      const start = currentPage % 2 === 0 ? currentPage - 1 : currentPage;
      const arr = [start];
      if (start + 1 <= doc.pageCount) arr.push(start + 1);
      return arr;
    }
    return Array.from({ length: doc.pageCount }, (_, i) => i + 1);
  }, [readerSettings.viewMode, currentPage, doc.pageCount]);

  const txtThemeCls: Record<TxtTheme, string> = {
    light: 'bg-white text-[#202124]',
    dark: 'bg-[#1D2126] text-[#E9EDF1]',
    sepia: 'bg-[#F8F3E6] text-[#3B3022]',
  };

  const txtFontCls: Record<TxtFont, string> = {
    sans: 'font-sans',
    serif: 'font-serif',
    mono: 'font-mono',
  };

  const renderOutlineItems = (items: DocumentOutlineItem[], depth = 0) =>
    items.map((item, idx) => (
      <div key={`${item.title}-${idx}`}>
        <button
          type="button"
          onClick={() => jumpToPage(item.page)}
          style={{ paddingLeft: 10 + depth * 12 }}
          className={`w-full text-left pr-2 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
            currentPage === item.page
              ? 'bg-pastel-sky-soft text-pastel-sky-ink font-medium'
              : 'text-ink-muted hover:text-ink hover:bg-surface-secondary'
          }`}
        >
          <span className="truncate">{item.title}</span>
          <span className="font-mono text-[10px] opacity-75 shrink-0">{item.page}</span>
        </button>
        {item.items && item.items.length > 0 && renderOutlineItems(item.items, depth + 1)}
      </div>
    ));

  const showLeftSidebar = !focusMode && !splitStudyMode && readerSettings.sidebarOpen;
  const showRightPanel = !focusMode && (splitStudyMode || readerSettings.toolsOpen);

  return (
    <div
      ref={rootRef}
      className="h-screen flex flex-col bg-[#EEF0F3] dark:bg-[#14171B] text-ink overflow-hidden"
      onMouseMove={(e) => {
        if (focusMode) setShowControlsInFocus(e.clientY < 64);
      }}
    >
      {/* Top Document Control Toolbar */}
      <header
        className={`h-14 px-2.5 md:px-4 border-b border-border bg-surface flex items-center justify-between gap-2 shrink-0 z-30 transition-all ${
          focusMode && !showControlsInFocus ? '-mt-14 opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        {/* LEFT SECTION */}
        <div className="flex items-center gap-1.5 min-w-0">
          <Link
            to="/documents"
            title="Back to Documents"
            aria-label="Back to Documents"
            className="h-8 w-8 rounded-btn hover:bg-surface-secondary inline-flex items-center justify-center text-ink-muted hover:text-ink shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <button
            type="button"
            title="Toggle left sidebar"
            aria-label="Toggle left sidebar"
            onClick={() => updateReaderSettings({ sidebarOpen: !readerSettings.sidebarOpen })}
            className={`hidden sm:inline-flex h-8 w-8 rounded-btn items-center justify-center shrink-0 ${
              readerSettings.sidebarOpen ? 'bg-surface-secondary text-ink' : 'text-ink-muted hover:bg-surface-secondary'
            }`}
          >
            <PanelLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0 hidden sm:block max-w-[180px] lg:max-w-[220px]">
            <p className="text-xs font-semibold text-ink truncate" title={doc.title}>
              {doc.title}
            </p>
            <p className="text-[10px] text-ink-muted truncate">
              {saveStatus} · {doc.readingProgress}%
            </p>
          </div>
          <button
            type="button"
            title={doc.favourite ? 'Remove favourite' : 'Favourite document'}
            onClick={() => toggleFavourite(doc.id)}
            className={`h-8 w-8 rounded-btn hover:bg-surface-secondary inline-flex items-center justify-center shrink-0 ${
              doc.favourite ? 'text-amber-500' : 'text-ink-muted'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${doc.favourite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* CENTRE SECTION */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title="Previous page"
            aria-label="Previous page"
            disabled={currentPage <= 1}
            onClick={() => jumpToPage(currentPage - 1)}
            className="h-8 w-7 rounded-btn hover:bg-surface-secondary inline-flex items-center justify-center text-ink disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <input
            type="text"
            aria-label="Current page number"
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value)}
            onBlur={() => {
              const n = Number(pageInput);
              if (Number.isFinite(n) && n >= 1) jumpToPage(n);
              else setPageInput(String(currentPage));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const n = Number(pageInput);
                if (Number.isFinite(n) && n >= 1) jumpToPage(n);
              }
            }}
            className="w-10 h-7 rounded border border-border bg-canvas text-center font-mono text-xs text-ink"
          />
          <span className="text-xs text-ink-muted font-mono px-0.5">/ {doc.pageCount}</span>
          <button
            type="button"
            title="Next page"
            aria-label="Next page"
            disabled={currentPage >= doc.pageCount}
            onClick={() => jumpToPage(currentPage + 1)}
            className="h-8 w-7 rounded-btn hover:bg-surface-secondary inline-flex items-center justify-center text-ink disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {doc.kind === 'pdf' && (
            <>
              <span className="h-4 w-px bg-border mx-1 hidden md:block" />
              <button
                type="button"
                title="Zoom out (-)"
                onClick={() => setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))))}
                className="hidden md:inline-flex h-8 w-7 rounded-btn hover:bg-surface-secondary items-center justify-center text-ink-muted hover:text-ink"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <select
                aria-label="Zoom level"
                value={ZOOM_PRESETS.includes(scale) ? scale : 'custom'}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === 'width') handleFitWidth();
                  else if (v === 'page') handleFitPage();
                  else setScale(Number(v));
                }}
                className="hidden md:block h-7 px-1.5 rounded border border-border bg-canvas font-mono text-[11px] text-ink"
              >
                {ZOOM_PRESETS.map((z) => (
                  <option key={z} value={z}>{Math.round(z * 100)}%</option>
                ))}
                {!ZOOM_PRESETS.includes(scale) && (
                  <option value="custom">{Math.round(scale * 100)}%</option>
                )}
                <option value="width">Fit width</option>
                <option value="page">Fit page</option>
              </select>
              <button
                type="button"
                title="Zoom in (+)"
                onClick={() => setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))))}
                className="hidden md:inline-flex h-8 w-7 rounded-btn hover:bg-surface-secondary items-center justify-center text-ink-muted hover:text-ink"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Rotate 90°"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="hidden lg:inline-flex h-8 w-7 rounded-btn hover:bg-surface-secondary items-center justify-center text-ink-muted hover:text-ink"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>

              <span className="h-4 w-px bg-border mx-1 hidden lg:block" />
              {(
                [
                  ['select', MousePointer2, 'Select text'],
                  ['highlight', Highlighter, 'Highlight (H)'],
                  ['draw', PenTool, 'Freehand draw'],
                  ['eraser', Eraser, 'Erase annotation'],
                ] as [ReaderTool, typeof MousePointer2, string][]
              ).map(([t, Icon, label]) => (
                <button
                  key={t}
                  type="button"
                  title={label}
                  onClick={() => setTool(t)}
                  className={`hidden lg:inline-flex h-8 w-8 rounded-btn items-center justify-center ${
                    tool === t ? 'bg-pastel-sky-soft text-pastel-sky-ink' : 'text-ink-muted hover:bg-surface-secondary hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
              <button
                type="button"
                title="Undo"
                disabled={undoStack.length === 0}
                onClick={handleUndo}
                className="hidden xl:inline-flex h-8 w-7 rounded-btn hover:bg-surface-secondary items-center justify-center text-ink-muted disabled:opacity-30"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Redo"
                disabled={redoStack.length === 0}
                onClick={handleRedo}
                className="hidden xl:inline-flex h-8 w-7 rounded-btn hover:bg-surface-secondary items-center justify-center text-ink-muted disabled:opacity-30"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>

        {/* RIGHT SECTION */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('summary');
              updateReaderSettings({ toolsOpen: true });
            }}
            title="AI Summarize (S)"
            className="hidden sm:inline-flex items-center gap-1 h-8 px-2.5 rounded-btn bg-pastel-lavender-soft text-pastel-lavender-ink text-xs font-medium hover:opacity-90"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Summarize</span>
          </button>

          <PomodoroWidget documentId={doc.id} />

          <button
            type="button"
            title="Search inside document"
            onClick={() => setSearchOpen(!searchOpen)}
            className={`h-8 w-8 rounded-btn inline-flex items-center justify-center ${
              searchOpen ? 'bg-pastel-sky-soft text-pastel-sky-ink' : 'text-ink-muted hover:bg-surface-secondary hover:text-ink'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title="Toggle Focus Mode (F)"
            onClick={() => setFocusMode(!focusMode)}
            className="hidden sm:inline-flex h-8 w-8 rounded-btn items-center justify-center text-ink-muted hover:bg-surface-secondary hover:text-ink"
          >
            {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            title="Toggle study panel"
            onClick={() => updateReaderSettings({ toolsOpen: !readerSettings.toolsOpen })}
            className={`h-8 w-8 rounded-btn inline-flex items-center justify-center ${
              readerSettings.toolsOpen ? 'bg-surface-secondary text-ink' : 'text-ink-muted hover:bg-surface-secondary'
            }`}
          >
            <PanelRight className="h-4 w-4" />
          </button>

          <ThemeToggle className="hidden md:inline-flex !h-8 !w-8" />

          {/* More Options */}
          <div className="relative">
            <button
              type="button"
              title="More options"
              aria-label="More options"
              onClick={() => setMoreMenuOpen(!moreMenuOpen)}
              className="h-8 w-8 rounded-btn hover:bg-surface-secondary inline-flex items-center justify-center text-ink-muted hover:text-ink"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            {moreMenuOpen && (
              <div className="absolute right-0 top-10 w-56 rounded-2xl border border-border bg-surface shadow-popover p-1.5 z-50 text-xs space-y-0.5">
                <p className="px-2 py-1 text-[10px] font-medium text-ink-muted">View mode</p>
                {(['single', 'double', 'continuous'] as const).map((vm) => (
                  <button
                    key={vm}
                    type="button"
                    onClick={() => {
                      updateReaderSettings({ viewMode: vm });
                      setMoreMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex items-center justify-between text-ink capitalize"
                  >
                    <span>{vm} view</span>
                    {readerSettings.viewMode === vm && <Check className="h-3.5 w-3.5 text-primary" />}
                  </button>
                ))}
                <div className="border-t border-border my-1" />
                <button
                  type="button"
                  onClick={() => {
                    updateReaderSettings({ showAnnotations: !readerSettings.showAnnotations });
                    setMoreMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex items-center gap-2 text-ink"
                >
                  {readerSettings.showAnnotations ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {readerSettings.showAnnotations ? 'Hide annotations' : 'Show annotations'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSplitStudyMode(!splitStudyMode);
                    setActiveTab('notes');
                    setMoreMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex items-center gap-2 text-ink"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {splitStudyMode ? 'Exit Split Study Mode' : 'Split Study Mode'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    markDocumentCompleted(doc.id);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex items-center gap-2 text-ink"
                >
                  <Check className="h-3.5 w-3.5 text-primary" />
                  {doc.completed ? 'Mark as Unread' : 'Mark as Completed'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleToggleFullscreen();
                    setMoreMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex items-center gap-2 text-ink"
                >
                  <Maximize2 className="h-3.5 w-3.5" /> Fullscreen
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadDocumentBlob(doc.id, doc.fileName);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex items-center gap-2 text-ink"
                >
                  <Download className="h-3.5 w-3.5" /> Download original
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                    setMoreMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex items-center gap-2 text-ink"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPropsOpen(true);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex items-center gap-2 text-ink"
                >
                  <FileText className="h-3.5 w-3.5" /> Document properties
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShortcutsOpen(true);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex items-center gap-2 text-ink"
                >
                  <Keyboard className="h-3.5 w-3.5" /> Keyboard shortcuts (?)
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Search Bar Drawer */}
      {searchOpen && (
        <div className="bg-surface border-b border-border px-4 py-2 flex flex-wrap items-center gap-3 z-20">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-3.5 w-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search text inside document…"
              className="w-full h-8 pl-8 pr-3 rounded-btn border border-border bg-canvas text-xs text-ink"
            />
          </div>
          <span className="text-xs text-ink-muted">
            {searchTerm.trim() ? `${searchMatches.length} page match(es)` : 'Type to search'}
          </span>
          {searchMatches.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto max-w-xl">
              {searchMatches.slice(0, 8).map((m) => (
                <button
                  key={m.page}
                  type="button"
                  onClick={() => jumpToPage(m.page)}
                  className="px-2 py-1 rounded bg-pastel-sky-soft text-pastel-sky-ink font-mono text-[11px] shrink-0"
                >
                  p.{m.page}
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={() => setSearchOpen(false)} className="ml-auto text-ink-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main 3-Column Body */}
      <div className="flex-1 flex min-h-0 relative">
        {/* LEFT SIDEBAR: Pages / Contents / Bookmarks */}
        {showLeftSidebar && (
          <aside className="hidden md:flex flex-col w-[228px] shrink-0 bg-surface border-r border-border overflow-hidden">
            <div className="p-2 border-b border-border grid grid-cols-3 gap-1">
              {(
                [
                  ['pages', 'Pages'],
                  ['contents', 'Contents'],
                  ['bookmarks', 'Bookmarks'],
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => updateReaderSettings({ sidebarTab: tabId })}
                  className={`h-8 rounded-btn text-[11px] font-medium transition-colors ${
                    readerSettings.sidebarTab === tabId
                      ? 'bg-pastel-sky-soft text-pastel-sky-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
              {readerSettings.sidebarTab === 'pages' && (
                doc.kind === 'pdf' && pdfDoc ? (
                  Array.from({ length: doc.pageCount }, (_, i) => i + 1).map((p) => (
                    <PdfThumbnail
                      key={p}
                      pdfDoc={pdfDoc}
                      pageNumber={p}
                      active={p === currentPage}
                      onClick={() => jumpToPage(p)}
                    />
                  ))
                ) : (
                  Array.from({ length: doc.pageCount }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => jumpToPage(p)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
                        p === currentPage
                          ? 'border-secondary bg-pastel-sky-soft/60 text-pastel-sky-ink font-medium'
                          : 'border-border bg-canvas text-ink-muted hover:text-ink'
                      }`}
                    >
                      <span className="font-mono">Section {p}</span>
                      <p className="text-[10px] truncate mt-0.5 opacity-80">{pagesText[p - 1]?.slice(0, 48)}</p>
                    </button>
                  ))
                )
              )}

              {readerSettings.sidebarTab === 'contents' && (
                outline.length > 0 ? (
                  renderOutlineItems(outline)
                ) : (
                  <p className="text-xs text-ink-muted p-3 text-center">
                    No table of contents detected in this document.
                  </p>
                )
              )}

              {readerSettings.sidebarTab === 'bookmarks' && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleQuickBookmark}
                    className="w-full h-8 rounded-btn border border-border bg-canvas text-xs font-medium text-ink hover:bg-surface-secondary inline-flex items-center justify-center gap-1.5"
                  >
                    <Bookmark className="h-3.5 w-3.5 text-amber-500" />
                    Bookmark Page {currentPage}
                  </button>
                  {docBookmarks.length === 0 ? (
                    <p className="text-xs text-ink-muted text-center py-4">No bookmarks yet.</p>
                  ) : (
                    docBookmarks.map((bm) => (
                      <div key={bm.id} className="rounded-lg border border-border bg-canvas p-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          {editingBmId === bm.id ? (
                            <input
                              autoFocus
                              value={editingBmLabel}
                              onChange={(e) => setEditingBmLabel(e.target.value)}
                              onBlur={() => {
                                updateBookmark(bm.id, editingBmLabel.trim() || bm.label);
                                setEditingBmId(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  updateBookmark(bm.id, editingBmLabel.trim() || bm.label);
                                  setEditingBmId(null);
                                }
                              }}
                              className="flex-1 text-xs px-1 rounded border border-primary bg-surface"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => jumpToPage(bm.page)}
                              onDoubleClick={() => {
                                setEditingBmId(bm.id);
                                setEditingBmLabel(bm.label);
                              }}
                              className="text-left text-xs font-medium text-ink truncate hover:text-primary"
                            >
                              {bm.label}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeBookmark(bm.id)}
                            className="text-ink-muted hover:text-red-600 p-0.5"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="text-[10px] font-mono text-ink-muted">Page {bm.page}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* CENTRAL READING CANVAS */}
        <main
          ref={canvasScrollRef}
          onMouseUp={handleMouseUp}
          className="flex-1 overflow-auto px-3 sm:px-6 py-6 relative"
        >
          {/* Floating Focus Mode Exit */}
          {focusMode && (
            <button
              type="button"
              onClick={() => setFocusMode(false)}
              className="fixed bottom-5 right-5 z-40 h-9 px-3.5 rounded-full border border-border bg-surface/95 shadow-popover text-xs font-medium text-ink inline-flex items-center gap-1.5"
            >
              <Minimize2 className="h-3.5 w-3.5" /> Exit Focus (Esc)
            </button>
          )}

          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-sm text-ink-muted">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              Loading {doc.title}…
            </div>
          ) : loadError ? (
            <div className="max-w-md mx-auto mt-16 rounded-2xl border border-border bg-surface p-6 text-center space-y-3">
              <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto" />
              <h2 className="font-display font-semibold text-base text-ink">Unable to open document</h2>
              <p className="text-xs text-ink-muted">{loadError}</p>
              <Link to="/documents" className="inline-flex h-9 px-4 items-center rounded-btn bg-primary text-primary-foreground text-xs font-medium">
                Return to Documents
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {doc.isScannedLikely && (
                <div className="max-w-2xl mx-auto rounded-card border border-pastel-peach bg-pastel-peach-soft px-4 py-2.5 text-xs text-pastel-peach-ink flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    This PDF appears to be scanned (very little selectable text). You can still read, zoom, draw, and take manual notes; AI text extraction is limited without OCR.
                  </span>
                </div>
              )}

              {/* PDF Canvas */}
              {doc.kind === 'pdf' && pdfDoc && (
                <div
                  className={
                    readerSettings.viewMode === 'double'
                      ? 'flex flex-wrap justify-center gap-5'
                      : 'flex flex-col items-center gap-6'
                  }
                >
                  {pagesToRender.map((p) => (
                    <PdfPageCanvas
                      key={p}
                      pdfDoc={pdfDoc}
                      pageNumber={p}
                      scale={scale}
                      rotation={rotation}
                      tool={tool}
                      showAnnotations={readerSettings.showAnnotations}
                      annotations={docAnnotations}
                      onAddDrawing={handleAddDrawing}
                      onEraseAnnotation={handleEraseAnnotation}
                    />
                  ))}
                </div>
              )}

              {/* TXT Reader Canvas */}
              {doc.kind === 'txt' && (
                <div className="space-y-4">
                  {/* TXT Reading Controls */}
                  {!focusMode && (
                    <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-center gap-2 rounded-full border border-border bg-surface/90 px-3 py-1.5 text-[11px] shadow-subtle">
                      {(['light', 'sepia', 'dark'] as TxtTheme[]).map((th) => (
                        <button
                          key={th}
                          type="button"
                          onClick={() => updateReaderSettings({ txtTheme: th })}
                          className={`px-2 py-0.5 rounded-full capitalize ${
                            readerSettings.txtTheme === th ? 'bg-pastel-sage-soft text-pastel-sage-ink font-medium' : 'text-ink-muted'
                          }`}
                        >
                          {th}
                        </button>
                      ))}
                      <span className="h-3.5 w-px bg-border" />
                      {(['sans', 'serif', 'mono'] as TxtFont[]).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => updateReaderSettings({ txtFont: f })}
                          className={`px-2 py-0.5 rounded-full capitalize ${
                            readerSettings.txtFont === f ? 'bg-pastel-sky-soft text-pastel-sky-ink font-medium' : 'text-ink-muted'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                      <span className="h-3.5 w-px bg-border" />
                      <button type="button" onClick={() => updateReaderSettings({ txtFontSize: Math.max(13, readerSettings.txtFontSize - 1) })} className="px-1.5 text-ink-muted hover:text-ink">A-</button>
                      <span className="font-mono text-ink-muted">{readerSettings.txtFontSize}px</span>
                      <button type="button" onClick={() => updateReaderSettings({ txtFontSize: Math.min(26, readerSettings.txtFontSize + 1) })} className="px-1.5 text-ink-muted hover:text-ink">A+</button>
                    </div>
                  )}

                  {pagesToRender.map((p) => (
                    <article
                      key={p}
                      data-page-number={p}
                      style={{
                        maxWidth: readerSettings.txtMaxWidth,
                        fontSize: readerSettings.txtFontSize,
                        lineHeight: readerSettings.txtLineHeight,
                      }}
                      className={`mx-auto rounded-2xl border border-border shadow-subtle p-7 sm:p-10 whitespace-pre-wrap ${txtThemeCls[readerSettings.txtTheme]} ${txtFontCls[readerSettings.txtFont]}`}
                    >
                      <div className="text-[10px] font-mono uppercase tracking-wider opacity-50 mb-4">
                        Section {p} of {doc.pageCount}
                      </div>
                      {pagesText[p - 1] || '(Empty section)'}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        {/* RIGHT STUDY TOOLS PANEL */}
        {showRightPanel && (
          <aside className="w-full sm:w-[370px] lg:w-[390px] shrink-0 absolute sm:static right-0 top-0 bottom-0 z-20 shadow-popover sm:shadow-none">
            <ReaderRightPanel
              doc={doc}
              pagesText={pagesText}
              currentPage={currentPage}
              selectedText={selectedText}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onJumpToPage={jumpToPage}
            />
          </aside>
        )}
      </div>

      {/* Floating Contextual Toolbar for Selected Text */}
      {selectionPos && selectedText && (
        <div
          style={{ left: selectionPos.x, top: selectionPos.y }}
          className="fixed -translate-x-1/2 z-50 rounded-full border border-border bg-surface shadow-popover px-2 py-1 flex items-center gap-1 text-[11px]"
        >
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(selectedText);
              showToast('Copied selection', 'info');
              setSelectionPos(null);
            }}
            className="px-2 py-1 rounded-full hover:bg-surface-secondary inline-flex items-center gap-1 text-ink"
          >
            <Copy className="h-3 w-3" /> Copy
          </button>
          <button
            type="button"
            onClick={handleHighlightSelection}
            className="px-2 py-1 rounded-full hover:bg-surface-secondary inline-flex items-center gap-1 text-ink"
          >
            <Highlighter className="h-3 w-3 text-amber-500" /> Highlight
          </button>
          <button
            type="button"
            onClick={handleAddSelectionToNotes}
            className="px-2 py-1 rounded-full hover:bg-surface-secondary inline-flex items-center gap-1 text-ink"
          >
            <NotebookPen className="h-3 w-3 text-primary" /> Note
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('summary');
              updateReaderSettings({ toolsOpen: true });
              setSelectionPos(null);
            }}
            className="px-2 py-1 rounded-full hover:bg-surface-secondary inline-flex items-center gap-1 text-pastel-lavender-ink"
          >
            <Sparkles className="h-3 w-3" /> AI
          </button>
        </div>
      )}

      {/* Properties Modal */}
      {propsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/25 dark:bg-black/45">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-popover space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-ink">Document Properties</h2>
              <button type="button" onClick={() => setPropsOpen(false)}><X className="h-4 w-4 text-ink-muted" /></button>
            </div>
            <dl className="space-y-1.5">
              <div className="flex justify-between"><dt className="text-ink-muted">File</dt><dd className="text-ink font-medium truncate max-w-[200px]">{doc.fileName}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-muted">Format</dt><dd className="uppercase font-mono">{doc.kind}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-muted">Size</dt><dd className="font-mono">{formatFileSize(doc.fileSize)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-muted">Pages</dt><dd className="font-mono">{doc.pageCount}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-muted">Progress</dt><dd className="font-mono">{doc.readingProgress}%</dd></div>
              <div className="flex justify-between"><dt className="text-ink-muted">Text extraction</dt><dd>{doc.isScannedLikely ? 'Low / Likely scanned' : 'Selectable text'}</dd></div>
            </dl>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/25 dark:bg-black/45">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-popover space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-ink">Keyboard Shortcuts</h2>
              <button type="button" onClick={() => setShortcutsOpen(false)}><X className="h-4 w-4 text-ink-muted" /></button>
            </div>
            <div className="space-y-1.5">
              {[
                ['← / →', 'Previous / next page'],
                ['F', 'Toggle Focus Mode'],
                ['N', 'Open Notes panel'],
                ['S', 'Open AI Summary panel'],
                ['Q', 'Open Quiz panel'],
                ['B', 'Bookmark current page'],
                ['H', 'Highlight selection'],
                ['+ / -', 'Zoom in / out'],
                ['Esc', 'Exit Focus Mode / close panels'],
              ].map(([k, desc]) => (
                <div key={k} className="flex items-center justify-between py-1 border-b border-border/50 last:border-0">
                  <span className="text-ink-muted">{desc}</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-secondary font-mono text-[10px] text-ink">{k}</kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
