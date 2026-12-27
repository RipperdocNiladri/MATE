import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppShell } from '../components/AppShell';
import { formatTime, getToneClasses } from '../data/sampleData';

export const NotesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { subjects, playlists, notes, createNote, updateNote, deleteNote, showToast } = useApp();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string>(
    searchParams.get('note') ?? notes[0]?.id ?? ''
  );

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter(
      (n) =>
        (selectedSubjectId === 'all' || n.subjectId === selectedSubjectId) &&
        (!q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
    );
  }, [notes, selectedSubjectId, searchQuery]);

  const activeNote =
    filteredNotes.find((n) => n.id === selectedNoteId) ?? filteredNotes[0] ?? null;

  const linkedPlaylist = activeNote
    ? playlists.find((p) => p.id === activeNote.playlistId)
    : undefined;
  const linkedLecture = linkedPlaylist?.lectures.find((l) => l.id === activeNote?.lectureId);

  const handleCreate = () => {
    const targetSub = selectedSubjectId === 'all' ? subjects[0].id : selectedSubjectId;
    const targetPl = playlists.find((p) => p.subjectId === targetSub) ?? playlists[0];
    const targetLec = targetPl.lectures[0];
    const created = createNote({
      subjectId: targetSub,
      playlistId: targetPl.id,
      lectureId: targetLec.id,
      title: 'Untitled Study Note',
      content: '• ',
      timestamps: [],
    });
    setSelectedNoteId(created.id);
  };

  const handleExport = () => {
    if (!activeNote) return;
    const blob = new Blob([`# ${activeNote.title}\n\n${activeNote.content}`], {
      type: 'text/markdown',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNote.title.toLowerCase().replace(/\s+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported note as Markdown', 'success');
  };

  return (
    <AppShell hideSearch>
      <div className="h-[calc(100vh-4rem)] flex flex-col">
        {/* Compact Header */}
        <div className="px-4 md:px-6 py-4 border-b border-border flex items-center justify-between gap-3 bg-surface/60">
          <h1 className="font-display font-bold text-xl text-ink">Notes</h1>
          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Create note
          </button>
        </div>

        {/* 3-Pane Notebook */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0">
          {/* Left: Notebooks / Subjects */}
          <aside className="md:col-span-3 border-b md:border-b-0 md:border-r border-border bg-surface/40 p-3 md:p-4 overflow-y-auto">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted px-2 mb-2">
              Notebooks
            </p>
            <div className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible">
              <button
                type="button"
                onClick={() => setSelectedSubjectId('all')}
                className={`px-3 py-2 rounded-btn text-xs font-medium text-left flex items-center justify-between gap-2 shrink-0 transition-colors ${
                  selectedSubjectId === 'all'
                    ? 'bg-pastel-sage-soft text-pastel-sage-ink'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-secondary'
                }`}
              >
                <span>All Notes</span>
                <span className="font-mono tabular-nums text-[11px]">{notes.length}</span>
              </button>
              {subjects.map((sub) => {
                const count = notes.filter((n) => n.subjectId === sub.id).length;
                const tone = getToneClasses(sub.tone);
                const active = selectedSubjectId === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubjectId(sub.id)}
                    className={`px-3 py-2 rounded-btn text-xs font-medium text-left flex items-center justify-between gap-2 shrink-0 transition-colors ${
                      active
                        ? `${tone.softBg} ${tone.text}`
                        : 'text-ink-muted hover:text-ink hover:bg-surface-secondary'
                    }`}
                  >
                    <span className="truncate">{sub.name}</span>
                    <span className="font-mono tabular-nums text-[11px]">{count}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Middle: Notes List */}
          <section className="md:col-span-4 border-b md:border-b-0 md:border-r border-border bg-canvas p-3 md:p-4 flex flex-col gap-3 min-h-0 max-h-64 md:max-h-none overflow-y-auto">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes…"
                className="w-full h-9 pl-8 pr-3 rounded-btn border border-border bg-surface text-xs text-ink focus:border-primary focus:outline-none"
              />
            </div>

            {filteredNotes.length === 0 ? (
              <p className="text-xs text-ink-muted text-center py-6">No matching notes.</p>
            ) : (
              <div className="space-y-2">
                {filteredNotes.map((n) => {
                  const sub = subjects.find((s) => s.id === n.subjectId);
                  const tone = getToneClasses(sub?.tone ?? 'sage');
                  const isActive = activeNote?.id === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setSelectedNoteId(n.id)}
                      className={`w-full text-left p-3 rounded-card border transition-colors ${
                        isActive
                          ? 'bg-surface border-primary shadow-subtle'
                          : 'bg-surface/60 border-border hover:bg-surface'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${tone.softBg} ${tone.text}`}>
                          {sub?.shortName ?? 'Note'}
                        </span>
                        {n.timestamps[0] !== undefined && (
                          <span className="text-[11px] font-mono tabular-nums text-ink-muted">
                            {formatTime(n.timestamps[0])}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-ink truncate">{n.title}</p>
                      <p className="text-xs text-ink-muted line-clamp-1 mt-0.5">
                        {n.content.replace(/•\s*/g, '') || 'Empty note…'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right: Editor */}
          <section className="md:col-span-5 bg-surface p-4 md:p-6 flex flex-col gap-4 overflow-y-auto">
            {activeNote ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                  {linkedPlaylist && linkedLecture ? (
                    <Link
                      to={`/learn/${linkedPlaylist.id}/${linkedLecture.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:underline truncate max-w-[70%]"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      Lecture {String(linkedLecture.number).padStart(2, '0')}: {linkedLecture.title}
                    </Link>
                  ) : (
                    <span className="text-xs text-ink-muted">Personal note</span>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleExport}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-btn border border-border text-xs font-medium text-ink-muted hover:text-ink"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export
                    </button>
                    <button
                      type="button"
                      aria-label="Delete note"
                      onClick={() => deleteNote(activeNote.id)}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-btn border border-border text-ink-muted hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  value={activeNote.title}
                  onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                  aria-label="Note title"
                  className="font-display font-bold text-2xl text-ink bg-transparent focus:outline-none"
                />

                {activeNote.timestamps.length > 0 && linkedPlaylist && linkedLecture && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeNote.timestamps.map((ts) => (
                      <Link
                        key={ts}
                        to={`/learn/${linkedPlaylist.id}/${linkedLecture.id}?t=${ts}`}
                        className="px-2.5 py-0.5 rounded-md bg-pastel-sky-soft text-pastel-sky-ink font-mono text-xs font-medium hover:opacity-85"
                      >
                        {formatTime(ts)}
                      </Link>
                    ))}
                  </div>
                )}

                <textarea
                  value={activeNote.content}
                  onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                  placeholder="Start writing your thoughts…"
                  className="flex-1 min-h-[260px] w-full bg-canvas rounded-card border border-border p-4 text-sm text-ink leading-relaxed focus:border-primary focus:outline-none resize-none"
                />
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3">
                <p className="text-sm text-ink-muted">Select a note or create a new one.</p>
                <button
                  type="button"
                  onClick={handleCreate}
                  className="h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium"
                >
                  Create note
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
};
