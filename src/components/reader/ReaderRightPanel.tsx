import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bold,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Heading2,
  Italic,
  List,
  ListChecks,
  Loader2,
  Maximize2,
  Minimize2,
  NotebookPen,
  Pin,
  Plus,
  Quote,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Table,
  Trash2,
  Undo2,
  Redo2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useReader } from '../../context/ReaderContext';
import {
  DocumentNote,
  DocumentQuizAttempt,
  DocumentQuizQuestion,
  QuizDifficulty,
  QuizQuestionKind,
  QuizSource,
  StudyDocument,
  SummaryScope,
  SummaryStyle,
} from '../../types/reader';
import {
  askDocumentTutor,
  generateDocumentQuiz,
  generateDocumentSummary,
  isAiConfigured,
} from '../../services/aiService';
import {
  exportNotesAsMarkdown,
  exportNotesAsPdf,
  exportNotesAsTxt,
  exportSummaryAsPdf,
  exportSummaryAsTxt,
} from '../../services/exportService';
import { MathText } from '../MathText';

export type RightPanelTab = 'summary' | 'notes' | 'tutor' | 'quiz';

interface ReaderRightPanelProps {
  doc: StudyDocument;
  pagesText: string[];
  currentPage: number;
  selectedText: string;
  activeTab: RightPanelTab;
  onTabChange: (tab: RightPanelTab) => void;
  onJumpToPage: (page: number) => void;
  triggerAction?: { type: 'summarize' | 'explain' | 'quiz' | 'ask'; nonce: number } | null;
}

const SUMMARY_STYLES: [SummaryStyle, string][] = [
  ['quick', 'Quick Summary'],
  ['detailed', 'Detailed Summary'],
  ['bullets', 'Bullet Points'],
  ['revision', 'Exam Revision Notes'],
  ['concepts', 'Key Concepts'],
  ['definitions', 'Important Definitions'],
  ['formulas', 'Important Formulas'],
  ['beginner', "Explain Like I'm a Beginner"],
];

const SUGGESTED_QUESTIONS = [
  'Explain this page in simple language.',
  'What are the important topics for my exam?',
  'Give me a practical example.',
  'Explain this in Hinglish.',
];

export const ReaderRightPanel: React.FC<ReaderRightPanelProps> = ({
  doc,
  pagesText,
  currentPage,
  selectedText,
  activeTab,
  onTabChange,
  onJumpToPage,
}) => {
  const { showToast } = useApp();
  const {
    docNotes,
    summaries,
    conversations,
    quizAttempts,
    createDocNote,
    updateDocNote,
    deleteDocNote,
    addSummary,
    deleteSummary,
    appendAIMessage,
    clearAIConversation,
    saveQuizAttempt,
  } = useReader();

  const aiReady = isAiConfigured();

  // ---- Summary State ----
  const [sumScope, setSumScope] = useState<SummaryScope>('page');
  const [sumStyle, setSumStyle] = useState<SummaryStyle>('quick');
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(Math.min(5, doc.pageCount));
  const [sumLoading, setSumLoading] = useState(false);
  const [sumError, setSumError] = useState<string | null>(null);

  const docSummaries = useMemo(
    () => summaries.filter((s) => s.documentId === doc.id),
    [summaries, doc.id]
  );

  const runSummary = async () => {
    setSumError(null);
    if (!aiReady) {
      setSumError('AI provider is not configured. Configure VITE_SUPABASE_URL (Edge Function ai-study) or VITE_AI_API_ENDPOINT in .env.');
      return;
    }
    let targetPages: { page: number; text: string }[] = [];
    let scopeLabel = '';
    if (sumScope === 'selection' && selectedText.trim()) {
      targetPages = [{ page: currentPage, text: selectedText }];
      scopeLabel = `Selected text (p.${currentPage})`;
    } else if (sumScope === 'page') {
      targetPages = [{ page: currentPage, text: pagesText[currentPage - 1] ?? '' }];
      scopeLabel = `Page ${currentPage}`;
    } else if (sumScope === 'range') {
      const s = Math.max(1, Math.min(doc.pageCount, rangeStart));
      const e = Math.max(s, Math.min(doc.pageCount, rangeEnd));
      for (let p = s; p <= e; p++) {
        targetPages.push({ page: p, text: pagesText[p - 1] ?? '' });
      }
      scopeLabel = `Pages ${s}–${e}`;
    } else {
      targetPages = pagesText.map((t, idx) => ({ page: idx + 1, text: t }));
      scopeLabel = 'Entire document';
    }

    setSumLoading(true);
    try {
      const res = await generateDocumentSummary({
        documentTitle: doc.title,
        pages: targetPages,
        style: sumStyle,
        scopeLabel,
      });
      addSummary({
        documentId: doc.id,
        scope: sumScope,
        style: sumStyle,
        scopeLabel,
        content: res.content,
        sourcePages: res.sourcePages,
        warnings: res.warnings,
      });
      showToast('Summary generated', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate summary.';
      setSumError(
        msg === 'NO_EXTRACTABLE_TEXT'
          ? 'No selectable text found on the selected page(s). This PDF may be scanned.'
          : msg
      );
    } finally {
      setSumLoading(false);
    }
  };

  // ---- Notes State ----
  const myNotes = useMemo(
    () =>
      docNotes
        .filter((n) => n.documentId === doc.id)
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt)),
    [docNotes, doc.id]
  );
  const [activeNoteId, setActiveNoteId] = useState<string>(myNotes[0]?.id ?? '');
  const [noteSearch, setNoteSearch] = useState('');
  const [notePreviewMode, setNotePreviewMode] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [noteFullscreen, setNoteFullscreen] = useState(false);
  const [noteUndoStack, setNoteUndoStack] = useState<string[]>([]);
  const [noteRedoStack, setNoteRedoStack] = useState<string[]>([]);

  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    return q
      ? myNotes.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
      : myNotes;
  }, [myNotes, noteSearch]);

  const activeNote: DocumentNote | undefined =
    filteredNotes.find((n) => n.id === activeNoteId) ?? filteredNotes[0];

  const handleNewNote = () => {
    const created = createDocNote({
      documentId: doc.id,
      title: `Notes — Page ${currentPage}`,
      content: '',
      category: 'personal',
      pinned: false,
      sourcePage: currentPage,
    });
    setActiveNoteId(created.id);
    setNotePreviewMode(false);
  };

  const applyNoteContent = (next: string) => {
    if (!activeNote) return;
    setNoteUndoStack((prev) => [...prev.slice(-25), activeNote.content]);
    setNoteRedoStack([]);
    updateDocNote(activeNote.id, { content: next });
  };

  const insertFormat = (prefix: string, suffix = '') => {
    if (!activeNote) return;
    applyNoteContent(`${activeNote.content}${activeNote.content && !activeNote.content.endsWith('\n') ? '\n' : ''}${prefix}${suffix}`);
  };

  const wordCount = activeNote?.content.trim()
    ? activeNote.content.trim().split(/\s+/).length
    : 0;

  // ---- AI Tutor State ----
  const [tutorCtx, setTutorCtx] = useState<'page' | 'selection' | 'document'>('page');
  const [tutorInput, setTutorInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const history = conversations[doc.id] ?? [];

  const handleSendTutor = async (question: string) => {
    const q = question.trim();
    if (!q) return;
    setTutorError(null);
    if (!aiReady) {
      setTutorError('AI provider is not configured. Configure VITE_SUPABASE_URL (Edge Function ai-study) or VITE_AI_API_ENDPOINT in .env.');
      return;
    }
    const ctxText =
      tutorCtx === 'selection' && selectedText.trim()
        ? selectedText
        : tutorCtx === 'document'
          ? pagesText.map((t, i) => `[Page ${i + 1}]\n${t}`).join('\n\n')
          : `[Page ${currentPage}]\n${pagesText[currentPage - 1] ?? ''}`;
    const ctxLabel =
      tutorCtx === 'selection'
        ? `Selection (p.${currentPage})`
        : tutorCtx === 'document'
          ? 'Entire document'
          : `Page ${currentPage}`;

    appendAIMessage(doc.id, { role: 'user', content: q, contextLabel: ctxLabel });
    setTutorInput('');
    setTutorLoading(true);
    try {
      const reply = await askDocumentTutor({
        documentTitle: doc.title,
        question: q,
        contextText: ctxText,
        contextLabel: ctxLabel,
        history,
      });
      appendAIMessage(doc.id, { role: 'assistant', content: reply, contextLabel: ctxLabel });
    } catch (err) {
      setTutorError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setTutorLoading(false);
    }
  };

  // ---- Quiz State ----
  const [quizSource, setQuizSource] = useState<QuizSource>('page');
  const [quizDifficulty, setQuizDifficulty] = useState<QuizDifficulty>('medium');
  const [quizCount, setQuizCount] = useState(5);
  const [quizTypes, setQuizTypes] = useState<QuizQuestionKind[]>(['mcq', 'true_false']);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<DocumentQuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [qAnswers, setQAnswers] = useState<Record<string, string>>({});
  const [qFlagged, setQFlagged] = useState<string[]>([]);
  const [qSubmitted, setQSubmitted] = useState(false);
  const [qStartTime, setQStartTime] = useState<number>(0);

  const docAttempts = useMemo(
    () => quizAttempts.filter((a) => a.documentId === doc.id),
    [quizAttempts, doc.id]
  );

  const toggleQuizType = (kind: QuizQuestionKind) => {
    setQuizTypes((prev) =>
      prev.includes(kind) ? (prev.length > 1 ? prev.filter((k) => k !== kind) : prev) : [...prev, kind]
    );
  };

  const handleGenerateQuiz = async () => {
    setQuizError(null);
    if (!aiReady) {
      setQuizError('AI provider is not configured. Configure VITE_SUPABASE_URL (Edge Function ai-study) or VITE_AI_API_ENDPOINT in .env.');
      return;
    }
    const ctxText =
      quizSource === 'selection' && selectedText.trim()
        ? selectedText
        : quizSource === 'notes'
          ? myNotes.map((n) => `${n.title}\n${n.content}`).join('\n\n')
          : quizSource === 'document'
            ? pagesText.map((t, i) => `[Page ${i + 1}]\n${t}`).join('\n\n')
            : `[Page ${currentPage}]\n${pagesText[currentPage - 1] ?? ''}`;

    setQuizLoading(true);
    try {
      const qs = await generateDocumentQuiz({
        documentTitle: doc.title,
        contextText: ctxText,
        questionCount: quizCount,
        difficulty: quizDifficulty,
        questionTypes: quizTypes,
      });
      setActiveQuiz(qs);
      setQIndex(0);
      setQAnswers({});
      setQFlagged([]);
      setQSubmitted(false);
      setQStartTime(Date.now());
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Failed to generate quiz.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = () => {
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    const weakSet = new Set<string>();
    const recPages = new Set<number>();

    for (const q of activeQuiz) {
      const ans = (qAnswers[q.id] ?? '').trim();
      if (!ans) {
        unanswered++;
        if (q.topic) weakSet.add(q.topic);
        if (q.sourcePage) recPages.add(q.sourcePage);
      } else if (ans.toLowerCase() === q.correctAnswer.trim().toLowerCase()) {
        correct++;
      } else {
        incorrect++;
        if (q.topic) weakSet.add(q.topic);
        if (q.sourcePage) recPages.add(q.sourcePage);
      }
    }

    const attempt: DocumentQuizAttempt = {
      id: `qa-${Date.now()}`,
      documentId: doc.id,
      createdAt: new Date().toISOString(),
      source: quizSource,
      difficulty: quizDifficulty,
      questions: activeQuiz,
      answers: qAnswers,
      flagged: qFlagged,
      submitted: true,
      score: Math.round((correct / Math.max(1, activeQuiz.length)) * 100),
      total: activeQuiz.length,
      correctCount: correct,
      incorrectCount: incorrect,
      unansweredCount: unanswered,
      timeTakenSec: Math.max(1, Math.round((Date.now() - qStartTime) / 1000)),
      weakTopics: Array.from(weakSet),
      recommendedPages: Array.from(recPages),
    };
    saveQuizAttempt(attempt);
    setQSubmitted(true);
    showToast(`Quiz graded: ${attempt.score}%`, 'success');
  };

  const retryIncorrect = () => {
    const wrong = activeQuiz.filter(
      (q) => (qAnswers[q.id] ?? '').trim().toLowerCase() !== q.correctAnswer.trim().toLowerCase()
    );
    if (wrong.length === 0) return;
    setActiveQuiz(wrong);
    setQAnswers({});
    setQFlagged([]);
    setQIndex(0);
    setQSubmitted(false);
    setQStartTime(Date.now());
  };

  return (
    <div
      className={
        noteFullscreen
          ? 'fixed inset-0 z-50 bg-surface flex flex-col'
          : 'flex flex-col h-full bg-surface border-l border-border overflow-hidden'
      }
    >
      {/* 4 Study Tabs */}
      {!noteFullscreen && (
        <div className="p-2 border-b border-border grid grid-cols-4 gap-1 bg-surface-secondary/50 shrink-0">
          {(
            [
              { id: 'summary', label: 'Summary', icon: Sparkles, activeCls: 'bg-pastel-lavender-soft text-pastel-lavender-ink border-pastel-lavender/70' },
              { id: 'notes', label: 'Notes', icon: NotebookPen, activeCls: 'bg-surface-warm text-ink border-border' },
              { id: 'tutor', label: 'AI Tutor', icon: Send, activeCls: 'bg-pastel-sky-soft text-pastel-sky-ink border-pastel-sky/70' },
              { id: 'quiz', label: 'Quiz', icon: ClipboardCheck, activeCls: 'bg-pastel-sage-soft text-pastel-sage-ink border-pastel-sage/70' },
            ] as const
          ).map(({ id, label, icon: Icon, activeCls }) => (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={`h-9 px-1.5 rounded-btn border text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                activeTab === id ? activeCls : 'border-transparent text-ink-muted hover:text-ink hover:bg-surface'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* ==================== SUMMARY TAB ==================== */}
        {activeTab === 'summary' && (
          <div className="space-y-4">
            {!aiReady && (
              <div className="rounded-card border border-pastel-lavender bg-pastel-lavender-soft/60 p-3 text-xs text-pastel-lavender-ink space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5" /> AI not configured yet
                </p>
                <p className="opacity-90 leading-relaxed">
                  Add <code className="font-mono">VITE_SUPABASE_URL</code> (for the secure <code className="font-mono">ai-study</code> Edge Function) or{' '}
                  <code className="font-mono">VITE_AI_API_ENDPOINT</code> in <code className="font-mono">.env</code> and restart the dev server.
                  No documents are ever sent automatically.
                </p>
              </div>
            )}

            <div className="rounded-card border border-border bg-canvas p-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-ink-muted mb-1">Scope</label>
                  <select
                    value={sumScope}
                    onChange={(e) => setSumScope(e.target.value as SummaryScope)}
                    className="w-full h-8 px-2 rounded-btn border border-border bg-surface text-xs text-ink"
                  >
                    <option value="page">Current page (p.{currentPage})</option>
                    <option value="document">Entire document</option>
                    <option value="range">Page range</option>
                    {selectedText && <option value="selection">Selected text</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-ink-muted mb-1">Style</label>
                  <select
                    value={sumStyle}
                    onChange={(e) => setSumStyle(e.target.value as SummaryStyle)}
                    className="w-full h-8 px-2 rounded-btn border border-border bg-surface text-xs text-ink"
                  >
                    {SUMMARY_STYLES.map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {sumScope === 'range' && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-ink-muted">Pages</span>
                  <input
                    type="number"
                    min={1}
                    max={doc.pageCount}
                    value={rangeStart}
                    onChange={(e) => setRangeStart(Number(e.target.value))}
                    className="w-16 h-8 px-2 rounded-btn border border-border bg-surface font-mono text-xs"
                  />
                  <span className="text-ink-muted">to</span>
                  <input
                    type="number"
                    min={1}
                    max={doc.pageCount}
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(Number(e.target.value))}
                    className="w-16 h-8 px-2 rounded-btn border border-border bg-surface font-mono text-xs"
                  />
                </div>
              )}

              <button
                type="button"
                disabled={sumLoading}
                onClick={runSummary}
                className="w-full h-9 rounded-btn bg-pastel-lavender text-pastel-lavender-ink text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-60"
              >
                {sumLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {sumLoading ? 'Summarizing…' : 'Generate Summary'}
              </button>
            </div>

            {sumError && (
              <div className="rounded-card border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
                {sumError}
              </div>
            )}

            {docSummaries.map((s) => (
              <div key={s.id} className="rounded-card border border-border bg-surface p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-ink capitalize">
                    {s.style} · {s.scopeLabel}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Copy summary"
                      onClick={() => {
                        navigator.clipboard.writeText(s.content);
                        showToast('Copied summary', 'info');
                      }}
                      className="p-1 text-ink-muted hover:text-ink"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Save to Notes"
                      onClick={() => {
                        createDocNote({
                          documentId: doc.id,
                          title: `AI ${s.style} — ${s.scopeLabel}`,
                          content: s.content,
                          category: 'ai',
                          pinned: false,
                          sourcePage: s.sourcePages[0],
                        });
                        showToast('Saved summary to Notes', 'success');
                      }}
                      className="p-1 text-ink-muted hover:text-primary"
                    >
                      <NotebookPen className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Download PDF"
                      onClick={() => exportSummaryAsPdf(s, doc.title)}
                      className="p-1 text-ink-muted hover:text-ink"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Download TXT"
                      onClick={() => exportSummaryAsTxt(s, doc.title)}
                      className="text-[10px] font-mono px-1 text-ink-muted hover:text-ink"
                    >
                      TXT
                    </button>
                    <button
                      type="button"
                      title="Regenerate"
                      onClick={runSummary}
                      className="p-1 text-ink-muted hover:text-ink"
                    >
                      <RefreshCw className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Delete summary"
                      onClick={() => deleteSummary(s.id)}
                      className="p-1 text-ink-muted hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                {s.warnings && s.warnings.length > 0 && (
                  <p className="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-2 py-1 rounded">
                    {s.warnings.join(' ')}
                  </p>
                )}
                <MathText text={s.content} onPageClick={onJumpToPage} className="text-xs text-ink" />
              </div>
            ))}
          </div>
        )}

        {/* ==================== NOTES TAB ==================== */}
        {activeTab === 'notes' && (
          <div className="space-y-3 h-full flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleNewNote}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-btn bg-primary text-primary-foreground text-xs font-medium"
                >
                  <Plus className="h-3.5 w-3.5" /> New
                </button>
                <div className="relative">
                  <button
                    type="button"
                    disabled={myNotes.length === 0}
                    onClick={() => setExportMenuOpen(!exportMenuOpen)}
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-btn border border-border text-xs font-medium text-ink hover:bg-surface-secondary disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" /> Export
                  </button>
                  {exportMenuOpen && (
                    <div className="absolute left-0 top-9 w-48 rounded-card border border-border bg-surface shadow-popover p-1.5 z-40 text-xs">
                      {activeNote && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              exportNotesAsPdf([activeNote], doc.title, activeNote.title);
                              setExportMenuOpen(false);
                              showToast('Exported note as PDF', 'success');
                            }}
                            className="w-full text-left px-2 py-1.5 rounded hover:bg-surface-secondary text-ink"
                          >
                            Current note (.pdf)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              exportNotesAsTxt([activeNote], doc.title, activeNote.title);
                              setExportMenuOpen(false);
                              showToast('Exported note as TXT', 'success');
                            }}
                            className="w-full text-left px-2 py-1.5 rounded hover:bg-surface-secondary text-ink"
                          >
                            Current note (.txt)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              exportNotesAsMarkdown([activeNote], doc.title, activeNote.title);
                              setExportMenuOpen(false);
                              showToast('Exported note as MD', 'success');
                            }}
                            className="w-full text-left px-2 py-1.5 rounded hover:bg-surface-secondary text-ink"
                          >
                            Current note (.md)
                          </button>
                          <div className="border-t border-border my-1" />
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          exportNotesAsPdf(myNotes, doc.title);
                          setExportMenuOpen(false);
                          showToast('Exported all notes as PDF', 'success');
                        }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-surface-secondary text-ink"
                      >
                        All notes (.pdf)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          exportNotesAsTxt(myNotes, doc.title);
                          setExportMenuOpen(false);
                          showToast('Exported all notes as TXT', 'success');
                        }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-surface-secondary text-ink"
                      >
                        All notes (.txt)
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                title={noteFullscreen ? 'Exit fullscreen editor' : 'Fullscreen note editor'}
                onClick={() => setNoteFullscreen(!noteFullscreen)}
                className="h-8 w-8 rounded-btn border border-border text-ink-muted hover:text-ink inline-flex items-center justify-center"
              >
                {noteFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder="Search document notes…"
                className="w-full h-8 pl-8 pr-2.5 rounded-btn border border-border bg-canvas text-xs text-ink"
              />
            </div>

            {filteredNotes.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {filteredNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setActiveNoteId(n.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 border inline-flex items-center gap-1 ${
                      activeNote?.id === n.id
                        ? 'bg-surface-warm border-primary text-ink'
                        : 'bg-canvas border-border text-ink-muted'
                    }`}
                  >
                    {n.pinned && <Pin className="h-2.5 w-2.5 text-primary" />}
                    <span className="max-w-[110px] truncate">{n.title}</span>
                  </button>
                ))}
              </div>
            )}

            {activeNote ? (
              <div className="flex-1 flex flex-col gap-2.5 min-h-0">
                <div className="flex items-center gap-2">
                  <input
                    value={activeNote.title}
                    onChange={(e) => updateDocNote(activeNote.id, { title: e.target.value })}
                    className="flex-1 font-display font-semibold text-sm text-ink bg-transparent border-b border-border pb-1 focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    title={activeNote.pinned ? 'Unpin' : 'Pin note'}
                    onClick={() => updateDocNote(activeNote.id, { pinned: !activeNote.pinned })}
                    className={`p-1 rounded ${activeNote.pinned ? 'text-primary' : 'text-ink-muted hover:text-ink'}`}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Delete note"
                    onClick={() => {
                      deleteDocNote(activeNote.id);
                      showToast('Note deleted', 'info');
                    }}
                    className="p-1 text-ink-muted hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {activeNote.sourcePage && (
                  <button
                    type="button"
                    onClick={() => onJumpToPage(activeNote.sourcePage!)}
                    className="self-start inline-flex items-center gap-1 px-2 py-0.5 rounded bg-pastel-sky-soft text-pastel-sky-ink text-[11px] font-mono"
                  >
                    <ExternalLink className="h-2.5 w-2.5" />
                    Source: Page {activeNote.sourcePage}
                  </button>
                )}

                {/* Formatting Toolbar */}
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-btn border border-border bg-surface-secondary/60">
                  <button type="button" title="Heading" onClick={() => insertFormat('## ')} className="p-1 rounded hover:bg-surface text-ink-muted hover:text-ink"><Heading2 className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Bold" onClick={() => insertFormat('**bold**')} className="p-1 rounded hover:bg-surface text-ink-muted hover:text-ink"><Bold className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Italic" onClick={() => insertFormat('*italic*')} className="p-1 rounded hover:bg-surface text-ink-muted hover:text-ink"><Italic className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Bullet list" onClick={() => insertFormat('- ')} className="p-1 rounded hover:bg-surface text-ink-muted hover:text-ink"><List className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Checklist" onClick={() => insertFormat('- [ ] ')} className="p-1 rounded hover:bg-surface text-ink-muted hover:text-ink"><ListChecks className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Quote" onClick={() => insertFormat('> ')} className="p-1 rounded hover:bg-surface text-ink-muted hover:text-ink"><Quote className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Code block" onClick={() => insertFormat('```\n', '\n```')} className="p-1 rounded hover:bg-surface text-ink-muted hover:text-ink"><Code2 className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Table" onClick={() => insertFormat('| Col 1 | Col 2 |\n| --- | --- |\n| A | B |')} className="p-1 rounded hover:bg-surface text-ink-muted hover:text-ink"><Table className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Math equation" onClick={() => insertFormat('$$', '$$')} className="px-1.5 py-0.5 rounded hover:bg-surface text-[10px] font-mono text-ink-muted hover:text-ink">∑ TeX</button>
                  <button
                    type="button"
                    title="Undo"
                    disabled={noteUndoStack.length === 0}
                    onClick={() => {
                      const prev = noteUndoStack[noteUndoStack.length - 1];
                      setNoteUndoStack((s) => s.slice(0, -1));
                      setNoteRedoStack((s) => [...s, activeNote.content]);
                      updateDocNote(activeNote.id, { content: prev });
                    }}
                    className="p-1 rounded hover:bg-surface text-ink-muted disabled:opacity-35"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Redo"
                    disabled={noteRedoStack.length === 0}
                    onClick={() => {
                      const next = noteRedoStack[noteRedoStack.length - 1];
                      setNoteRedoStack((s) => s.slice(0, -1));
                      setNoteUndoStack((s) => [...s, activeNote.content]);
                      updateDocNote(activeNote.id, { content: next });
                    }}
                    className="p-1 rounded hover:bg-surface text-ink-muted disabled:opacity-35"
                  >
                    <Redo2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotePreviewMode(!notePreviewMode)}
                    className="ml-auto px-2 py-0.5 rounded bg-surface border border-border text-[10px] font-medium text-ink"
                  >
                    {notePreviewMode ? 'Edit' : 'Preview'}
                  </button>
                </div>

                {notePreviewMode ? (
                  <div className="flex-1 min-h-[220px] rounded-card border border-border bg-canvas p-3 overflow-y-auto">
                    <MathText text={activeNote.content || '_Nothing yet_'} onPageClick={onJumpToPage} className="text-xs text-ink" />
                  </div>
                ) : (
                  <textarea
                    value={activeNote.content}
                    onChange={(e) => applyNoteContent(e.target.value)}
                    placeholder="Write personal notes here… Supports Markdown & LaTeX ($E=mc^2$)."
                    className="flex-1 min-h-[220px] w-full rounded-card border border-border bg-canvas p-3 text-xs text-ink leading-relaxed focus:border-primary focus:outline-none resize-none"
                  />
                )}

                <div className="flex items-center justify-between text-[10px] text-ink-muted">
                  <span>{wordCount} words · {activeNote.category === 'ai' ? 'AI note' : 'Personal note'}</span>
                  <span>Autosaved</span>
                </div>
              </div>
            ) : (
              <div className="rounded-card border border-dashed border-border p-6 text-center space-y-2">
                <p className="text-xs text-ink-muted">No notes for this document yet.</p>
                <button
                  type="button"
                  onClick={handleNewNote}
                  className="h-8 px-3 rounded-btn bg-primary text-primary-foreground text-xs font-medium"
                >
                  Create First Note
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== AI TUTOR TAB ==================== */}
        {activeTab === 'tutor' && (
          <div className="flex flex-col h-full min-h-[420px] gap-3">
            <div className="flex items-center justify-between gap-2">
              <select
                value={tutorCtx}
                onChange={(e) => setTutorCtx(e.target.value as 'page' | 'selection' | 'document')}
                className="h-8 px-2 rounded-btn border border-border bg-canvas text-[11px] text-ink"
              >
                <option value="page">Context: Page {currentPage}</option>
                {selectedText && <option value="selection">Context: Selected text</option>}
                <option value="document">Context: Entire document</option>
              </select>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearAIConversation(doc.id)}
                  className="text-[11px] text-ink-muted hover:text-ink"
                >
                  Clear
                </button>
              )}
            </div>

            {!aiReady && (
              <div className="rounded-card border border-pastel-sky bg-pastel-sky-soft/60 p-3 text-xs text-pastel-sky-ink">
                AI Tutor requires <code className="font-mono">VITE_SUPABASE_URL</code> (Edge Function <code className="font-mono">ai-study</code>) or{' '}
                <code className="font-mono">VITE_AI_API_ENDPOINT</code> in <code className="font-mono">.env</code>.
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSendTutor(q)}
                  className="px-2.5 py-1 rounded-full border border-border bg-canvas text-[11px] text-ink-muted hover:text-ink hover:bg-pastel-sky-soft/60"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {history.length === 0 ? (
                <p className="text-xs text-ink-muted text-center py-6">
                  Ask anything about this document. Responses cite page numbers when available.
                </p>
              ) : (
                history.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-card p-3 text-xs space-y-1.5 ${
                      m.role === 'user'
                        ? 'bg-primary text-primary-foreground ml-6'
                        : 'bg-pastel-sky-soft/55 text-ink mr-3 border border-pastel-sky/40'
                    }`}
                  >
                    {m.role === 'assistant' ? (
                      <MathText text={m.content} onPageClick={onJumpToPage} className="text-xs" />
                    ) : (
                      <p>{m.content}</p>
                    )}
                    {m.role === 'assistant' && (
                      <div className="flex items-center justify-end gap-2 pt-1 text-[10px] text-ink-muted">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(m.content);
                            showToast('Copied response', 'info');
                          }}
                          className="hover:text-ink inline-flex items-center gap-0.5"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            createDocNote({
                              documentId: doc.id,
                              title: `AI Tutor — p.${currentPage}`,
                              content: m.content,
                              category: 'ai',
                              pinned: false,
                              sourcePage: currentPage,
                            });
                            showToast('Saved to Notes', 'success');
                          }}
                          className="hover:text-primary inline-flex items-center gap-0.5"
                        >
                          <NotebookPen className="h-3 w-3" /> Save
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
              {tutorLoading && (
                <div className="flex items-center gap-2 text-xs text-ink-muted px-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-secondary" />
                  Thinking with document context…
                </div>
              )}
              {tutorError && (
                <div className="rounded-card border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-2.5 text-xs text-red-700 dark:text-red-300">
                  {tutorError}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendTutor(tutorInput);
              }}
              className="flex gap-2 pt-2 border-t border-border"
            >
              <input
                value={tutorInput}
                onChange={(e) => setTutorInput(e.target.value)}
                placeholder="Ask about a paragraph, formula, or derivation…"
                className="flex-1 h-9 px-3 rounded-btn border border-border bg-canvas text-xs text-ink focus:border-secondary focus:outline-none"
              />
              <button
                type="submit"
                disabled={tutorLoading}
                aria-label="Ask AI Tutor"
                className="h-9 w-9 rounded-btn bg-secondary text-secondary-foreground inline-flex items-center justify-center disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* ==================== QUIZ TAB ==================== */}
        {activeTab === 'quiz' && (
          <div className="space-y-4">
            {activeQuiz.length === 0 ? (
              <div className="space-y-3">
                {!aiReady && (
                  <div className="rounded-card border border-pastel-sage bg-pastel-sage-soft/60 p-3 text-xs text-pastel-sage-ink">
                    Quiz generation requires <code className="font-mono">VITE_SUPABASE_URL</code> (Edge Function <code className="font-mono">ai-study</code>) or{' '}
                    <code className="font-mono">VITE_AI_API_ENDPOINT</code> in <code className="font-mono">.env</code>.
                  </div>
                )}

                <div className="rounded-card border border-border bg-canvas p-3.5 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-medium text-ink-muted mb-1">Source</label>
                      <select
                        value={quizSource}
                        onChange={(e) => setQuizSource(e.target.value as QuizSource)}
                        className="w-full h-8 px-2 rounded-btn border border-border bg-surface text-xs"
                      >
                        <option value="page">Current page</option>
                        <option value="document">Entire document</option>
                        {selectedText && <option value="selection">Selected text</option>}
                        <option value="notes">Saved notes</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-ink-muted mb-1">Difficulty</label>
                      <select
                        value={quizDifficulty}
                        onChange={(e) => setQuizDifficulty(e.target.value as QuizDifficulty)}
                        className="w-full h-8 px-2 rounded-btn border border-border bg-surface text-xs"
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                        <option value="mixed">Mixed</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium text-ink-muted mb-1">Question count</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[5, 10, 15, 20].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setQuizCount(c)}
                          className={`h-8 rounded-btn border text-xs font-mono ${
                            quizCount === c
                              ? 'border-primary bg-pastel-sage-soft text-pastel-sage-ink'
                              : 'border-border bg-surface text-ink-muted'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium text-ink-muted mb-1">Question types</label>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['mcq', 'MCQ'],
                          ['true_false', 'True/False'],
                          ['fill_blank', 'Fill blank'],
                          ['short', 'Short'],
                          ['numerical', 'Numerical'],
                        ] as [QuizQuestionKind, string][]
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => toggleQuizType(k)}
                          className={`px-2 py-1 rounded-full text-[11px] border ${
                            quizTypes.includes(k)
                              ? 'border-primary bg-pastel-sage-soft text-pastel-sage-ink'
                              : 'border-border bg-surface text-ink-muted'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={quizLoading}
                    onClick={handleGenerateQuiz}
                    className="w-full h-9 rounded-btn bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    {quizLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ClipboardCheck className="h-3.5 w-3.5" />}
                    {quizLoading ? 'Generating Quiz…' : 'Generate Quiz'}
                  </button>
                </div>

                {quizError && (
                  <div className="rounded-card border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
                    {quizError}
                  </div>
                )}

                {docAttempts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-ink-muted">Recent Attempts</p>
                    {docAttempts.slice(0, 3).map((a) => (
                      <div key={a.id} className="rounded-card border border-border bg-canvas px-3 py-2 flex items-center justify-between text-xs">
                        <span className="text-ink-muted capitalize">{a.difficulty} · {a.total} Qs</span>
                        <span className="font-mono font-semibold text-ink">{a.score}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : qSubmitted ? (
              <div className="space-y-3">
                {docAttempts[0] && (
                  <div className="rounded-card border border-pastel-sage bg-pastel-sage-soft p-4 space-y-2 text-xs text-pastel-sage-ink">
                    <p className="font-display font-bold text-lg">Score: {docAttempts[0].score}%</p>
                    <p>
                      Correct: {docAttempts[0].correctCount} · Incorrect: {docAttempts[0].incorrectCount} · Unanswered: {docAttempts[0].unansweredCount}
                    </p>
                    {docAttempts[0].recommendedPages.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <span>Revise:</span>
                        {docAttempts[0].recommendedPages.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => onJumpToPage(p)}
                            className="px-1.5 py-0.5 rounded bg-surface text-ink font-mono text-[10px]"
                          >
                            p.{p}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2.5">
                  {activeQuiz.map((q, idx) => {
                    const userAns = (qAnswers[q.id] ?? '').trim();
                    const ok = userAns.toLowerCase() === q.correctAnswer.trim().toLowerCase();
                    return (
                      <div key={q.id} className="rounded-card border border-border bg-canvas p-3 space-y-1.5 text-xs">
                        <p className="font-medium text-ink flex items-start gap-1.5">
                          {ok ? <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> : <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />}
                          <span>{idx + 1}. {q.question}</span>
                        </p>
                        <p className="text-[11px] text-ink-muted">Answer: <strong className="text-ink">{q.correctAnswer}</strong></p>
                        <p className="text-[11px] text-ink-muted">{q.explanation}</p>
                        {q.sourcePage && (
                          <button type="button" onClick={() => onJumpToPage(q.sourcePage!)} className="text-[10px] font-mono text-secondary hover:underline">
                            Source: Page {q.sourcePage}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <button type="button" onClick={retryIncorrect} className="flex-1 h-9 rounded-btn border border-border text-xs font-medium text-ink hover:bg-surface-secondary">
                    Retry Incorrect
                  </button>
                  <button type="button" onClick={() => setActiveQuiz([])} className="flex-1 h-9 rounded-btn bg-primary text-primary-foreground text-xs font-medium">
                    New Quiz
                  </button>
                </div>
              </div>
            ) : (
              (() => {
                const q = activeQuiz[qIndex];
                const flagged = qFlagged.includes(q.id);
                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-ink-muted">
                      <span className="font-mono">Question {qIndex + 1} / {activeQuiz.length}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setQFlagged((prev) =>
                            prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                          )
                        }
                        className={`inline-flex items-center gap-1 ${flagged ? 'text-amber-600 font-medium' : 'hover:text-ink'}`}
                      >
                        <Flag className="h-3 w-3" /> {flagged ? 'Flagged' : 'Flag'}
                      </button>
                    </div>

                    <div className="h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${((qIndex + 1) / activeQuiz.length) * 100}%` }}
                      />
                    </div>

                    <div className="rounded-card border border-border bg-canvas p-3.5 space-y-3">
                      <p className="text-xs font-medium text-ink leading-relaxed">{q.question}</p>
                      {q.options && q.options.length > 0 ? (
                        <div className="space-y-1.5">
                          {q.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setQAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                              className={`w-full text-left px-3 py-2 rounded-btn border text-xs transition-colors ${
                                qAnswers[q.id] === opt
                                  ? 'border-primary bg-pastel-sage-soft text-pastel-sage-ink'
                                  : 'border-border bg-surface text-ink hover:bg-surface-secondary'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <input
                          value={qAnswers[q.id] ?? ''}
                          onChange={(e) => setQAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder="Type your answer…"
                          className="w-full h-9 px-3 rounded-btn border border-border bg-surface text-xs text-ink"
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={qIndex === 0}
                        onClick={() => setQIndex(qIndex - 1)}
                        className="h-9 px-3 rounded-btn border border-border text-xs font-medium disabled:opacity-40"
                      >
                        Previous
                      </button>
                      {qIndex < activeQuiz.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => setQIndex(qIndex + 1)}
                          className="h-9 px-4 rounded-btn bg-secondary text-secondary-foreground text-xs font-medium"
                        >
                          Next
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSubmitQuiz}
                          className="h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-semibold"
                        >
                          Submit Quiz
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}
      </div>
    </div>
  );
};
