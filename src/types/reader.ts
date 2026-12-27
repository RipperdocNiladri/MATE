import { PastelTone } from './index';

export type DocumentKind = 'pdf' | 'txt';
export type DocumentViewMode = 'single' | 'double' | 'continuous';
export type TxtTheme = 'light' | 'dark' | 'sepia';
export type TxtFont = 'sans' | 'serif' | 'mono';
export type ReaderTool = 'select' | 'highlight' | 'draw' | 'eraser';

export interface DocumentFolder {
  id: string;
  name: string;
  subjectId?: string;
  tone: PastelTone;
}

export interface StudyDocument {
  id: string;
  title: string;
  fileName: string;
  kind: DocumentKind;
  fileSize: number;
  subjectId: string;
  folderId?: string;
  pageCount: number;
  currentPage: number;
  pagesVisited: number[];
  readingProgress: number; // 0-100
  totalStudySeconds: number;
  favourite: boolean;
  completed: boolean;
  isScannedLikely?: boolean;
  uploadedAt: string;
  lastOpenedAt: string;
  thumbnailDataUrl?: string;
  txtPreview?: string;
}

export interface DocumentBookmark {
  id: string;
  documentId: string;
  page: number;
  label: string;
  excerpt?: string;
  createdAt: string;
}

export interface HighlightAnnotation {
  id: string;
  documentId: string;
  kind: 'highlight';
  page: number;
  text: string;
  color: string;
  /** Document-relative normalized rects (0..1) so highlights stay aligned across zoom/rotation */
  rects?: { x: number; y: number; w: number; h: number }[];
  createdAt: string;
}

export interface DrawingAnnotation {
  id: string;
  documentId: string;
  kind: 'draw';
  page: number;
  color: string;
  strokeWidth: number;
  /** Document-relative normalized points (0..1) */
  points: { x: number; y: number }[];
  createdAt: string;
}

export type DocumentAnnotation = HighlightAnnotation | DrawingAnnotation;

export interface DocumentNote {
  id: string;
  documentId: string;
  title: string;
  content: string; // Supports markdown + $LaTeX$ + simple formatting
  category: 'personal' | 'ai' | 'chapter';
  pinned: boolean;
  sourcePage?: number;
  sourceExcerpt?: string;
  createdAt: string;
  updatedAt: string;
}

export type SummaryScope = 'document' | 'page' | 'range' | 'selection' | 'chapter';
export type SummaryStyle =
  | 'quick'
  | 'detailed'
  | 'bullets'
  | 'revision'
  | 'concepts'
  | 'definitions'
  | 'formulas'
  | 'beginner';

export interface DocumentSummary {
  id: string;
  documentId: string;
  scope: SummaryScope;
  style: SummaryStyle;
  scopeLabel: string;
  content: string;
  sourcePages: number[];
  warnings?: string[];
  createdAt: string;
}

export interface DocumentAIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  contextLabel?: string;
  sourcePages?: number[];
  createdAt: string;
}

export type QuizQuestionKind = 'mcq' | 'true_false' | 'fill_blank' | 'short' | 'numerical';
export type QuizDifficulty = 'easy' | 'medium' | 'hard' | 'mixed';
export type QuizSource = 'document' | 'page' | 'range' | 'selection' | 'chapter' | 'notes';

export interface DocumentQuizQuestion {
  id: string;
  kind: QuizQuestionKind;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  sourcePage?: number;
  topic?: string;
}

export interface DocumentQuizAttempt {
  id: string;
  documentId: string;
  createdAt: string;
  source: QuizSource;
  difficulty: QuizDifficulty;
  questions: DocumentQuizQuestion[];
  answers: Record<string, string>;
  flagged: string[];
  submitted: boolean;
  score: number;
  total: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  timeTakenSec: number;
  weakTopics: string[];
  recommendedPages: number[];
}

export type PomodoroTierId = 'quick' | 'classic' | 'deep' | 'extended' | 'custom';

export interface PomodoroSessionLog {
  id: string;
  source: 'reader' | 'video' | 'focus_room';
  documentId?: string;
  playlistId?: string;
  tier: PomodoroTierId;
  studyMinutes: number;
  completedAt: string;
}

export interface ReaderSettings {
  sidebarOpen: boolean;
  sidebarTab: 'pages' | 'contents' | 'bookmarks';
  sidebarWidth: number;
  toolsOpen: boolean;
  toolsWidth: number;
  txtFontSize: number;
  txtLineHeight: number;
  txtMaxWidth: number;
  txtFont: TxtFont;
  txtTheme: TxtTheme;
  showAnnotations: boolean;
  viewMode: DocumentViewMode;
  pomodoroSound: boolean;
  pomodoroNotifications: boolean;
  pomodoroAutoBreak: boolean;
}

export interface DocumentOutlineItem {
  title: string;
  page: number;
  items?: DocumentOutlineItem[];
}
