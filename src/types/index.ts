export type ThemeMode = 'light' | 'dark' | 'system';
export type FontSizeOption = 'sm' | 'md' | 'lg';
export type PastelTone = 'sage' | 'sky' | 'lavender' | 'peach';
export type FocusModeKind = 'focus' | 'short' | 'long';

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  tone: PastelTone;
  icon: 'code' | 'sigma' | 'zap' | 'flask' | 'book';
  description: string;
}

export interface Lecture {
  id: string;
  playlistId: string;
  moduleId: string;
  number: number;
  title: string;
  durationSec: number;
  durationLabel: string;
  watchedSec: number;
  completed: boolean;
  thumbnail: string;
  description: string;
  youtubeVideoId?: string;
}

export interface ModuleSection {
  id: string;
  title: string;
}

export interface Playlist {
  id: string;
  type: 'playlist' | 'video';
  title: string;
  channelName: string;
  subjectId: string;
  description: string;
  thumbnail: string;
  totalDurationLabel: string;
  youtubePlaylistId?: string;
  modules: ModuleSection[];
  lectures: Lecture[];
  lastStudiedAt: string;
  isImported?: boolean;
}

export interface Note {
  id: string;
  subjectId: string;
  playlistId: string;
  lectureId: string;
  title: string;
  content: string;
  timestamps: number[];
  updatedAt: string;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  playlistId?: string;
  lectureId?: string;
  date: string; // YYYY-MM-DD
  durationMin: number;
  reminder?: boolean;
  completed: boolean;
}

export interface WeeklyActivityPoint {
  day: string;
  minutes: number;
  lectures: number;
}

export interface Milestone {
  id: string;
  title: string;
  achievedDate: string;
  tone: PastelTone;
  icon: 'award' | 'book' | 'clock' | 'check';
}

export interface QuizQuestion {
  id: string;
  lectureId: string;
  type: 'mcq' | 'short';
  question: string;
  options?: string[];
  correctIndex?: number;
  sampleAnswer?: string;
  explanation: string;
}

export interface UserProfile {
  name: string;
  email: string;
  initials: string;
  signedIn: boolean;
  youtubeConnected: boolean;
  youtubeEmail?: string;
  dailyGoalMinutes: number;
  defaultPlaybackSpeed: number;
  defaultFocusMinutes: number;
  autoplayNext: boolean;
  notificationsEnabled: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  fontSize: FontSizeOption;
  reducedMotion: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
