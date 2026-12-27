import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DocumentAIMessage,
  DocumentAnnotation,
  DocumentBookmark,
  DocumentFolder,
  DocumentNote,
  DocumentQuizAttempt,
  DocumentSummary,
  DrawingAnnotation,
  HighlightAnnotation,
  PomodoroSessionLog,
  PomodoroTierId,
  ReaderSettings,
  StudyDocument,
} from '../types/reader';

type NewDocumentAnnotation =
  | Omit<HighlightAnnotation, 'id' | 'createdAt'>
  | Omit<DrawingAnnotation, 'id' | 'createdAt'>;
import {
  deleteDocumentStorage,
  saveDocumentFile,
  saveExtractedPages,
} from '../services/documentDb';
import { processUploadedDocument, validateStudyFile } from '../services/pdfProcessor';

export const POMODORO_TIERS: Record<
  Exclude<PomodoroTierId, 'custom'>,
  { label: string; studyMin: number; breakMin: number; longBreakMin: number }
> = {
  quick: { label: 'Quick Focus', studyMin: 15, breakMin: 3, longBreakMin: 10 },
  classic: { label: 'Classic Pomodoro', studyMin: 25, breakMin: 5, longBreakMin: 15 },
  deep: { label: 'Deep Focus', studyMin: 50, breakMin: 10, longBreakMin: 20 },
  extended: { label: 'Extended Focus', studyMin: 90, breakMin: 15, longBreakMin: 30 },
};

export interface PomodoroState {
  tier: PomodoroTierId;
  phase: 'study' | 'break';
  studyMinutes: number;
  breakMinutes: number;
  durationSec: number;
  running: boolean;
  /** Epoch ms when timer ends (drift-free across refreshes) */
  targetEndMs: number | null;
  pausedRemainingSec: number;
  completedSessions: number;
  activeDocumentId?: string;
}

interface ReaderContextValue {
  documents: StudyDocument[];
  folders: DocumentFolder[];
  bookmarks: DocumentBookmark[];
  annotations: DocumentAnnotation[];
  docNotes: DocumentNote[];
  summaries: DocumentSummary[];
  conversations: Record<string, DocumentAIMessage[]>;
  quizAttempts: DocumentQuizAttempt[];
  pomodoroLogs: PomodoroSessionLog[];
  readerSettings: ReaderSettings;
  pomodoro: PomodoroState;

  // Document CRUD
  uploadFiles: (
    files: File[],
    subjectId: string,
    onProgress?: (fileName: string, pct: number) => void
  ) => Promise<{ uploaded: StudyDocument[]; errors: string[] }>;
  updateDocument: (id: string, partial: Partial<StudyDocument>) => void;
  deleteDocument: (id: string) => Promise<void>;
  toggleFavourite: (id: string) => void;
  markDocumentCompleted: (id: string, completed?: boolean) => void;
  recordReadingProgress: (id: string, page: number, pageCount: number) => void;
  addReadingTime: (id: string, seconds: number) => void;
  createFolder: (name: string, subjectId?: string) => void;

  // Bookmarks
  addBookmark: (docId: string, page: number, label: string, excerpt?: string) => void;
  updateBookmark: (id: string, label: string) => void;
  removeBookmark: (id: string) => void;

  // Annotations
  addAnnotation: (ann: NewDocumentAnnotation) => DocumentAnnotation;
  removeAnnotation: (id: string) => void;
  restoreAnnotationsForDoc: (docId: string, next: DocumentAnnotation[]) => void;

  // Notes
  createDocNote: (input: Omit<DocumentNote, 'id' | 'createdAt' | 'updatedAt'>) => DocumentNote;
  updateDocNote: (id: string, partial: Partial<DocumentNote>) => void;
  deleteDocNote: (id: string) => void;

  // Summaries
  addSummary: (input: Omit<DocumentSummary, 'id' | 'createdAt'>) => DocumentSummary;
  deleteSummary: (id: string) => void;

  // AI Tutor conversations
  appendAIMessage: (docId: string, msg: Omit<DocumentAIMessage, 'id' | 'createdAt'>) => void;
  clearAIConversation: (docId: string) => void;

  // Quizzes
  saveQuizAttempt: (attempt: DocumentQuizAttempt) => void;

  // Settings
  updateReaderSettings: (partial: Partial<ReaderSettings>) => void;

  // Pomodoro
  selectPomodoroTier: (tier: PomodoroTierId, customStudyMin?: number, customBreakMin?: number) => void;
  startPomodoro: (docId?: string) => void;
  pausePomodoro: () => void;
  resetPomodoro: () => void;
  skipPomodoroBreak: () => void;
  endPomodoroSession: () => void;
  getPomodoroRemainingSec: () => number;
  breakPromptOpen: boolean;
  dismissBreakPrompt: () => void;
  startBreakFromPrompt: () => void;
}

const STORAGE_KEY = 'mate_reader_state_v1';

const DEFAULT_SETTINGS: ReaderSettings = {
  sidebarOpen: true,
  sidebarTab: 'pages',
  sidebarWidth: 236,
  toolsOpen: true,
  toolsWidth: 380,
  txtFontSize: 16,
  txtLineHeight: 1.75,
  txtMaxWidth: 720,
  txtFont: 'sans',
  txtTheme: 'light',
  showAnnotations: true,
  viewMode: 'continuous',
  pomodoroSound: true,
  pomodoroNotifications: false,
  pomodoroAutoBreak: false,
};

const DEFAULT_FOLDERS: DocumentFolder[] = [
  { id: 'fld-python', name: 'Python Programming', subjectId: 'sub-python', tone: 'sage' },
  { id: 'fld-math', name: 'Engineering Mathematics', subjectId: 'sub-math', tone: 'sky' },
  { id: 'fld-ee', name: 'Electrical Engineering', subjectId: 'sub-ee', tone: 'peach' },
  { id: 'fld-physics', name: 'Physics', subjectId: 'sub-physics', tone: 'lavender' },
];

const DEFAULT_POMODORO: PomodoroState = {
  tier: 'classic',
  phase: 'study',
  studyMinutes: 25,
  breakMinutes: 5,
  durationSec: 25 * 60,
  running: false,
  targetEndMs: null,
  pausedRemainingSec: 25 * 60,
  completedSessions: 0,
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.2);
  } catch {
    // ignore audio errors
  }
}

const ReaderContext = createContext<ReaderContextValue | undefined>(undefined);

export const ReaderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const saved = loadState();

  const [documents, setDocuments] = useState<StudyDocument[]>(saved?.documents ?? []);
  const [folders, setFolders] = useState<DocumentFolder[]>(saved?.folders ?? DEFAULT_FOLDERS);
  const [bookmarks, setBookmarks] = useState<DocumentBookmark[]>(saved?.bookmarks ?? []);
  const [annotations, setAnnotations] = useState<DocumentAnnotation[]>(saved?.annotations ?? []);
  const [docNotes, setDocNotes] = useState<DocumentNote[]>(saved?.docNotes ?? []);
  const [summaries, setSummaries] = useState<DocumentSummary[]>(saved?.summaries ?? []);
  const [conversations, setConversations] = useState<Record<string, DocumentAIMessage[]>>(
    saved?.conversations ?? {}
  );
  const [quizAttempts, setQuizAttempts] = useState<DocumentQuizAttempt[]>(saved?.quizAttempts ?? []);
  const [pomodoroLogs, setPomodoroLogs] = useState<PomodoroSessionLog[]>(saved?.pomodoroLogs ?? []);
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>({
    ...DEFAULT_SETTINGS,
    ...(saved?.readerSettings ?? {}),
  });
  const [pomodoro, setPomodoro] = useState<PomodoroState>({
    ...DEFAULT_POMODORO,
    ...(saved?.pomodoro ?? {}),
  });
  const [breakPromptOpen, setBreakPromptOpen] = useState(false);

  // Persist lightweight state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          documents,
          folders,
          bookmarks,
          annotations,
          docNotes,
          summaries,
          conversations,
          quizAttempts,
          pomodoroLogs,
          readerSettings,
          pomodoro,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [
    documents,
    folders,
    bookmarks,
    annotations,
    docNotes,
    summaries,
    conversations,
    quizAttempts,
    pomodoroLogs,
    readerSettings,
    pomodoro,
  ]);

  const getPomodoroRemainingSec = useCallback(() => {
    if (!pomodoro.running || !pomodoro.targetEndMs) return pomodoro.pausedRemainingSec;
    return Math.max(0, Math.ceil((pomodoro.targetEndMs - Date.now()) / 1000));
  }, [pomodoro]);

  // Monitor Pomodoro completion drift-free via targetEndMs
  useEffect(() => {
    if (!pomodoro.running || !pomodoro.targetEndMs) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((pomodoro.targetEndMs! - Date.now()) / 1000));
      if (rem <= 0) {
        if (readerSettings.pomodoroSound) playGentleChime();
        if (readerSettings.pomodoroNotifications && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(
            pomodoro.phase === 'study' ? 'Focus session complete' : 'Break finished',
            { body: pomodoro.phase === 'study' ? 'Take a calm break whenever you are ready.' : 'Ready to continue reading?' }
          );
        }

        if (pomodoro.phase === 'study') {
          const nextCompleted = pomodoro.completedSessions + 1;
          const isLongBreak = nextCompleted % 4 === 0;
          const brkMin = isLongBreak ? Math.max(pomodoro.breakMinutes * 2, 15) : pomodoro.breakMinutes;

          setPomodoroLogs((prev) => [
            {
              id: `pom-${Date.now()}`,
              source: pomodoro.activeDocumentId ? 'reader' : 'focus_room',
              documentId: pomodoro.activeDocumentId,
              tier: pomodoro.tier,
              studyMinutes: pomodoro.studyMinutes,
              completedAt: new Date().toISOString(),
            },
            ...prev,
          ]);

          if (readerSettings.pomodoroAutoBreak) {
            setPomodoro((prev) => ({
              ...prev,
              phase: 'break',
              durationSec: brkMin * 60,
              pausedRemainingSec: brkMin * 60,
              targetEndMs: Date.now() + brkMin * 60 * 1000,
              running: true,
              completedSessions: nextCompleted,
            }));
          } else {
            setPomodoro((prev) => ({
              ...prev,
              phase: 'break',
              durationSec: brkMin * 60,
              pausedRemainingSec: brkMin * 60,
              targetEndMs: null,
              running: false,
              completedSessions: nextCompleted,
            }));
            setBreakPromptOpen(true);
          }
        } else {
          setPomodoro((prev) => ({
            ...prev,
            phase: 'study',
            durationSec: prev.studyMinutes * 60,
            pausedRemainingSec: prev.studyMinutes * 60,
            targetEndMs: null,
            running: false,
          }));
        }
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [pomodoro, readerSettings.pomodoroAutoBreak, readerSettings.pomodoroNotifications, readerSettings.pomodoroSound]);

  const uploadFiles: ReaderContextValue['uploadFiles'] = useCallback(
    async (files, subjectId, onProgress) => {
      const uploaded: StudyDocument[] = [];
      const errors: string[] = [];

      for (const file of files) {
        const validation = validateStudyFile(file);
        if (!validation.ok) {
          errors.push(validation.error);
          continue;
        }
        try {
          const processed = await processUploadedDocument(file, validation.kind, (pct) => {
            onProgress?.(file.name, pct);
          });
          const id = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await saveDocumentFile(id, file.name, file.type || (validation.kind === 'pdf' ? 'application/pdf' : 'text/plain'), processed.buffer);
          await saveExtractedPages(id, processed.pages);

          const cleanTitle = file.name.replace(/\.(pdf|txt)$/i, '').replace(/[_]+/g, ' ').trim();
          const now = new Date().toISOString();
          const newDoc: StudyDocument = {
            id,
            title: cleanTitle || file.name,
            fileName: file.name,
            kind: validation.kind,
            fileSize: file.size,
            subjectId,
            pageCount: processed.pageCount,
            currentPage: 1,
            pagesVisited: [1],
            readingProgress: processed.pageCount === 1 ? 100 : Math.round((1 / processed.pageCount) * 100),
            totalStudySeconds: 0,
            favourite: false,
            completed: false,
            isScannedLikely: processed.isScannedLikely,
            uploadedAt: now,
            lastOpenedAt: now,
            thumbnailDataUrl: processed.thumbnailDataUrl,
            txtPreview: processed.txtPreview,
          };
          uploaded.push(newDoc);
        } catch (err) {
          errors.push(
            `Could not process "${file.name}": ${err instanceof Error ? err.message : 'Invalid file'}`
          );
        }
      }

      if (uploaded.length > 0) {
        setDocuments((prev) => [...uploaded, ...prev]);
      }
      return { uploaded, errors };
    },
    []
  );

  const updateDocument = useCallback((id: string, partial: Partial<StudyDocument>) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...partial } : d)));
  }, []);

  const deleteDocument = useCallback(async (id: string) => {
    await deleteDocumentStorage(id).catch(() => {});
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    setBookmarks((prev) => prev.filter((b) => b.documentId !== id));
    setAnnotations((prev) => prev.filter((a) => a.documentId !== id));
    setDocNotes((prev) => prev.filter((n) => n.documentId !== id));
    setSummaries((prev) => prev.filter((s) => s.documentId !== id));
    setQuizAttempts((prev) => prev.filter((q) => q.documentId !== id));
    setConversations((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const toggleFavourite = useCallback((id: string) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, favourite: !d.favourite } : d)));
  }, []);

  const markDocumentCompleted = useCallback((id: string, completed?: boolean) => {
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const nextDone = completed ?? !d.completed;
        return { ...d, completed: nextDone, readingProgress: nextDone ? 100 : d.readingProgress };
      })
    );
  }, []);

  const recordReadingProgress = useCallback((id: string, page: number, pageCount: number) => {
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const clamped = Math.max(1, Math.min(pageCount, page));
        const visited = d.pagesVisited.includes(clamped)
          ? d.pagesVisited
          : [...d.pagesVisited, clamped];
        const progress = d.completed ? 100 : Math.min(100, Math.round((visited.length / Math.max(1, pageCount)) * 100));
        return {
          ...d,
          currentPage: clamped,
          pagesVisited: visited,
          readingProgress: progress,
          lastOpenedAt: new Date().toISOString(),
        };
      })
    );
  }, []);

  const addReadingTime = useCallback((id: string, seconds: number) => {
    if (seconds <= 0) return;
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, totalStudySeconds: d.totalStudySeconds + seconds } : d))
    );
  }, []);

  const createFolder = useCallback((name: string, subjectId?: string) => {
    const clean = name.trim();
    if (!clean) return;
    setFolders((prev) => [
      ...prev,
      { id: `fld-${Date.now()}`, name: clean, subjectId, tone: 'lavender' },
    ]);
  }, []);

  const addBookmark = useCallback((docId: string, page: number, label: string, excerpt?: string) => {
    setBookmarks((prev) => [
      {
        id: `bm-${Date.now()}`,
        documentId: docId,
        page,
        label: label.trim() || `Page ${page}`,
        excerpt,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  }, []);

  const updateBookmark = useCallback((id: string, label: string) => {
    setBookmarks((prev) => prev.map((b) => (b.id === id ? { ...b, label } : b)));
  }, []);

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const addAnnotation = useCallback((ann: NewDocumentAnnotation) => {
    const record = {
      ...ann,
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    } as DocumentAnnotation;
    setAnnotations((prev) => [...prev, record]);
    return record;
  }, []);

  const removeAnnotation = useCallback((id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const restoreAnnotationsForDoc = useCallback((docId: string, next: DocumentAnnotation[]) => {
    setAnnotations((prev) => [...prev.filter((a) => a.documentId !== docId), ...next]);
  }, []);

  const createDocNote = useCallback(
    (input: Omit<DocumentNote, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const note: DocumentNote = {
        ...input,
        id: `dn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: now,
        updatedAt: now,
      };
      setDocNotes((prev) => [note, ...prev]);
      return note;
    },
    []
  );

  const updateDocNote = useCallback((id: string, partial: Partial<DocumentNote>) => {
    setDocNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...partial, updatedAt: new Date().toISOString() } : n))
    );
  }, []);

  const deleteDocNote = useCallback((id: string) => {
    setDocNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const addSummary = useCallback((input: Omit<DocumentSummary, 'id' | 'createdAt'>) => {
    const record: DocumentSummary = {
      ...input,
      id: `sum-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setSummaries((prev) => [record, ...prev]);
    return record;
  }, []);

  const deleteSummary = useCallback((id: string) => {
    setSummaries((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const appendAIMessage = useCallback(
    (docId: string, msg: Omit<DocumentAIMessage, 'id' | 'createdAt'>) => {
      const record: DocumentAIMessage = {
        ...msg,
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
      };
      setConversations((prev) => ({
        ...prev,
        [docId]: [...(prev[docId] ?? []), record],
      }));
    },
    []
  );

  const clearAIConversation = useCallback((docId: string) => {
    setConversations((prev) => ({ ...prev, [docId]: [] }));
  }, []);

  const saveQuizAttempt = useCallback((attempt: DocumentQuizAttempt) => {
    setQuizAttempts((prev) => [attempt, ...prev]);
  }, []);

  const updateReaderSettings = useCallback((partial: Partial<ReaderSettings>) => {
    setReaderSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const selectPomodoroTier = useCallback(
    (tier: PomodoroTierId, customStudyMin?: number, customBreakMin?: number) => {
      const studyMin = tier === 'custom' ? Math.max(1, customStudyMin ?? 25) : POMODORO_TIERS[tier].studyMin;
      const breakMin = tier === 'custom' ? Math.max(1, customBreakMin ?? 5) : POMODORO_TIERS[tier].breakMin;
      setPomodoro((prev) => ({
        ...prev,
        tier,
        phase: 'study',
        studyMinutes: studyMin,
        breakMinutes: breakMin,
        durationSec: studyMin * 60,
        pausedRemainingSec: studyMin * 60,
        targetEndMs: null,
        running: false,
      }));
      setBreakPromptOpen(false);
    },
    []
  );

  const startPomodoro = useCallback((docId?: string) => {
    setPomodoro((prev) => ({
      ...prev,
      running: true,
      targetEndMs: Date.now() + prev.pausedRemainingSec * 1000,
      activeDocumentId: docId ?? prev.activeDocumentId,
    }));
    setBreakPromptOpen(false);
  }, []);

  const pausePomodoro = useCallback(() => {
    setPomodoro((prev) => {
      const rem = prev.targetEndMs ? Math.max(0, Math.ceil((prev.targetEndMs - Date.now()) / 1000)) : prev.pausedRemainingSec;
      return { ...prev, running: false, targetEndMs: null, pausedRemainingSec: rem };
    });
  }, []);

  const resetPomodoro = useCallback(() => {
    setPomodoro((prev) => ({
      ...prev,
      running: false,
      targetEndMs: null,
      pausedRemainingSec: prev.phase === 'study' ? prev.studyMinutes * 60 : prev.breakMinutes * 60,
      durationSec: prev.phase === 'study' ? prev.studyMinutes * 60 : prev.breakMinutes * 60,
    }));
    setBreakPromptOpen(false);
  }, []);

  const skipPomodoroBreak = useCallback(() => {
    setPomodoro((prev) => ({
      ...prev,
      phase: 'study',
      running: false,
      targetEndMs: null,
      durationSec: prev.studyMinutes * 60,
      pausedRemainingSec: prev.studyMinutes * 60,
    }));
    setBreakPromptOpen(false);
  }, []);

  const endPomodoroSession = useCallback(() => {
    setPomodoro((prev) => ({
      ...prev,
      phase: 'study',
      running: false,
      targetEndMs: null,
      durationSec: prev.studyMinutes * 60,
      pausedRemainingSec: prev.studyMinutes * 60,
    }));
    setBreakPromptOpen(false);
  }, []);

  const startBreakFromPrompt = useCallback(() => {
    setPomodoro((prev) => ({
      ...prev,
      phase: 'break',
      running: true,
      targetEndMs: Date.now() + prev.pausedRemainingSec * 1000,
    }));
    setBreakPromptOpen(false);
  }, []);

  return (
    <ReaderContext.Provider
      value={{
        documents,
        folders,
        bookmarks,
        annotations,
        docNotes,
        summaries,
        conversations,
        quizAttempts,
        pomodoroLogs,
        readerSettings,
        pomodoro,
        uploadFiles,
        updateDocument,
        deleteDocument,
        toggleFavourite,
        markDocumentCompleted,
        recordReadingProgress,
        addReadingTime,
        createFolder,
        addBookmark,
        updateBookmark,
        removeBookmark,
        addAnnotation,
        removeAnnotation,
        restoreAnnotationsForDoc,
        createDocNote,
        updateDocNote,
        deleteDocNote,
        addSummary,
        deleteSummary,
        appendAIMessage,
        clearAIConversation,
        saveQuizAttempt,
        updateReaderSettings,
        selectPomodoroTier,
        startPomodoro,
        pausePomodoro,
        resetPomodoro,
        skipPomodoroBreak,
        endPomodoroSession,
        getPomodoroRemainingSec,
        breakPromptOpen,
        dismissBreakPrompt: () => setBreakPromptOpen(false),
        startBreakFromPrompt,
      }}
    >
      {children}
    </ReaderContext.Provider>
  );
};

export function useReader() {
  const ctx = useContext(ReaderContext);
  if (!ctx) throw new Error('useReader must be used inside ReaderProvider');
  return ctx;
}
