import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  ListVideo,
  Maximize2,
  Minimize2,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  Sparkles,
  Subtitles,
  Trash2,
  Volume2,
  VolumeX,
  XCircle,
  ClipboardCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { ChatMessage } from '../types';
import { SAMPLE_QUIZZES, formatTime } from '../data/sampleData';

type StudyTab = 'content' | 'notes' | 'tutor' | 'quiz';

export const LearningWorkspacePage: React.FC = () => {
  const { playlistId, videoId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const playerContainerRef = useRef<HTMLDivElement>(null);

  const {
    playlists,
    notes,
    user,
    updateUser,
    toggleLectureComplete,
    updateLectureProgress,
    createNote,
    updateNote,
    deleteNote,
    focusTimer,
    toggleFocusRunning,
    showToast,
  } = useApp();

  const playlist = useMemo(
    () => playlists.find((p) => p.id === playlistId) ?? playlists[0],
    [playlists, playlistId]
  );

  const lectureIndex = useMemo(() => {
    if (!playlist) return 0;
    const found = playlist.lectures.findIndex((l) => l.id === videoId);
    return found >= 0 ? found : 0;
  }, [playlist, videoId]);

  const lecture = playlist?.lectures[lectureIndex];
  const prevLecture = lectureIndex > 0 ? playlist?.lectures[lectureIndex - 1] : undefined;
  const nextLecture =
    playlist && lectureIndex < playlist.lectures.length - 1
      ? playlist.lectures[lectureIndex + 1]
      : undefined;

  // Player state
  const [playing, setPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(lecture?.watchedSec ?? 0);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(false);
  const [speed, setSpeed] = useState(user.defaultPlaybackSpeed);
  const [showDesc, setShowDesc] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Layout state
  const [activeTab, setActiveTab] = useState<StudyTab>('content');
  const [panelOpen, setPanelOpen] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [showFocusTimer, setShowFocusTimer] = useState(true);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  // Notes state
  const [noteSearch, setNoteSearch] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteTitleDraft, setNoteTitleDraft] = useState('');

  // AI Tutor state
  const [tutorInput, setTutorInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'ai-welcome',
      role: 'assistant',
      content: `Hi ${user.name}, I'm your quiet AI study assistant for "${lecture?.title ?? 'this lecture'}". Ask me to explain a concept, summarize key ideas, or walk through an example step by step.`,
      timestamp: 'Just now',
    },
  ]);

  // Quiz state
  const lectureQuizzes = useMemo(() => {
    const exact = SAMPLE_QUIZZES.filter((q) => q.lectureId === lecture?.id);
    return exact.length > 0 ? exact : SAMPLE_QUIZZES.slice(0, 3);
  }, [lecture?.id]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [shortAnswers, setShortAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [reviewOnlyIncorrect, setReviewOnlyIncorrect] = useState(false);

  // Sync initial module expansion and resume position on lecture change
  useEffect(() => {
    if (!lecture) return;
    const tParam = Number(searchParams.get('t'));
    setCurrentSec(Number.isFinite(tParam) && tParam > 0 ? Math.min(tParam, lecture.durationSec) : lecture.watchedSec);
    setPlaying(false);
    setExpandedModules((prev) => ({ ...prev, [lecture.moduleId]: true }));
    setQuizAnswers({});
    setShortAnswers({});
    setQuizSubmitted(false);
    setReviewOnlyIncorrect(false);
  }, [lecture?.id, searchParams]);

  // Simulated playback tick
  useEffect(() => {
    if (!playing || !lecture) return;
    const id = window.setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + speed;
        if (next >= lecture.durationSec) {
          setPlaying(false);
          updateLectureProgress(playlist.id, lecture.id, lecture.durationSec);
          if (user.autoplayNext && nextLecture) {
            navigate(`/learn/${playlist.id}/${nextLecture.id}`);
          }
          return lecture.durationSec;
        }
        if (Math.floor(next) % 5 === 0) {
          updateLectureProgress(playlist.id, lecture.id, next);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, speed, lecture, playlist, nextLecture, user.autoplayNext, navigate, updateLectureProgress]);

  const lectureNotes = useMemo(() => {
    if (!lecture) return [];
    const q = noteSearch.trim().toLowerCase();
    return notes.filter(
      (n) =>
        n.lectureId === lecture.id &&
        (!q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
    );
  }, [notes, lecture, noteSearch]);

  useEffect(() => {
    if (lectureNotes.length > 0 && !lectureNotes.some((n) => n.id === activeNoteId)) {
      setActiveNoteId(lectureNotes[0].id);
      setNoteTitleDraft(lectureNotes[0].title);
      setNoteDraft(lectureNotes[0].content);
    } else if (lectureNotes.length === 0) {
      setActiveNoteId(null);
    }
  }, [lectureNotes, activeNoteId]);

  if (!playlist || !lecture) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-ink p-6">
        <div className="text-center space-y-3">
          <h1 className="font-display font-bold text-xl">Lecture not found</h1>
          <Link to="/library" className="inline-flex h-10 px-4 items-center rounded-btn bg-primary text-primary-foreground text-sm font-medium">
            Back to Library
          </Link>
        </div>
      </div>
    );
  }

  const completedCount = playlist.lectures.filter((l) => l.completed).length;

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement && playerContainerRef.current) {
      playerContainerRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleAddTimestampedNote = () => {
    setActiveTab('notes');
    setPanelOpen(true);
    const stamp = formatTime(currentSec);
    if (activeNoteId) {
      const existing = notes.find((n) => n.id === activeNoteId);
      if (existing) {
        const updatedContent = `${existing.content}${existing.content ? '\n' : ''}• [${stamp}] `;
        const updatedTimestamps = Array.from(new Set([...existing.timestamps, Math.floor(currentSec)]));
        updateNote(existing.id, { content: updatedContent, timestamps: updatedTimestamps });
        setNoteDraft(updatedContent);
        showToast(`Timestamp ${stamp} inserted`, 'info');
        return;
      }
    }
    const created = createNote({
      subjectId: playlist.subjectId,
      playlistId: playlist.id,
      lectureId: lecture.id,
      title: `Notes: ${lecture.title}`,
      content: `• [${stamp}] `,
      timestamps: [Math.floor(currentSec)],
    });
    setActiveNoteId(created.id);
    setNoteTitleDraft(created.title);
    setNoteDraft(created.content);
  };

  const handleExportNotes = () => {
    const md = lectureNotes
      .map((n) => `# ${n.title}\n\n${n.content}\n`)
      .join('\n---\n\n');
    const blob = new Blob([md || `# ${lecture.title}\n\nNo notes yet.`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${lecture.title.toLowerCase().replace(/\s+/g, '-')}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Notes exported as Markdown', 'success');
  };

  const sendTutorMessage = (text: string) => {
    const q = text.trim();
    if (!q) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: formatTime(currentSec),
    };
    const replyContent = q.toLowerCase().includes('summar')
      ? `**Summary (AI-generated, simulated):** "${lecture.title}" focuses on three core ideas:\n1. Core intuition and definitions.\n2. Worked examples linking theory to real problems.\n3. Key formulas and common pitfalls to check before solving practice sets.`
      : q.toLowerCase().includes('example')
        ? `**Worked Example (AI-generated, simulated):** For "${lecture.title}", start by listing given quantities, draw a quick diagram or write the defining equation, then substitute values step by step and check units at the end.`
        : `**Explanation (AI-generated, simulated):** In the context of "${lecture.title}", "${q}" builds directly on the earlier modules. Try pausing around ${formatTime(currentSec)} and writing a one-sentence summary in your own words to lock it in.`;
    const aiMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      content: replyContent,
      timestamp: 'AI Tutor',
    };
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setTutorInput('');
  };

  const mcqItems = lectureQuizzes.filter((q) => q.type === 'mcq');
  const correctMcqCount = mcqItems.filter((q) => quizAnswers[q.id] === q.correctIndex).length;

  const displayedQuizzes = reviewOnlyIncorrect
    ? lectureQuizzes.filter((q) => q.type === 'mcq' && quizAnswers[q.id] !== q.correctIndex)
    : lectureQuizzes;

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const cycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5, 2];
    const idx = speeds.indexOf(speed);
    const next = speeds[(idx + 1) % speeds.length];
    setSpeed(next);
    updateUser({ defaultPlaybackSpeed: next });
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Minimal Top Bar */}
      {!focusMode && (
        <header className="sticky top-0 z-30 h-14 px-4 md:px-5 border-b border-border bg-surface/95 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/dashboard" className="shrink-0">
              <BrandLogo size="sm" />
            </Link>
            <span className="h-5 w-px bg-border hidden sm:block" />
            <Link
              to="/library"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Library
            </Link>
            <span className="text-border hidden md:inline">/</span>
            <span className="hidden md:block text-sm font-medium text-ink truncate">
              {playlist.title}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFocusMode(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-secondary transition-colors"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Focus Mode</span>
            </button>
            <button
              type="button"
              onClick={() => setPanelOpen(!panelOpen)}
              aria-label={panelOpen ? 'Collapse study panel' : 'Expand study panel'}
              className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-btn border border-border bg-surface text-ink-muted hover:text-ink hover:bg-surface-secondary transition-colors"
            >
              {panelOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
            </button>
            <ThemeToggle className="!h-8 !w-8" />
            <Link
              to="/settings"
              className="h-8 w-8 rounded-full bg-primary text-primary-foreground inline-flex items-center justify-center text-xs font-semibold"
            >
              {user.initials}
            </Link>
          </div>
        </header>
      )}

      {/* Focus Mode Floating Exit & Optional Timer */}
      {focusMode && (
        <div className="h-14 px-5 flex items-center justify-between border-b border-border/60 bg-canvas">
          <button
            type="button"
            onClick={() => setFocusMode(false)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-secondary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Exit Focus Mode
          </button>
          <div className="flex items-center gap-3">
            {showFocusTimer && (
              <button
                type="button"
                onClick={toggleFocusRunning}
                className="inline-flex items-center gap-2 h-8 px-3 rounded-full bg-pastel-sage-soft text-pastel-sage-ink text-xs font-mono font-medium tabular-nums"
              >
                <Clock className="h-3.5 w-3.5" />
                {formatTime(focusTimer.remainingSec)}
                {focusTimer.running ? ' · Pause' : ' · Start'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFocusTimer(!showFocusTimer)}
              className="text-xs text-ink-muted hover:text-ink"
            >
              {showFocusTimer ? 'Hide timer' : 'Show timer'}
            </button>
            <ThemeToggle className="!h-8 !w-8" />
          </div>
        </div>
      )}

      {/* Workspace Body */}
      <div
        className={`flex-1 w-full mx-auto p-4 md:p-5 lg:p-6 ${
          focusMode
            ? 'max-w-5xl flex flex-col justify-center'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start'
        }`}
      >
        {/* Left: Video Player + Controls (~68% -> 8/12) */}
        <section
          className={
            focusMode
              ? 'w-full space-y-3'
              : panelOpen
                ? 'lg:col-span-8 space-y-4 min-w-0'
                : 'lg:col-span-12 space-y-4 min-w-0'
          }
        >
          {/* 16:9 Player Frame */}
          <div
            ref={playerContainerRef}
            className="relative w-full aspect-video rounded-2xl border border-border overflow-hidden bg-pastel-sage-soft/60 dark:bg-surface-secondary shadow-subtle group"
          >
            {lecture.youtubeVideoId ? (
              <iframe
                key={lecture.youtubeVideoId}
                title={lecture.title}
                src={`https://www.youtube.com/embed/${lecture.youtubeVideoId}?rel=0&modestbranding=1`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : playlist.youtubePlaylistId && playlist.isImported ? (
              <iframe
                key={playlist.youtubePlaylistId}
                title={playlist.title}
                src={`https://www.youtube.com/embed/videoseries?list=${playlist.youtubePlaylistId}&rel=0&modestbranding=1`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : (
              <>
                <img
                  src={lecture.thumbnail}
                  alt={lecture.title}
                  className="w-full h-full object-cover opacity-85 dark:opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-ink/10" />

                {/* Top pill badge */}
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-surface/90 text-ink text-xs font-medium border border-border">
                    {playlist.title.split(' ')[0]} · Lecture {String(lecture.number).padStart(2, '0')}
                  </span>
                  {playing && (
                    <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[11px] font-medium">
                      Playing {speed}x
                    </span>
                  )}
                </div>

                {/* Center Play Overlay */}
                <button
                  type="button"
                  onClick={() => setPlaying(!playing)}
                  aria-label={playing ? 'Pause lecture' : 'Play lecture'}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 focus:outline-none"
                >
                  <span
                    className={`h-16 w-16 rounded-full bg-surface/95 text-ink border border-border shadow-popover inline-flex items-center justify-center transition-transform ${
                      playing ? 'opacity-0 group-hover:opacity-100 scale-95' : 'opacity-100 hover:scale-105'
                    }`}
                  >
                    {playing ? (
                      <Pause className="h-6 w-6 fill-current" />
                    ) : (
                      <Play className="h-6 w-6 fill-current ml-0.5" />
                    )}
                  </span>
                  {!playing && (
                    <span className="font-display font-bold text-xl sm:text-2xl text-ink bg-surface/85 px-4 py-1.5 rounded-xl border border-border max-w-[85%] truncate">
                      {lecture.title}
                    </span>
                  )}
                </button>

                {/* Simulated Captions */}
                {captions && (
                  <div className="absolute bottom-16 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-lg bg-[#171A1E]/85 text-[#E9EDF1] text-xs sm:text-sm max-w-[85%] text-center">
                    “Notice how the phase angle determines whether the circuit behaves inductively or capacitively.”
                  </div>
                )}

                {/* Bottom Controls Bar */}
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-[#20252B]/90 text-[#E9EDF1] px-3.5 py-2.5 space-y-2">
                  {/* Seek Bar */}
                  <input
                    type="range"
                    min={0}
                    max={lecture.durationSec}
                    value={Math.floor(currentSec)}
                    aria-label="Seek lecture timeline"
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setCurrentSec(val);
                      updateLectureProgress(playlist.id, lecture.id, val);
                    }}
                    className="w-full h-1.5 accent-[#A8BBA2] cursor-pointer"
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setPlaying(!playing)}
                        aria-label={playing ? 'Pause' : 'Play'}
                        className="hover:text-[#A8BBA2] transition-colors"
                      >
                        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMuted(!muted)}
                        aria-label={muted ? 'Unmute' : 'Mute'}
                        className="hover:text-[#A8BBA2] transition-colors"
                      >
                        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                      <span className="font-mono tabular-nums text-[11px] sm:text-xs">
                        {formatTime(currentSec)} / {lecture.durationLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setCaptions(!captions)}
                        aria-label="Toggle captions"
                        className={`transition-colors ${captions ? 'text-[#A8BBA2]' : 'hover:text-[#A8BBA2]'}`}
                      >
                        <Subtitles className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={cycleSpeed}
                        className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20"
                      >
                        {speed}x
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        aria-label="Toggle fullscreen"
                        className="hover:text-[#A8BBA2] transition-colors"
                      >
                        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Below-Player Metadata & Actions */}
          {!focusMode && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <h1 className="font-display font-bold text-xl sm:text-2xl text-ink">
                    Lecture {String(lecture.number).padStart(2, '0')}: {lecture.title}
                  </h1>
                  <p className="text-sm text-ink-muted">
                    {playlist.channelName} · {playlist.title} · Lecture {lecture.number} of {playlist.lectures.length}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!prevLecture}
                    onClick={() => prevLecture && navigate(`/learn/${playlist.id}/${prevLecture.id}`)}
                    className="inline-flex items-center gap-1 h-9 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink disabled:opacity-40 hover:bg-surface-secondary transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!nextLecture}
                    onClick={() => nextLecture && navigate(`/learn/${playlist.id}/${nextLecture.id}`)}
                    className="inline-flex items-center gap-1 h-9 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink disabled:opacity-40 hover:bg-surface-secondary transition-colors"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleLectureComplete(playlist.id, lecture.id)}
                  className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-btn text-xs font-medium transition-colors ${
                    lecture.completed
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-pastel-sage-soft text-pastel-sage-ink border border-pastel-sage hover:bg-pastel-sage/60'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  {lecture.completed ? 'Completed' : 'Mark as Completed'}
                </button>
                <button
                  type="button"
                  onClick={handleAddTimestampedNote}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-btn border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-secondary transition-colors"
                >
                  <NotebookPen className="h-3.5 w-3.5" />
                  Add Timestamped Note ({formatTime(currentSec)})
                </button>
                <button
                  type="button"
                  onClick={() => setShowDesc(!showDesc)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-btn border border-border bg-surface text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-secondary transition-colors"
                >
                  Description
                  {showDesc ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>

              {showDesc && (
                <div className="rounded-card border border-border bg-surface p-4 text-sm text-ink-muted leading-relaxed">
                  {lecture.description}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right: Study Panel (~32% -> 4/12) */}
        {!focusMode && panelOpen && (
          <aside className="lg:col-span-4 rounded-2xl border border-border bg-surface shadow-subtle flex flex-col max-h-[calc(100vh-6rem)] lg:sticky lg:top-20 overflow-hidden">
            {/* 4 Color-coded Study Tabs */}
            <div className="p-2 border-b border-border grid grid-cols-4 gap-1 bg-surface-secondary/50">
              {(
                [
                  { id: 'content', label: 'Content', icon: ListVideo, activeCls: 'bg-pastel-sage-soft text-pastel-sage-ink border-pastel-sage/50' },
                  { id: 'notes', label: 'Notes', icon: NotebookPen, activeCls: 'bg-surface-warm text-ink border-border' },
                  { id: 'tutor', label: 'AI Tutor', icon: Sparkles, activeCls: 'bg-pastel-sky-soft text-pastel-sky-ink border-pastel-sky/60' },
                  { id: 'quiz', label: 'Quiz', icon: ClipboardCheck, activeCls: 'bg-pastel-lavender-soft text-pastel-lavender-ink border-pastel-lavender/70' },
                ] as const
              ).map(({ id, label, icon: Icon, activeCls }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 h-9 px-2 rounded-btn text-[11px] font-medium border transition-colors ${
                      isActive ? activeCls : 'border-transparent text-ink-muted hover:text-ink hover:bg-surface'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Body */}
            <div className="flex-1 overflow-y-auto p-4">
              {/* TAB 1: CONTENT */}
              {activeTab === 'content' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-semibold text-sm text-ink">Course Content</h2>
                    <span className="text-xs font-mono tabular-nums text-ink-muted">
                      {completedCount} of {playlist.lectures.length} completed
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {playlist.modules.map((mod) => {
                      const items = playlist.lectures.filter((l) => l.moduleId === mod.id);
                      const modDone = items.filter((i) => i.completed).length;
                      const expanded = expandedModules[mod.id] ?? mod.id === lecture.moduleId;
                      return (
                        <div key={mod.id} className="rounded-card border border-border overflow-hidden">
                          <button
                            type="button"
                            onClick={() => toggleModule(mod.id)}
                            className="w-full px-3 py-2.5 bg-surface-secondary/70 hover:bg-surface-secondary flex items-center justify-between gap-2 text-left"
                          >
                            <span className="text-xs font-semibold text-ink truncate">{mod.title}</span>
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-ink-muted shrink-0">
                              {modDone}/{items.length}
                              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                            </span>
                          </button>

                          {expanded && (
                            <div className="divide-y divide-border/60">
                              {items.map((item) => {
                                const isCurrent = item.id === lecture.id;
                                const pct = Math.round((item.watchedSec / item.durationSec) * 100);
                                return (
                                  <div
                                    key={item.id}
                                    className={`flex items-start gap-2.5 p-2.5 transition-colors ${
                                      isCurrent ? 'bg-pastel-sage-soft/55' : 'hover:bg-surface-secondary/40'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      aria-label={item.completed ? 'Mark incomplete' : 'Mark complete'}
                                      onClick={() => toggleLectureComplete(playlist.id, item.id)}
                                      className={`mt-1 h-4 w-4 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors ${
                                        item.completed
                                          ? 'bg-primary border-primary text-primary-foreground'
                                          : 'border-border hover:border-primary'
                                      }`}
                                    >
                                      {item.completed && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                                    </button>
                                    <Link
                                      to={`/learn/${playlist.id}/${item.id}`}
                                      className="flex-1 min-w-0 flex gap-2.5 items-center"
                                    >
                                      <img
                                        src={item.thumbnail}
                                        alt=""
                                        className="w-12 h-8 rounded-md object-cover border border-border shrink-0"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className={`text-xs truncate ${isCurrent ? 'font-semibold text-ink' : 'text-ink'}`}>
                                          {String(item.number).padStart(2, '0')} · {item.title}
                                        </p>
                                        <p className="text-[11px] font-mono tabular-nums text-ink-muted">
                                          {item.durationLabel}
                                          {isCurrent && ' · Playing'}
                                          {!isCurrent && !item.completed && pct > 0 && ` · ${pct}%`}
                                        </p>
                                      </div>
                                    </Link>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {nextLecture && (
                    <div className="rounded-card border border-border bg-surface-warm p-3 space-y-1">
                      <p className="text-[11px] font-medium text-ink-muted">Up Next</p>
                      <Link
                        to={`/learn/${playlist.id}/${nextLecture.id}`}
                        className="text-xs font-semibold text-ink hover:text-primary block truncate"
                      >
                        {String(nextLecture.number).padStart(2, '0')} · {nextLecture.title}
                      </Link>
                    </div>
                  )}

                  <label className="flex items-center justify-between pt-2 border-t border-border text-xs text-ink-muted cursor-pointer">
                    <span>Autoplay next lecture</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={user.autoplayNext}
                      onClick={() => updateUser({ autoplayNext: !user.autoplayNext })}
                      className={`w-9 h-5 rounded-full transition-colors p-0.5 ${
                        user.autoplayNext ? 'bg-primary' : 'bg-surface-secondary border border-border'
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-surface shadow-sm transition-transform ${
                          user.autoplayNext ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </label>
                </div>
              )}

              {/* TAB 2: NOTES */}
              {activeTab === 'notes' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display font-semibold text-sm text-ink">Lecture Notes</h2>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleExportNotes}
                        title="Export notes as Markdown"
                        className="h-7 px-2 rounded-btn border border-border text-[11px] font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1"
                      >
                        <Download className="h-3 w-3" />
                        Export
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const created = createNote({
                            subjectId: playlist.subjectId,
                            playlistId: playlist.id,
                            lectureId: lecture.id,
                            title: `Note ${lectureNotes.length + 1}`,
                            content: '',
                            timestamps: [],
                          });
                          setActiveNoteId(created.id);
                          setNoteTitleDraft(created.title);
                          setNoteDraft('');
                        }}
                        className="h-7 px-2 rounded-btn bg-primary text-primary-foreground text-[11px] font-medium inline-flex items-center gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        New
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={noteSearch}
                      onChange={(e) => setNoteSearch(e.target.value)}
                      placeholder="Search lecture notes…"
                      className="w-full h-8 pl-8 pr-2.5 rounded-btn border border-border bg-canvas text-xs text-ink focus:border-primary focus:outline-none"
                    />
                  </div>

                  {lectureNotes.length > 0 && (
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {lectureNotes.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setActiveNoteId(n.id);
                            setNoteTitleDraft(n.title);
                            setNoteDraft(n.content);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 border transition-colors ${
                            n.id === activeNoteId
                              ? 'bg-surface-warm border-border text-ink'
                              : 'bg-canvas border-transparent text-ink-muted hover:text-ink'
                          }`}
                        >
                          {n.title}
                        </button>
                      ))}
                    </div>
                  )}

                  {activeNoteId ? (
                    <div className="space-y-2.5">
                      <input
                        value={noteTitleDraft}
                        onChange={(e) => {
                          setNoteTitleDraft(e.target.value);
                          updateNote(activeNoteId, { title: e.target.value });
                        }}
                        className="w-full font-semibold text-sm text-ink bg-transparent border-b border-border pb-1 focus:border-primary focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleAddTimestampedNote}
                          className="px-2 py-0.5 rounded-md bg-pastel-sky-soft text-pastel-sky-ink font-mono text-[11px] font-medium"
                        >
                          + {formatTime(currentSec)}
                        </button>
                        {notes
                          .find((n) => n.id === activeNoteId)
                          ?.timestamps.map((ts) => (
                            <button
                              key={ts}
                              type="button"
                              onClick={() => {
                                setCurrentSec(ts);
                                showToast(`Jumped to ${formatTime(ts)}`, 'info');
                              }}
                              className="px-2 py-0.5 rounded-md bg-surface-secondary text-ink font-mono text-[11px] hover:bg-pastel-sage-soft transition-colors"
                            >
                              {formatTime(ts)}
                            </button>
                          ))}
                      </div>

                      <textarea
                        rows={10}
                        value={noteDraft}
                        onChange={(e) => {
                          setNoteDraft(e.target.value);
                          updateNote(activeNoteId, { content: e.target.value });
                        }}
                        placeholder="Write your lecture notes here… Changes save automatically."
                        className="w-full rounded-card border border-border bg-canvas p-3 text-xs text-ink leading-relaxed focus:border-primary focus:outline-none resize-y"
                      />

                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span>Saved automatically</span>
                        <button
                          type="button"
                          onClick={() => deleteNote(activeNoteId)}
                          className="inline-flex items-center gap-1 text-ink-muted hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-card border border-dashed border-border p-6 text-center space-y-2">
                      <p className="text-xs text-ink-muted">No notes for this lecture yet.</p>
                      <button
                        type="button"
                        onClick={handleAddTimestampedNote}
                        className="h-8 px-3 rounded-btn bg-primary text-primary-foreground text-xs font-medium"
                      >
                        Add Timestamped Note
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: AI TUTOR */}
              {activeTab === 'tutor' && (
                <div className="flex flex-col h-full min-h-[380px] gap-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-semibold text-sm text-ink">AI Tutor</h2>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-pastel-sky-soft text-pastel-sky-ink">
                      Simulated AI
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {['Summarize lecture', 'Explain this concept', 'Give an example', 'Step-by-step guide'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => sendTutorMessage(p)}
                        className="px-2.5 py-1 rounded-full border border-border bg-canvas text-[11px] text-ink-muted hover:text-ink hover:bg-pastel-sky-soft/60 transition-colors"
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-card p-3 text-xs leading-relaxed whitespace-pre-line ${
                          m.role === 'user'
                            ? 'bg-primary text-primary-foreground ml-6'
                            : 'bg-pastel-sky-soft/55 text-ink mr-4 border border-pastel-sky/40'
                        }`}
                      >
                        <p>{m.content}</p>
                        <span className="block mt-1 text-[10px] opacity-70">{m.timestamp}</span>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendTutorMessage(tutorInput);
                    }}
                    className="flex gap-2 pt-2 border-t border-border"
                  >
                    <input
                      value={tutorInput}
                      onChange={(e) => setTutorInput(e.target.value)}
                      placeholder="Ask about this lecture…"
                      className="flex-1 h-9 px-3 rounded-btn border border-border bg-canvas text-xs text-ink focus:border-secondary focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Send message"
                      className="h-9 w-9 inline-flex items-center justify-center rounded-btn bg-secondary text-secondary-foreground hover:bg-secondary-hover"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 4: QUIZ */}
              {activeTab === 'quiz' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-semibold text-sm text-ink">Practice Quiz</h2>
                    <span className="text-[11px] font-mono tabular-nums text-ink-muted">
                      {Object.keys(quizAnswers).length}/{mcqItems.length} answered
                    </span>
                  </div>

                  {quizSubmitted && (
                    <div className="rounded-card border border-pastel-lavender bg-pastel-lavender-soft p-3 text-xs text-pastel-lavender-ink flex items-center justify-between gap-2">
                      <span className="font-medium">
                        Score: {correctMcqCount}/{mcqItems.length} multiple-choice correct
                      </span>
                      <button
                        type="button"
                        onClick={() => setReviewOnlyIncorrect(!reviewOnlyIncorrect)}
                        className="underline font-semibold"
                      >
                        {reviewOnlyIncorrect ? 'Show all' : 'Review incorrect'}
                      </button>
                    </div>
                  )}

                  <div className="space-y-3.5">
                    {displayedQuizzes.map((q, idx) => (
                      <div key={q.id} className="rounded-card border border-border bg-canvas p-3 space-y-2.5">
                        <p className="text-xs font-medium text-ink leading-snug">
                          {idx + 1}. {q.question}
                        </p>
                        {q.type === 'mcq' && q.options && (
                          <div className="space-y-1.5">
                            {q.options.map((opt, optIdx) => {
                              const picked = quizAnswers[q.id] === optIdx;
                              const isCorrect = q.correctIndex === optIdx;
                              let cls = 'border-border bg-surface text-ink hover:bg-surface-secondary';
                              if (quizSubmitted) {
                                if (isCorrect) cls = 'border-primary bg-pastel-sage-soft text-pastel-sage-ink';
                                else if (picked && !isCorrect) cls = 'border-red-300 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300';
                              } else if (picked) {
                                cls = 'border-pastel-lavender bg-pastel-lavender-soft text-pastel-lavender-ink';
                              }
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={quizSubmitted}
                                  onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                                  className={`w-full text-left px-2.5 py-2 rounded-btn border text-xs flex items-center justify-between gap-2 transition-colors ${cls}`}
                                >
                                  <span>{opt}</span>
                                  {quizSubmitted && isCorrect && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                                  {quizSubmitted && picked && !isCorrect && <XCircle className="h-3.5 w-3.5 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {q.type === 'short' && (
                          <textarea
                            rows={2}
                            value={shortAnswers[q.id] ?? ''}
                            onChange={(e) => setShortAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                            placeholder="Write a brief answer…"
                            className="w-full rounded-btn border border-border bg-surface p-2 text-xs text-ink focus:border-primary focus:outline-none"
                          />
                        )}
                        {quizSubmitted && (
                          <p className="text-[11px] text-ink-muted bg-surface-warm p-2 rounded-md border border-border/70">
                            <strong className="text-ink">Explanation:</strong> {q.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (quizSubmitted) {
                        setQuizSubmitted(false);
                        setQuizAnswers({});
                        setReviewOnlyIncorrect(false);
                      } else {
                        setQuizSubmitted(true);
                      }
                    }}
                    className="w-full h-9 rounded-btn bg-pastel-lavender text-pastel-lavender-ink text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    {quizSubmitted ? 'Retake Quiz' : 'Check Answers'}
                  </button>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
