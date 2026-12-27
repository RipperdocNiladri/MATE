import {
  Milestone,
  Note,
  Playlist,
  QuizQuestion,
  StudyTask,
  Subject,
  WeeklyActivityPoint,
} from '../types';

export const INITIAL_SUBJECTS: Subject[] = [
  {
    id: 'sub-python',
    name: 'Python Programming',
    shortName: 'Python',
    tone: 'sage',
    icon: 'code',
    description: 'Core syntax, data structures, functions, and clean problem solving.',
  },
  {
    id: 'sub-math',
    name: 'Engineering Mathematics',
    shortName: 'Eng. Math',
    tone: 'sky',
    icon: 'sigma',
    description: 'Linear algebra, matrices, eigenvalues, and differential equations.',
  },
  {
    id: 'sub-ee',
    name: 'Electrical Engineering',
    shortName: 'Electrical Eng.',
    tone: 'peach',
    icon: 'zap',
    description: 'DC circuits, AC phasors, resonance, and network theorems.',
  },
  {
    id: 'sub-physics',
    name: 'Physics',
    shortName: 'Physics',
    tone: 'lavender',
    icon: 'flask',
    description: 'Classical mechanics, waves, optics, and introductory electromagnetism.',
  },
];

export const INITIAL_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-bee',
    type: 'playlist',
    title: 'Basic Electrical Engineering',
    channelName: 'Prof. R. Subramanian',
    subjectId: 'sub-ee',
    description:
      'A calm, structured university series covering DC networks, single-phase AC analysis, phasor algebra, resonance, and fundamental circuit theorems with worked numerical examples.',
    thumbnail: '/images/wave-sage.png',
    totalDurationLabel: '14h 35m',
    youtubePlaylistId: 'PL-BEE-AC-Circuits',
    lastStudiedAt: '2026-12-27T09:15:00Z',
    modules: [
      { id: 'bee-m1', title: 'Module 01 — DC Circuits' },
      { id: 'bee-m2', title: 'Module 02 — AC Circuits & Phasors' },
      { id: 'bee-m3', title: 'Module 03 — Network Theorems' },
    ],
    lectures: [
      {
        id: 'bee-l1',
        playlistId: 'pl-bee',
        moduleId: 'bee-m1',
        number: 1,
        title: 'Charge, Current & Voltage',
        durationSec: 2140,
        durationLabel: '35:40',
        watchedSec: 2140,
        completed: true,
        thumbnail: '/images/wave-sage.png',
        description: 'Foundational definitions of charge, electric current, potential difference, and passive sign convention.',
      },
      {
        id: 'bee-l2',
        playlistId: 'pl-bee',
        moduleId: 'bee-m1',
        number: 2,
        title: "Ohm's Law & Kirchhoff's Laws",
        durationSec: 2680,
        durationLabel: '44:40',
        watchedSec: 2680,
        completed: true,
        thumbnail: '/images/wave-sage.png',
        description: 'Applying KCL and KVL to multi-loop resistive circuits step by step.',
      },
      {
        id: 'bee-l3',
        playlistId: 'pl-bee',
        moduleId: 'bee-m1',
        number: 3,
        title: 'Mesh & Nodal Analysis',
        durationSec: 2910,
        durationLabel: '48:30',
        watchedSec: 2910,
        completed: true,
        thumbnail: '/images/wave-sage.png',
        description: 'Systematic equations for solving complex DC circuits with dependent and independent sources.',
      },
      {
        id: 'bee-l4',
        playlistId: 'pl-bee',
        moduleId: 'bee-m2',
        number: 4,
        title: 'Introduction to AC Waveforms',
        durationSec: 2900,
        durationLabel: '48:20',
        watchedSec: 2900,
        completed: true,
        thumbnail: '/images/wave-sage.png',
        description: 'Sinusoidal waveforms, RMS vs average values, form factor, and crest factor.',
      },
      {
        id: 'bee-l5',
        playlistId: 'pl-bee',
        moduleId: 'bee-m2',
        number: 5,
        title: 'AC Circuits & Phasors',
        durationSec: 3341,
        durationLabel: '55:41',
        watchedSec: 1901,
        completed: false,
        thumbnail: '/images/wave-sage.png',
        description:
          'Representing sinusoids as rotating phasors, rectangular vs polar form, and analyzing pure R, L, and C elements in steady-state AC.',
      },
      {
        id: 'bee-l6',
        playlistId: 'pl-bee',
        moduleId: 'bee-m2',
        number: 6,
        title: 'RLC Series Circuit',
        durationSec: 3138,
        durationLabel: '52:18',
        watchedSec: 0,
        completed: false,
        thumbnail: '/images/wave-sage.png',
        description: 'Impedance triangles, phase angle calculation, power factor, and active vs reactive power.',
      },
      {
        id: 'bee-l7',
        playlistId: 'pl-bee',
        moduleId: 'bee-m2',
        number: 7,
        title: 'Resonance in AC Circuits',
        durationSec: 2769,
        durationLabel: '46:09',
        watchedSec: 0,
        completed: false,
        thumbnail: '/images/wave-sage.png',
        description: 'Series and parallel resonance conditions, quality factor, bandwidth, and half-power frequencies.',
      },
      {
        id: 'bee-l8',
        playlistId: 'pl-bee',
        moduleId: 'bee-m3',
        number: 8,
        title: 'Superposition Theorem',
        durationSec: 2450,
        durationLabel: '40:50',
        watchedSec: 0,
        completed: false,
        thumbnail: '/images/wave-sage.png',
        description: 'Breaking linear bilateral networks into single-source sub-circuits.',
      },
      {
        id: 'bee-l9',
        playlistId: 'pl-bee',
        moduleId: 'bee-m3',
        number: 9,
        title: "Thevenin's & Norton's Theorems",
        durationSec: 2990,
        durationLabel: '49:50',
        watchedSec: 0,
        completed: false,
        thumbnail: '/images/wave-sage.png',
        description: 'Reducing complex two-terminal networks into equivalent voltage or current sources.',
      },
    ],
  },
  {
    id: 'pl-python',
    type: 'playlist',
    title: 'Python for Data Structures',
    channelName: 'CS50 OpenCourseWare',
    subjectId: 'sub-python',
    description:
      'Learn Python fundamentals, strings, lists, dictionaries, functions, and clean modular thinking through calm, practical examples.',
    thumbnail: '/images/wave-sky.png',
    totalDurationLabel: '11h 12m',
    youtubePlaylistId: 'PL-CS50-Python-DS',
    lastStudiedAt: '2026-12-26T16:40:00Z',
    modules: [
      { id: 'py-m1', title: 'Module 01 — Python Fundamentals' },
      { id: 'py-m2', title: 'Module 02 — Strings and Conditionals' },
      { id: 'py-m3', title: 'Module 03 — Lists, Tuples & Dictionaries' },
      { id: 'py-m4', title: 'Module 04 — Loops and Functions' },
    ],
    lectures: [
      {
        id: 'py-l1',
        playlistId: 'pl-python',
        moduleId: 'py-m1',
        number: 1,
        title: 'Variables, Types & Expressions',
        durationSec: 1840,
        durationLabel: '30:40',
        watchedSec: 1840,
        completed: true,
        thumbnail: '/images/wave-sky.png',
        description: 'Dynamic typing, numbers, booleans, and writing readable expressions.',
      },
      {
        id: 'py-l2',
        playlistId: 'pl-python',
        moduleId: 'py-m2',
        number: 2,
        title: 'String Slicing & Methods',
        durationSec: 2120,
        durationLabel: '35:20',
        watchedSec: 2120,
        completed: true,
        thumbnail: '/images/wave-sky.png',
        description: 'Formatting, indexing, immutability, and common string utilities.',
      },
      {
        id: 'py-l3',
        playlistId: 'pl-python',
        moduleId: 'py-m2',
        number: 3,
        title: 'Conditionals & Pattern Matching',
        durationSec: 1960,
        durationLabel: '32:40',
        watchedSec: 1960,
        completed: true,
        thumbnail: '/images/wave-sky.png',
        description: 'Branching cleanly with if/elif/else, guard clauses, and match statements.',
      },
      {
        id: 'py-l4',
        playlistId: 'pl-python',
        moduleId: 'py-m3',
        number: 4,
        title: 'Lists, Tuples & Comprehensions',
        durationSec: 2490,
        durationLabel: '41:30',
        watchedSec: 1120,
        completed: false,
        thumbnail: '/images/wave-sky.png',
        description: 'Mutable sequences, unpacking tuples, and expressive list comprehensions.',
      },
      {
        id: 'py-l5',
        playlistId: 'pl-python',
        moduleId: 'py-m3',
        number: 5,
        title: 'Dictionaries & Sets',
        durationSec: 2280,
        durationLabel: '38:00',
        watchedSec: 0,
        completed: false,
        thumbnail: '/images/wave-sky.png',
        description: 'Hash maps, lookups in constant time, and set algebra operations.',
      },
      {
        id: 'py-l6',
        playlistId: 'pl-python',
        moduleId: 'py-m4',
        number: 6,
        title: 'Loops, Iterators & Pure Functions',
        durationSec: 2710,
        durationLabel: '45:10',
        watchedSec: 0,
        completed: false,
        thumbnail: '/images/wave-sky.png',
        description: 'Writing maintainable functions, scope rules, and iteration patterns.',
      },
    ],
  },
  {
    id: 'pl-linalg',
    type: 'playlist',
    title: 'Linear Algebra & Matrices',
    channelName: 'MIT OpenCourseWare',
    subjectId: 'sub-math',
    description:
      'Geometric intuition for vectors, matrix transformations, determinants, eigenvalues, and orthogonality.',
    thumbnail: '/images/study-room.png',
    totalDurationLabel: '9h 48m',
    youtubePlaylistId: 'PL-MIT-1806-LA',
    lastStudiedAt: '2026-12-25T14:20:00Z',
    modules: [
      { id: 'la-m1', title: 'Module 01 — Vectors & Spaces' },
      { id: 'la-m2', title: 'Module 02 — Eigenvalues & Diagonalization' },
    ],
    lectures: [
      {
        id: 'la-l1',
        playlistId: 'pl-linalg',
        moduleId: 'la-m1',
        number: 1,
        title: 'The Geometry of Linear Equations',
        durationSec: 2390,
        durationLabel: '39:50',
        watchedSec: 2390,
        completed: true,
        thumbnail: '/images/study-room.png',
        description: 'Row picture vs column picture of linear systems.',
      },
      {
        id: 'la-l2',
        playlistId: 'pl-linalg',
        moduleId: 'la-m1',
        number: 2,
        title: 'Elimination with Matrices',
        durationSec: 2820,
        durationLabel: '47:00',
        watchedSec: 2820,
        completed: true,
        thumbnail: '/images/study-room.png',
        description: 'Gaussian elimination, pivots, and LU factorization.',
      },
      {
        id: 'la-l3',
        playlistId: 'pl-linalg',
        moduleId: 'la-m2',
        number: 3,
        title: 'Eigenvalues & Eigenvectors',
        durationSec: 3060,
        durationLabel: '51:00',
        watchedSec: 640,
        completed: false,
        thumbnail: '/images/study-room.png',
        description: 'Invariant directions of linear transformations and characteristic polynomials.',
      },
      {
        id: 'la-l4',
        playlistId: 'pl-linalg',
        moduleId: 'la-m2',
        number: 4,
        title: 'Diagonalization & Powers of A',
        durationSec: 2640,
        durationLabel: '44:00',
        watchedSec: 0,
        completed: false,
        thumbnail: '/images/study-room.png',
        description: 'Computing matrix powers and solving discrete dynamical systems.',
      },
    ],
  },
  {
    id: 'pl-waves',
    type: 'video',
    title: 'Standing Waves & Harmonics Explained',
    channelName: 'Physics Visualized',
    subjectId: 'sub-physics',
    description:
      'A focused standalone lecture breaking down interference, nodes, antinodes, and standing wave patterns on strings and air columns.',
    thumbnail: '/images/hero-desk.png',
    totalDurationLabel: '42:15',
    lastStudiedAt: '2026-12-23T18:10:00Z',
    modules: [{ id: 'ph-m1', title: 'Single Lecture' }],
    lectures: [
      {
        id: 'ph-l1',
        playlistId: 'pl-waves',
        moduleId: 'ph-m1',
        number: 1,
        title: 'Standing Waves & Harmonics Explained',
        durationSec: 2535,
        durationLabel: '42:15',
        watchedSec: 2535,
        completed: true,
        thumbnail: '/images/hero-desk.png',
        description: 'Superposition of traveling waves, boundary conditions, and resonance frequencies.',
      },
    ],
  },
];

export const INITIAL_NOTES: Note[] = [
  {
    id: 'note-1',
    subjectId: 'sub-ee',
    playlistId: 'pl-bee',
    lectureId: 'bee-l5',
    title: 'Phasors & Phase Difference',
    content:
      '• In a pure inductor, current lags voltage by 90° (ELI).\n• In a pure capacitor, current leads voltage by 90° (ICE).\n• Phasor addition uses rectangular form (R + jX) for series circuits, while multiplication/division is much cleaner in polar form (M∠θ).\n• Remember: RMS values are always used in phasor diagrams unless explicitly stated as peak.',
    timestamps: [730, 1485],
    updatedAt: '2026-12-27T09:12:00Z',
  },
  {
    id: 'note-2',
    subjectId: 'sub-ee',
    playlistId: 'pl-bee',
    lectureId: 'bee-l4',
    title: 'RMS vs Average Value',
    content:
      '• Form factor for a pure sine wave is 1.11 (Vrms / Vavg).\n• Peak factor (crest factor) is √2 ≈ 1.414.\n• Full-wave rectified average value is 2Vm / π.',
    timestamps: [1684],
    updatedAt: '2026-12-26T18:30:00Z',
  },
  {
    id: 'note-3',
    subjectId: 'sub-python',
    playlistId: 'pl-python',
    lectureId: 'py-l4',
    title: 'List Comprehensions Cheat Sheet',
    content:
      '• Syntax: [expr for item in iterable if condition]\n• Prefer readability over deeply nested comprehensions.\n• Use tuples when data should stay immutable (e.g., coordinates or fixed config).',
    timestamps: [615],
    updatedAt: '2026-12-26T15:10:00Z',
  },
  {
    id: 'note-4',
    subjectId: 'sub-math',
    playlistId: 'pl-linalg',
    lectureId: 'la-l3',
    title: 'Eigenvalue Intuition',
    content:
      '• An eigenvector x only gets scaled by λ when transformed by A: Ax = λx.\n• Find λ by solving det(A - λI) = 0.\n• Sum of eigenvalues equals the trace of A; product equals det(A).',
    timestamps: [410],
    updatedAt: '2026-12-25T14:55:00Z',
  },
];

export const INITIAL_TASKS: StudyTask[] = [
  {
    id: 'task-1',
    title: 'Finish Lecture 05: AC Circuits & Phasors',
    subjectId: 'sub-ee',
    playlistId: 'pl-bee',
    lectureId: 'bee-l5',
    date: '2026-12-27',
    durationMin: 24,
    reminder: true,
    completed: false,
  },
  {
    id: 'task-2',
    title: 'Review Python Dictionaries & Sets',
    subjectId: 'sub-python',
    playlistId: 'pl-python',
    lectureId: 'py-l5',
    date: '2026-12-27',
    durationMin: 35,
    completed: true,
  },
  {
    id: 'task-3',
    title: 'Linear Algebra: Eigenvalues',
    subjectId: 'sub-math',
    playlistId: 'pl-linalg',
    lectureId: 'la-l3',
    date: '2026-12-28',
    durationMin: 45,
    reminder: false,
    completed: false,
  },
  {
    id: 'task-4',
    title: 'RLC Series Circuit Practice',
    subjectId: 'sub-ee',
    playlistId: 'pl-bee',
    lectureId: 'bee-l6',
    date: '2026-12-29',
    durationMin: 50,
    completed: false,
  },
  {
    id: 'task-5',
    title: 'Loops & Pure Functions Notes',
    subjectId: 'sub-python',
    playlistId: 'pl-python',
    lectureId: 'py-l6',
    date: '2026-12-30',
    durationMin: 40,
    completed: false,
  },
];

export const WEEKLY_ACTIVITY: WeeklyActivityPoint[] = [
  { day: 'Mon', minutes: 35, lectures: 1 },
  { day: 'Tue', minutes: 55, lectures: 1 },
  { day: 'Wed', minutes: 40, lectures: 1 },
  { day: 'Thu', minutes: 85, lectures: 2 },
  { day: 'Fri', minutes: 50, lectures: 1 },
  { day: 'Sat', minutes: 42, lectures: 0 },
  { day: 'Sun', minutes: 13, lectures: 0 },
];

export const MONTHLY_ACTIVITY = [
  { label: 'Wk 1', hours: 4.5 },
  { label: 'Wk 2', hours: 6.2 },
  { label: 'Wk 3', hours: 5.1 },
  { label: 'Wk 4', hours: 7.4 },
];

export const INITIAL_MILESTONES: Milestone[] = [
  {
    id: 'ms-1',
    title: '30 Lectures Completed',
    achievedDate: 'Dec 25, 2026',
    tone: 'sage',
    icon: 'award',
  },
  {
    id: 'ms-2',
    title: 'First 10 Hours of Notes',
    achievedDate: 'Dec 18, 2026',
    tone: 'sky',
    icon: 'book',
  },
  {
    id: 'ms-3',
    title: '25 Calm Focus Sessions',
    achievedDate: 'Dec 10, 2026',
    tone: 'lavender',
    icon: 'clock',
  },
];

export const SAMPLE_QUIZZES: QuizQuestion[] = [
  {
    id: 'q-bee-1',
    lectureId: 'bee-l5',
    type: 'mcq',
    question: 'In a purely inductive AC circuit, how does the current relate to the applied voltage?',
    options: [
      'Current is in phase with voltage',
      'Current lags voltage by 90°',
      'Current leads voltage by 90°',
      'Current lags voltage by 45°',
    ],
    correctIndex: 1,
    explanation: 'Remember ELI: Voltage (E) leads current (I) by 90° in an inductor (L), meaning current lags voltage by 90°.',
  },
  {
    id: 'q-bee-2',
    lectureId: 'bee-l5',
    type: 'mcq',
    question: 'Which complex form is most convenient when adding two AC phasors together?',
    options: ['Polar form (M∠θ)', 'Rectangular form (R + jX)', 'Logarithmic form', 'Time-domain integral'],
    correctIndex: 1,
    explanation: 'In rectangular form you add real and imaginary components directly. Polar form is preferred for multiplication and division.',
  },
  {
    id: 'q-bee-3',
    lectureId: 'bee-l5',
    type: 'short',
    question: 'Briefly explain why RMS values are used in standard phasor diagrams instead of instantaneous peak values.',
    sampleAnswer:
      'RMS values directly correspond to the equivalent DC value that delivers the same average power to a resistive load, simplifying power calculations.',
    explanation: 'Using RMS magnitudes lets you compute real power directly as P = VI cos(φ) without extra √2 factors.',
  },
  {
    id: 'q-py-1',
    lectureId: 'py-l4',
    type: 'mcq',
    question: 'What is the main structural difference between a Python list and a tuple?',
    options: [
      'Lists are immutable; tuples are mutable',
      'Lists are mutable; tuples are immutable',
      'Tuples cannot store mixed data types',
      'Lists cannot be indexed',
    ],
    correctIndex: 1,
    explanation: 'Lists can be modified in place after creation, whereas tuples are fixed once created.',
  },
  {
    id: 'q-la-1',
    lectureId: 'la-l3',
    type: 'mcq',
    question: 'Which equation defines the eigenvalues λ of a square matrix A?',
    options: ['det(A + λI) = 0', 'det(A - λI) = 0', 'Aλ = 0', 'trace(A - λI) = 1'],
    correctIndex: 1,
    explanation: 'For a nonzero eigenvector x to satisfy (A - λI)x = 0, the matrix (A - λI) must be singular, so its determinant is zero.',
  },
];

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatRemaining(durationSec: number, watchedSec: number): string {
  const remMin = Math.max(1, Math.ceil((durationSec - watchedSec) / 60));
  return `${remMin} min left`;
}

export function extractYouTubeInfo(url: string): {
  valid: boolean;
  kind?: 'playlist' | 'video' | 'private' | 'unavailable';
  id?: string;
} {
  const trimmed = url.trim();
  if (!trimmed) return { valid: false };
  if (trimmed.toLowerCase().includes('private')) {
    return { valid: true, kind: 'private' };
  }
  if (trimmed.toLowerCase().includes('unavailable') || trimmed.toLowerCase().includes('deleted')) {
    return { valid: true, kind: 'unavailable' };
  }
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
      const listId = parsed.searchParams.get('list');
      const vId = parsed.searchParams.get('v') || (host === 'youtu.be' ? parsed.pathname.slice(1) : '');
      if (listId) return { valid: true, kind: 'playlist', id: listId };
      if (vId && vId.length >= 6) return { valid: true, kind: 'video', id: vId };
    }
  } catch {
    return { valid: false };
  }
  return { valid: false };
}

export function getToneClasses(tone: 'sage' | 'sky' | 'lavender' | 'peach') {
  switch (tone) {
    case 'sage':
      return {
        softBg: 'bg-pastel-sage-soft',
        solidBg: 'bg-pastel-sage',
        text: 'text-pastel-sage-ink',
        bar: 'bg-[#526F60] dark:bg-[#A8BBA2]',
        border: 'border-[#526F60]/25 dark:border-[#A8BBA2]/35',
      };
    case 'sky':
      return {
        softBg: 'bg-pastel-sky-soft',
        solidBg: 'bg-pastel-sky',
        text: 'text-pastel-sky-ink',
        bar: 'bg-[#496F96] dark:bg-[#9CBFD8]',
        border: 'border-[#496F96]/25 dark:border-[#9CBFD8]/35',
      };
    case 'lavender':
      return {
        softBg: 'bg-pastel-lavender-soft',
        solidBg: 'bg-pastel-lavender',
        text: 'text-pastel-lavender-ink',
        bar: 'bg-[#7A6AA8] dark:bg-[#C4B8E2]',
        border: 'border-[#7A6AA8]/25 dark:border-[#C4B8E2]/35',
      };
    case 'peach':
      return {
        softBg: 'bg-pastel-peach-soft',
        solidBg: 'bg-pastel-peach',
        text: 'text-pastel-peach-ink',
        bar: 'bg-[#C48E6A] dark:bg-[#D9B49C]',
        border: 'border-[#C48E6A]/25 dark:border-[#D9B49C]/35',
      };
  }
}
