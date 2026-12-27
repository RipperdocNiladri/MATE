import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Download,
  FileText,
  Grid2X2,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useReader } from '../context/ReaderContext';
import { AppShell } from '../components/AppShell';
import { DocumentDropzone } from '../components/DocumentDropzone';
import { downloadDocumentBlob } from '../services/documentDb';
import { formatFileSize } from '../services/pdfProcessor';
import { getToneClasses } from '../data/sampleData';

type DocTab = 'all' | 'recent' | 'favourites' | 'completed';

function formatRelativeTime(iso: string): string {
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

function formatStudySeconds(sec: number): string {
  if (sec < 60) return `${Math.max(0, sec)}s`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export const DocumentsPage: React.FC = () => {
  const { subjects, showToast } = useApp();
  const {
    documents,
    updateDocument,
    deleteDocument,
    toggleFavourite,
  } = useReader();

  const [tab, setTab] = useState<DocTab>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'lastOpened' | 'uploaded' | 'name'>('lastOpened');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showUpload, setShowUpload] = useState(documents.length === 0);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingDocId, setRenamingDocId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const continueDoc = useMemo(
    () =>
      [...documents]
        .filter((d) => !d.completed)
        .sort((a, b) => new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime())[0],
    [documents]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = [...documents];
    if (subjectFilter !== 'all') list = list.filter((d) => d.subjectId === subjectFilter);
    if (tab === 'favourites') list = list.filter((d) => d.favourite);
    if (tab === 'completed') list = list.filter((d) => d.completed);
    if (q) {
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.fileName.toLowerCase().includes(q) ||
          (d.txtPreview ?? '').toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      if (sortBy === 'uploaded') return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
      return new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime();
    });
    if (tab === 'recent') return list.slice(0, 6);
    return list;
  }, [documents, subjectFilter, tab, searchQuery, sortBy]);

  const handleDownload = async (id: string, fileName: string) => {
    const ok = await downloadDocumentBlob(id, fileName);
    if (ok) showToast('Download started', 'success');
    else showToast('Stored file not found in browser storage', 'error');
  };

  const commitRename = (id: string) => {
    const clean = renameValue.trim();
    if (clean) {
      updateDocument(id, { title: clean });
      showToast('Document renamed', 'info');
    }
    setRenamingDocId(null);
  };

  return (
    <AppShell hideSearch>
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-[26px] md:text-[28px] text-ink">Documents</h1>
            <p className="text-sm text-ink-muted mt-0.5">
              Upload, organize, and study your PDF and TXT materials privately inside M.A.T.E. Reader.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowUpload(!showUpload)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover transition-colors self-start sm:self-auto"
          >
            {showUpload ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showUpload ? 'Hide Upload' : 'Upload Document'}
          </button>
        </div>

        {/* Upload Dropzone */}
        {showUpload && (
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <DocumentDropzone />
          </section>
        )}

        {/* Continue Reading Highlight */}
        {continueDoc && (
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="w-full sm:w-28 h-28 rounded-xl border border-border bg-pastel-sky-soft/50 overflow-hidden shrink-0 flex items-center justify-center">
              {continueDoc.thumbnailDataUrl ? (
                <img
                  src={continueDoc.thumbnailDataUrl}
                  alt={continueDoc.title}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <FileText className="h-8 w-8 text-pastel-sky-ink" />
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-2.5 w-full">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pastel-sky-soft text-pastel-sky-ink text-[11px] font-medium">
                <BookOpen className="h-3 w-3" />
                Continue Reading
              </span>
              <h2 className="font-display font-semibold text-lg text-ink truncate">{continueDoc.title}</h2>
              <div className="flex items-center gap-3">
                <div className="flex-1 max-w-xs h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                  <div
                    className="h-full rounded-full bg-secondary"
                    style={{ width: `${Math.max(3, continueDoc.readingProgress)}%` }}
                  />
                </div>
                <span className="text-xs font-mono tabular-nums text-ink-muted">
                  p.{continueDoc.currentPage}/{continueDoc.pageCount} · {continueDoc.readingProgress}%
                </span>
              </div>
            </div>
            <Link
              to={`/reader/${continueDoc.id}`}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-btn bg-secondary text-secondary-foreground text-xs font-medium hover:bg-secondary-hover shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Resume Reading
            </Link>
          </section>
        )}

        {/* Filters & View Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${documents.length})`],
                ['recent', 'Recently Opened'],
                ['favourites', 'Favourites'],
                ['completed', 'Completed'],
              ] as [DocTab, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  tab === k
                    ? 'bg-pastel-sage-soft text-pastel-sage-ink'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-secondary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents…"
                className="h-9 pl-8 pr-3 w-44 rounded-btn border border-border bg-surface text-xs text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by subject folder"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="h-9 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink"
            >
              <option value="all">All Subject Folders</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort documents"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'lastOpened' | 'uploaded' | 'name')}
              className="h-9 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink"
            >
              <option value="lastOpened">Last opened</option>
              <option value="uploaded">Upload date</option>
              <option value="name">Name A–Z</option>
            </select>

            <div className="inline-flex rounded-btn border border-border bg-surface p-0.5">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={`h-8 w-8 inline-flex items-center justify-center rounded-[7px] ${
                  viewMode === 'grid' ? 'bg-surface-secondary text-ink' : 'text-ink-muted'
                }`}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode('list')}
                className={`h-8 w-8 inline-flex items-center justify-center rounded-[7px] ${
                  viewMode === 'list' ? 'bg-surface-secondary text-ink' : 'text-ink-muted'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Document Grid / List */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center space-y-3">
            <img
              src="/images/hero-desk.png"
              alt="Empty documents illustration"
              className="w-28 h-20 mx-auto rounded-xl object-cover border border-border"
            />
            <h2 className="font-display font-semibold text-base text-ink">
              {documents.length === 0 ? 'No documents uploaded yet' : 'No matching documents'}
            </h2>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              {documents.length === 0
                ? 'Upload a PDF or TXT study guide above to read, highlight, take notes, and study inside M.A.T.E.'
                : 'Try adjusting your search or subject filter.'}
            </p>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                : 'space-y-3'
            }
          >
            {filtered.map((doc) => {
              const sub = subjects.find((s) => s.id === doc.subjectId);
              const tone = getToneClasses(sub?.tone ?? 'sky');
              return (
                <article
                  key={doc.id}
                  className={`rounded-2xl border border-border bg-surface shadow-subtle overflow-hidden relative flex ${
                    viewMode === 'grid' ? 'flex-col' : 'flex-col sm:flex-row sm:items-center'
                  }`}
                >
                  <Link
                    to={`/reader/${doc.id}`}
                    className={`block bg-surface-secondary border-border/70 overflow-hidden shrink-0 ${
                      viewMode === 'grid'
                        ? 'h-44 w-full border-b'
                        : 'h-32 sm:h-24 sm:w-32 border-b sm:border-b-0 sm:border-r'
                    }`}
                  >
                    {doc.thumbnailDataUrl ? (
                      <img
                        src={doc.thumbnailDataUrl}
                        alt={doc.title}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full p-3 text-[10px] leading-relaxed text-ink-muted font-mono overflow-hidden bg-surface-warm">
                        {doc.txtPreview || 'Plain text document'}
                      </div>
                    )}
                  </Link>

                  <div className="p-4 flex-1 min-w-0 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium truncate ${tone.softBg} ${tone.text}`}>
                          {sub?.shortName ?? 'General'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-surface-secondary text-[10px] font-mono uppercase text-ink-muted">
                          {doc.kind}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label={doc.favourite ? 'Remove from favourites' : 'Add to favourites'}
                        onClick={() => toggleFavourite(doc.id)}
                        className={`p-1 rounded hover:bg-surface-secondary ${
                          doc.favourite ? 'text-amber-500' : 'text-ink-muted'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${doc.favourite ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {renamingDocId === doc.id ? (
                      <input
                        autoFocus
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => commitRename(doc.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(doc.id);
                          if (e.key === 'Escape') setRenamingDocId(null);
                        }}
                        className="h-8 px-2 rounded border border-primary bg-canvas text-sm font-semibold text-ink focus:outline-none"
                      />
                    ) : (
                      <Link
                        to={`/reader/${doc.id}`}
                        className="font-display font-semibold text-sm text-ink hover:text-primary line-clamp-1"
                      >
                        {doc.title}
                      </Link>
                    )}

                    <p className="text-[11px] text-ink-muted">
                      {doc.pageCount} page{doc.pageCount === 1 ? '' : 's'} · {formatFileSize(doc.fileSize)} ·{' '}
                      {formatRelativeTime(doc.lastOpenedAt)}
                      {doc.totalStudySeconds > 0 && ` · ${formatStudySeconds(doc.totalStudySeconds)} studied`}
                    </p>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${doc.readingProgress}%` }} />
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-ink-muted">
                        {doc.readingProgress}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1 mt-auto">
                      <Link
                        to={`/reader/${doc.id}`}
                        className="flex-1 h-8 rounded-btn bg-primary text-primary-foreground text-xs font-medium inline-flex items-center justify-center hover:bg-primary-hover transition-colors"
                      >
                        {doc.completed ? 'Review' : 'Open Reader'}
                      </Link>
                      <div className="relative">
                        <button
                          type="button"
                          aria-label="Document actions"
                          onClick={() => setMenuOpenId(menuOpenId === doc.id ? null : doc.id)}
                          className="h-8 w-8 rounded-btn border border-border bg-surface text-ink-muted hover:text-ink inline-flex items-center justify-center"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {menuOpenId === doc.id && (
                          <div className="absolute right-0 bottom-10 w-44 rounded-card border border-border bg-surface shadow-popover p-1.5 z-30 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setRenameValue(doc.title);
                                setRenamingDocId(doc.id);
                                setMenuOpenId(null);
                              }}
                              className="w-full text-left px-2 py-1.5 rounded hover:bg-surface-secondary flex items-center gap-2 text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleDownload(doc.id, doc.fileName);
                                setMenuOpenId(null);
                              }}
                              className="w-full text-left px-2 py-1.5 rounded hover:bg-surface-secondary flex items-center gap-2 text-ink"
                            >
                              <Download className="h-3.5 w-3.5" /> Download
                            </button>
                            <div className="border-t border-border my-1" />
                            <p className="px-2 py-0.5 text-[10px] text-ink-muted">Move to folder</p>
                            {subjects.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => {
                                  updateDocument(doc.id, { subjectId: s.id });
                                  setMenuOpenId(null);
                                  showToast(`Moved to ${s.name}`, 'info');
                                }}
                                className="w-full text-left px-2 py-1 rounded hover:bg-surface-secondary text-ink truncate"
                              >
                                {s.name}
                              </button>
                            ))}
                            <div className="border-t border-border my-1" />
                            <button
                              type="button"
                              onClick={() => {
                                deleteDocument(doc.id);
                                setMenuOpenId(null);
                                showToast('Document deleted', 'info');
                              }}
                              className="w-full text-left px-2 py-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center gap-2"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};
