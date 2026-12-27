import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, BookOpen, CheckCircle2, FileText, Loader2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useReader } from '../context/ReaderContext';
import { StudyDocument } from '../types/reader';
import { formatFileSize } from '../services/pdfProcessor';

interface DocumentDropzoneProps {
  compact?: boolean;
  onUploaded?: (docs: StudyDocument[]) => void;
}

export const DocumentDropzone: React.FC<DocumentDropzoneProps> = ({
  compact = false,
  onUploaded,
}) => {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const { subjects, showToast } = useApp();
  const { uploadFiles } = useReader();

  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? 'sub-python');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ name: string; pct: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [recentDocs, setRecentDocs] = useState<StudyDocument[]>([]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setErrors([]);
    setUploading(true);
    setProgress({ name: files[0].name, pct: 5 });

    const { uploaded, errors: errs } = await uploadFiles(files, subjectId, (name, pct) => {
      setProgress({ name, pct });
    });

    setUploading(false);
    setProgress(null);
    setErrors(errs);
    if (uploaded.length > 0) {
      setRecentDocs(uploaded);
      showToast(
        uploaded.length === 1
          ? `Uploaded "${uploaded[0].title}"`
          : `Uploaded ${uploaded.length} documents`,
        'success'
      );
      onUploaded?.(uploaded);
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-card border-2 border-dashed transition-colors ${
          compact ? 'p-5' : 'p-6 sm:p-7'
        } text-center ${
          dragging
            ? 'border-secondary bg-pastel-sky-soft/50'
            : 'border-border bg-surface-warm/60 hover:border-primary/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.txt,application/pdf,text/plain"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <span className="h-11 w-11 mx-auto rounded-2xl bg-pastel-sky-soft text-pastel-sky-ink inline-flex items-center justify-center mb-3">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Upload className="h-5 w-5" strokeWidth={1.85} />
          )}
        </span>

        <h3 className="font-display font-semibold text-base text-ink">
          Bring your study materials into M.A.T.E.
        </h3>
        <p className="text-xs text-ink-muted mt-1">
          Drag and drop files here · Supported formats: <strong>PDF</strong> and <strong>TXT</strong> (up to 50 MB)
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4">
          <select
            aria-label="Subject for uploaded documents"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="h-9 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover transition-colors disabled:opacity-60"
          >
            <FileText className="h-3.5 w-3.5" />
            Browse Files
          </button>
        </div>

        {uploading && progress && (
          <div className="mt-4 max-w-xs mx-auto space-y-1.5 text-left">
            <div className="flex items-center justify-between text-[11px] text-ink-muted">
              <span className="truncate max-w-[75%]">{progress.name}</span>
              <span className="font-mono tabular-nums">{progress.pct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-surface-secondary overflow-hidden">
              <div
                className="h-full rounded-full bg-secondary transition-all duration-150"
                style={{ width: `${progress.pct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {errors.length > 0 && (
        <div className="rounded-card border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300 space-y-1">
          {errors.map((err, idx) => (
            <p key={idx} className="flex items-start gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{err}</span>
            </p>
          ))}
        </div>
      )}

      {recentDocs.length > 0 && (
        <div className="rounded-card border border-pastel-sage/50 bg-pastel-sage-soft/50 p-3.5 space-y-2">
          <p className="text-xs font-medium text-pastel-sage-ink flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Ready to read inside M.A.T.E. Reader
          </p>
          <div className="space-y-1.5">
            {recentDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-surface border border-border px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink truncate">{doc.title}</p>
                  <p className="text-[11px] text-ink-muted">
                    {doc.kind.toUpperCase()} · {doc.pageCount} page{doc.pageCount === 1 ? '' : 's'} · {formatFileSize(doc.fileSize)}
                    {doc.isScannedLikely && ' · Low text (likely scanned)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/reader/${doc.id}`)}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-btn bg-secondary text-secondary-foreground text-xs font-medium hover:bg-secondary-hover shrink-0"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Open Reader
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
