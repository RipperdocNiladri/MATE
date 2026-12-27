import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AppSettings,
  FocusModeKind,
  Note,
  Playlist,
  StudyTask,
  Subject,
  ThemeMode,
  UserProfile,
} from '../types';
import {
  INITIAL_NOTES,
  INITIAL_PLAYLISTS,
  INITIAL_SUBJECTS,
  INITIAL_TASKS,
} from '../data/sampleData';

interface ToastItem {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'info' | 'error';
}

interface FocusTimerState {
  mode: FocusModeKind;
  durationSec: number;
  remainingSec: number;
  running: boolean;
  subjectId: string;
}

interface AppContextValue {
  subjects: Subject[];
  playlists: Playlist[];
  notes: Note[];
  tasks: StudyTask[];
  user: UserProfile;
  settings: AppSettings;
  toasts: ToastItem[];
  focusTimer: FocusTimerState;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (val: boolean) => void;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  updateUser: (partial: Partial<UserProfile>) => void;
  showToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;

  // Playlists & lectures
  importPlaylistOrVideo: (input: {
    title: string;
    channelName: string;
    subjectId: string;
    type: 'playlist' | 'video';
    youtubeId?: string;
    durationLabel?: string;
    lectureCount?: number;
  }) => Playlist;
  addImportedPlaylist: (playlist: Playlist) => Playlist;
  deletePlaylist: (playlistId: string) => void;
  toggleLectureComplete: (playlistId: string, lectureId: string) => void;
  updateLectureProgress: (playlistId: string, lectureId: string, watchedSec: number) => void;
  addCustomSection: (playlistId: string, title: string) => void;
  moveLectureToSection: (playlistId: string, lectureId: string, moduleId: string) => void;
  reassignPlaylistSubject: (playlistId: string, subjectId: string) => void;

  // Notes
  createNote: (input: Omit<Note, 'id' | 'updatedAt'>) => Note;
  updateNote: (id: string, partial: Partial<Note>) => void;
  deleteNote: (id: string) => void;

  // Tasks
  addTask: (input: Omit<StudyTask, 'id'>) => void;
  toggleTaskComplete: (id: string) => void;
  rescheduleTask: (id: string, newDate: string) => void;
  deleteTask: (id: string) => void;

  // Focus timer
  setFocusMode: (mode: FocusModeKind, customMinutes?: number) => void;
  setFocusDurationMinutes: (minutes: number) => void;
  toggleFocusRunning: () => void;
  resetFocusTimer: () => void;
  setFocusSubject: (subjectId: string) => void;

  // Account & data
  signIn: (name: string, email: string) => void;
  signOut: () => void;
  connectYouTube: (email?: string) => void;
  disconnectYouTube: () => void;
  exportAllData: () => void;
  resetDemoData: () => void;
}

const STORAGE_KEY = 'mate_app_state_v1';

const DEFAULT_USER: UserProfile = {
  name: 'Alex',
  email: 'alex.chen@university.edu',
  initials: 'A',
  signedIn: true,
  youtubeConnected: false,
  dailyGoalMinutes: 45,
  defaultPlaybackSpeed: 1.25,
  defaultFocusMinutes: 25,
  autoplayNext: false,
  notificationsEnabled: true,
};

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  fontSize: 'md',
  reducedMotion: false,
};

const FOCUS_PRESETS: Record<FocusModeKind, number> = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persisted = loadPersistedState();

  const [subjects, setSubjects] = useState<Subject[]>(persisted?.subjects ?? INITIAL_SUBJECTS);
  const [playlists, setPlaylists] = useState<Playlist[]>(persisted?.playlists ?? INITIAL_PLAYLISTS);
  const [notes, setNotes] = useState<Note[]>(persisted?.notes ?? INITIAL_NOTES);
  const [tasks, setTasks] = useState<StudyTask[]>(persisted?.tasks ?? INITIAL_TASKS);
  const [user, setUser] = useState<UserProfile>(persisted?.user ?? DEFAULT_USER);
  const [settings, setSettings] = useState<AppSettings>(persisted?.settings ?? DEFAULT_SETTINGS);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [focusTimer, setFocusTimer] = useState<FocusTimerState>({
    mode: 'focus',
    durationSec: (persisted?.user?.defaultFocusMinutes ?? 25) * 60,
    remainingSec: (persisted?.user?.defaultFocusMinutes ?? 25) * 60,
    running: false,
    subjectId: 'sub-ee',
  });

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ subjects, playlists, notes, tasks, user, settings })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [subjects, playlists, notes, tasks, user, settings]);

  // Apply theme, font size, reduced motion to <html>
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);
    };
    applyTheme();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);

    root.classList.remove('font-sm', 'font-lg');
    if (settings.fontSize === 'sm') root.classList.add('font-sm');
    if (settings.fontSize === 'lg') root.classList.add('font-lg');

    root.classList.toggle('reduced-motion', settings.reducedMotion);

    return () => mq.removeEventListener('change', applyTheme);
  }, [settings]);

  // Global focus timer tick
  useEffect(() => {
    if (!focusTimer.running) return;
    const id = window.setInterval(() => {
      setFocusTimer((prev) => {
        if (!prev.running) return prev;
        if (prev.remainingSec <= 1) {
          return { ...prev, remainingSec: 0, running: false };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusTimer.running]);

  const showToast = useCallback((message: string, tone: ToastItem['tone'] = 'default') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const next: ThemeMode = prev.theme === 'dark' ? 'light' : 'dark';
      return { ...prev, theme: next };
    });
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const updateUser = useCallback((partial: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...partial }));
  }, []);

  const importPlaylistOrVideo: AppContextValue['importPlaylistOrVideo'] = useCallback(
    ({ title, channelName, subjectId, type, youtubeId, durationLabel, lectureCount }) => {
      const id = `pl-${Date.now()}`;
      const modId = `${id}-m1`;
      const count = type === 'video' ? 1 : lectureCount ?? 4;
      const thumbPool = ['/images/wave-sage.png', '/images/wave-sky.png', '/images/study-room.png'];
      const thumb = thumbPool[Math.floor(Math.random() * thumbPool.length)];
      const lectures = Array.from({ length: count }).map((_, idx) => ({
        id: `${id}-l${idx + 1}`,
        playlistId: id,
        moduleId: modId,
        number: idx + 1,
        title:
          type === 'video'
            ? title
            : idx === 0
              ? `Introduction to ${title}`
              : `${title} — Part ${idx + 1}`,
        durationSec: 1800 + idx * 320,
        durationLabel: `${30 + idx * 5}:20`,
        watchedSec: 0,
        completed: false,
        thumbnail: thumb,
        description: `Imported ${type === 'video' ? 'lecture' : 'playlist item'} from ${channelName}. Ready for distraction-free study.`,
        youtubeVideoId: type === 'video' ? youtubeId : undefined,
      }));
      const newPlaylist: Playlist = {
        id,
        type,
        title,
        channelName,
        subjectId,
        description: `Imported ${type} from YouTube. Use custom sections to organize your study path without modifying the original YouTube list.`,
        thumbnail: thumb,
        totalDurationLabel: durationLabel ?? (type === 'video' ? '30:20' : '2h 15m'),
        youtubePlaylistId: type === 'playlist' ? youtubeId : undefined,
        modules: [{ id: modId, title: type === 'video' ? 'Single Lecture' : 'Module 01 — Imported Lectures' }],
        lectures,
        lastStudiedAt: new Date().toISOString(),
        isImported: true,
      };
      setPlaylists((prev) => [newPlaylist, ...prev]);
      showToast(`Imported "${title}" to your library`, 'success');
      return newPlaylist;
    },
    [showToast]
  );

  const addImportedPlaylist = useCallback(
    (playlist: Playlist) => {
      setPlaylists((prev) => [playlist, ...prev]);
      showToast(`Imported "${playlist.title}" to your library`, 'success');
      return playlist;
    },
    [showToast]
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      showToast('Removed from your library', 'info');
    },
    [showToast]
  );

  const toggleLectureComplete = useCallback((playlistId: string, lectureId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        return {
          ...pl,
          lastStudiedAt: new Date().toISOString(),
          lectures: pl.lectures.map((lec) => {
            if (lec.id !== lectureId) return lec;
            const nextDone = !lec.completed;
            return {
              ...lec,
              completed: nextDone,
              watchedSec: nextDone ? lec.durationSec : Math.min(lec.watchedSec, Math.floor(lec.durationSec * 0.4)),
            };
          }),
        };
      })
    );
  }, []);

  const updateLectureProgress = useCallback((playlistId: string, lectureId: string, watchedSec: number) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        return {
          ...pl,
          lastStudiedAt: new Date().toISOString(),
          lectures: pl.lectures.map((lec) =>
            lec.id === lectureId
              ? { ...lec, watchedSec: Math.max(0, Math.min(lec.durationSec, Math.floor(watchedSec))) }
              : lec
          ),
        };
      })
    );
  }, []);

  const addCustomSection = useCallback(
    (playlistId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? { ...pl, modules: [...pl.modules, { id: `mod-${Date.now()}`, title: clean }] }
            : pl
        )
      );
      showToast(`Added section "${clean}"`, 'success');
    },
    [showToast]
  );

  const moveLectureToSection = useCallback((playlistId: string, lectureId: string, moduleId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId
          ? {
              ...pl,
              lectures: pl.lectures.map((l) => (l.id === lectureId ? { ...l, moduleId } : l)),
            }
          : pl
      )
    );
  }, []);

  const reassignPlaylistSubject = useCallback(
    (playlistId: string, subjectId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) => (pl.id === playlistId ? { ...pl, subjectId } : pl))
      );
      showToast('Updated subject collection', 'info');
    },
    [showToast]
  );

  const createNote = useCallback(
    (input: Omit<Note, 'id' | 'updatedAt'>) => {
      const note: Note = {
        ...input,
        id: `note-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      };
      setNotes((prev) => [note, ...prev]);
      showToast('Note saved', 'success');
      return note;
    },
    [showToast]
  );

  const updateNote = useCallback((id: string, partial: Partial<Note>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...partial, updatedAt: new Date().toISOString() } : n))
    );
  }, []);

  const deleteNote = useCallback(
    (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      showToast('Note deleted', 'info');
    },
    [showToast]
  );

  const addTask = useCallback(
    (input: Omit<StudyTask, 'id'>) => {
      setTasks((prev) => [...prev, { ...input, id: `task-${Date.now()}` }]);
      showToast('Study task scheduled', 'success');
    },
    [showToast]
  );

  const toggleTaskComplete = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }, []);

  const rescheduleTask = useCallback(
    (id: string, newDate: string) => {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, date: newDate } : t)));
      showToast('Session rescheduled — take your time', 'info');
    },
    [showToast]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      showToast('Task removed', 'info');
    },
    [showToast]
  );

  const setFocusMode = useCallback((mode: FocusModeKind, customMinutes?: number) => {
    const sec = (customMinutes ? customMinutes * 60 : FOCUS_PRESETS[mode]);
    setFocusTimer((prev) => ({
      ...prev,
      mode,
      durationSec: sec,
      remainingSec: sec,
      running: false,
    }));
  }, []);

  const setFocusDurationMinutes = useCallback((minutes: number) => {
    const sec = Math.max(1, Math.min(120, minutes)) * 60;
    setFocusTimer((prev) => ({
      ...prev,
      durationSec: sec,
      remainingSec: sec,
      running: false,
    }));
  }, []);

  const toggleFocusRunning = useCallback(() => {
    setFocusTimer((prev) => ({ ...prev, running: !prev.running }));
  }, []);

  const resetFocusTimer = useCallback(() => {
    setFocusTimer((prev) => ({ ...prev, remainingSec: prev.durationSec, running: false }));
  }, []);

  const setFocusSubject = useCallback((subjectId: string) => {
    setFocusTimer((prev) => ({ ...prev, subjectId }));
  }, []);

  const signIn = useCallback(
    (name: string, email: string) => {
      const cleanName = name.trim() || 'Alex';
      setUser((prev) => ({
        ...prev,
        name: cleanName,
        email: email.trim() || prev.email,
        initials: cleanName.charAt(0).toUpperCase(),
        signedIn: true,
      }));
      showToast(`Welcome back, ${cleanName}`, 'success');
    },
    [showToast]
  );

  const signOut = useCallback(() => {
    setUser((prev) => ({ ...prev, signedIn: false }));
    showToast('Signed out', 'info');
  }, [showToast]);

  const connectYouTube = useCallback(
    (email?: string) => {
      setUser((prev) => ({
        ...prev,
        youtubeConnected: true,
        youtubeEmail: email || prev.email,
      }));
      showToast('YouTube connected (read-only simulation)', 'success');
    },
    [showToast]
  );

  const disconnectYouTube = useCallback(() => {
    setUser((prev) => ({ ...prev, youtubeConnected: false, youtubeEmail: undefined }));
    showToast('YouTube account disconnected', 'info');
  }, [showToast]);

  const exportAllData = useCallback(() => {
    const payload = JSON.stringify({ user, settings, subjects, playlists, notes, tasks }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mate-study-data.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Study data exported as JSON', 'success');
  }, [user, settings, subjects, playlists, notes, tasks, showToast]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSubjects(INITIAL_SUBJECTS);
    setPlaylists(INITIAL_PLAYLISTS);
    setNotes(INITIAL_NOTES);
    setTasks(INITIAL_TASKS);
    setUser(DEFAULT_USER);
    setSettings(DEFAULT_SETTINGS);
    showToast('Demo data restored', 'info');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        subjects,
        playlists,
        notes,
        tasks,
        user,
        settings,
        toasts,
        focusTimer,
        sidebarCollapsed,
        setSidebarCollapsed,
        toggleTheme,
        setTheme,
        updateSettings,
        updateUser,
        showToast,
        dismissToast,
        importPlaylistOrVideo,
        addImportedPlaylist,
        deletePlaylist,
        toggleLectureComplete,
        updateLectureProgress,
        addCustomSection,
        moveLectureToSection,
        reassignPlaylistSubject,
        createNote,
        updateNote,
        deleteNote,
        addTask,
        toggleTaskComplete,
        rescheduleTask,
        deleteTask,
        setFocusMode,
        setFocusDurationMinutes,
        toggleFocusRunning,
        resetFocusTimer,
        setFocusSubject,
        signIn,
        signOut,
        connectYouTube,
        disconnectYouTube,
        exportAllData,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
