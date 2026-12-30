import React, { useEffect, useState } from 'react';
import { CheckCircle2, CloudUpload, Loader2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

interface LocalSnapshot {
  playlistsCount: number;
  notesCount: number;
  tasksCount: number;
  docsCount: number;
  rawApp: Record<string, unknown> | null;
  rawReader: Record<string, unknown> | null;
}

const SEEDED_PLAYLIST_IDS = new Set(['pl-bee', 'pl-python', 'pl-linalg', 'pl-waves']);
const SEEDED_NOTE_IDS = new Set(['note-1', 'note-2', 'note-3', 'note-4']);
const SEEDED_TASK_IDS = new Set(['task-1', 'task-2', 'task-3', 'task-4', 'task-5']);

/**
 * Optional, safe migration prompt for returning MVP users who have genuine
 * user-created data in localStorage. Never migrates seeded demo content or
 * deletes local data without explicit approval.
 */
export const MigrationPromptModal: React.FC = () => {
  const { user, configured } = useAuth();
  const [snapshot, setSnapshot] = useState<LocalSnapshot | null>(null);
  const [migrating, setMigrating] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured || !user) return;
    if (localStorage.getItem(`mate_migrated_${user.id}`) === '1') return;

    try {
      const rawApp = JSON.parse(localStorage.getItem('mate_app_state_v1') || 'null');
      const rawReader = JSON.parse(localStorage.getItem('mate_reader_state_v1') || 'null');

      const customPlaylists = (rawApp?.playlists ?? []).filter(
        (p: { id: string }) => !SEEDED_PLAYLIST_IDS.has(p.id)
      );
      const customNotes = (rawApp?.notes ?? []).filter(
        (n: { id: string }) => !SEEDED_NOTE_IDS.has(n.id)
      );
      const customTasks = (rawApp?.tasks ?? []).filter(
        (t: { id: string }) => !SEEDED_TASK_IDS.has(t.id)
      );
      const customDocs = rawReader?.documents ?? [];

      const total =
        customPlaylists.length + customNotes.length + customTasks.length + customDocs.length;
      if (total > 0) {
        setSnapshot({
          playlistsCount: customPlaylists.length,
          notesCount: customNotes.length,
          tasksCount: customTasks.length,
          docsCount: customDocs.length,
          rawApp,
          rawReader,
        });
      }
    } catch {
      // ignore malformed local storage
    }
  }, [configured, user]);

  if (!snapshot || !user) return null;

  const dismiss = () => {
    localStorage.setItem(`mate_migrated_${user.id}`, '1');
    setSnapshot(null);
  };

  const handleImport = async () => {
    if (!supabase) return;
    setMigrating(true);
    setError(null);
    try {
      const customPlaylists = ((snapshot.rawApp?.playlists as Array<Record<string, unknown>>) ?? []).filter(
        (p) => !SEEDED_PLAYLIST_IDS.has(String(p.id))
      );
      for (const p of customPlaylists) {
        await supabase.from('playlists').upsert(
          {
            user_id: user.id,
            source: 'manual',
            kind: p.type === 'video' ? 'video' : 'playlist',
            youtube_playlist_id: (p.youtubePlaylistId as string) ?? null,
            title: String(p.title ?? 'Imported Playlist'),
            channel_name: String(p.channelName ?? ''),
            description: String(p.description ?? ''),
            thumbnail_url: (p.thumbnail as string) ?? null,
          },
          { onConflict: 'user_id,youtube_playlist_id' }
        );
      }

      const customNotes = ((snapshot.rawApp?.notes as Array<Record<string, unknown>>) ?? []).filter(
        (n) => !SEEDED_NOTE_IDS.has(String(n.id))
      );
      for (const n of customNotes) {
        await supabase.from('notes').insert({
          user_id: user.id,
          title: String(n.title ?? 'Migrated Note'),
          content: String(n.content ?? ''),
          category: 'general',
        });
      }

      const customTasks = ((snapshot.rawApp?.tasks as Array<Record<string, unknown>>) ?? []).filter(
        (t) => !SEEDED_TASK_IDS.has(String(t.id))
      );
      for (const t of customTasks) {
        await supabase.from('tasks').insert({
          user_id: user.id,
          title: String(t.title ?? 'Migrated Task'),
          due_date: String(t.date ?? new Date().toISOString().slice(0, 10)),
          duration_minutes: Number(t.durationMin ?? 25),
          completed: Boolean(t.completed),
        });
      }

      localStorage.setItem(`mate_migrated_${user.id}`, '1');
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Migration failed. Your local data was kept intact.');
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/30 dark:bg-black/55">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-popover space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-pastel-sky-soft text-pastel-sky-ink inline-flex items-center justify-center">
              <CloudUpload className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display font-semibold text-base text-ink">
                Import your existing study data?
              </h2>
              <p className="text-xs text-ink-muted">Found local items created in this browser.</p>
            </div>
          </div>
          <button type="button" onClick={dismiss} className="text-ink-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="rounded-card border border-border bg-canvas p-3.5 text-xs text-ink space-y-1">
          <li>{snapshot.playlistsCount} custom playlist(s)</li>
          <li>{snapshot.notesCount} personal note(s)</li>
          <li>{snapshot.tasksCount} study task(s)</li>
          <li>{snapshot.docsCount} local document(s) (re-upload PDFs to sync to private cloud storage)</li>
        </ul>

        <p className="text-[11px] text-ink-muted">
          Seeded demo items are automatically excluded. Local browser data is kept until you choose to clear it.
        </p>

        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

        {done ? (
          <div className="space-y-3">
            <p className="text-xs text-pastel-sage-ink bg-pastel-sage-soft rounded-card p-3 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Import complete! Your items are now saved in your private cloud account.
            </p>
            <button
              type="button"
              onClick={() => setSnapshot(null)}
              className="w-full h-9 rounded-btn bg-primary text-primary-foreground text-xs font-medium"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={dismiss}
              className="h-9 px-4 rounded-btn border border-border text-xs font-medium text-ink-muted hover:text-ink"
            >
              Skip
            </button>
            <button
              type="button"
              disabled={migrating}
              onClick={handleImport}
              className="h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {migrating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Import into Account
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
