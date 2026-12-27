import { jsPDF } from 'jspdf';
import { DocumentNote, DocumentSummary } from '../types/reader';

function sanitizeFilename(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9\-_ ]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 60) || 'mate-notes'
  );
}

function stripMarkdownForPlainText(md: string): string {
  return md
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`{1,3}([\s\S]*?)`{1,3}/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/^\s*-\s*\[x\]\s*/gim, '[Done] ')
    .replace(/^\s*-\s*\[\s\]\s*/gim, '[ ] ')
    .trim();
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportNotesAsTxt(notes: DocumentNote[], documentTitle: string, baseName?: string) {
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const header = `${documentTitle}\nExported from M.A.T.E. Reader on ${dateStr}\n${'='.repeat(54)}\n\n`;
  const body = notes
    .map((n) => {
      const ref = n.sourcePage ? `Source: Page ${n.sourcePage}\n` : '';
      const excerpt = n.sourceExcerpt ? `Excerpt: "${n.sourceExcerpt}"\n` : '';
      return `${n.title}\n${'-'.repeat(Math.min(48, n.title.length))}\n${ref}${excerpt}\n${stripMarkdownForPlainText(
        n.content
      )}\n`;
    })
    .join('\n\n');

  const blob = new Blob([header + body], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(baseName || documentTitle)}-notes.txt`);
}

export function exportNotesAsMarkdown(notes: DocumentNote[], documentTitle: string, baseName?: string) {
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const header = `# ${documentTitle} — Study Notes\n\n_Exported from M.A.T.E. Reader on ${dateStr}_\n\n---\n\n`;
  const body = notes
    .map((n) => {
      const ref = n.sourcePage ? `> **Source:** Page ${n.sourcePage}${n.sourceExcerpt ? ` — "${n.sourceExcerpt}"` : ''}\n\n` : '';
      return `## ${n.title}\n\n${ref}${n.content}\n`;
    })
    .join('\n---\n\n');

  const blob = new Blob([header + body], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(baseName || documentTitle)}-notes.md`);
}

export function exportNotesAsPdf(notes: DocumentNote[], documentTitle: string, baseName?: string) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 52;
  const maxW = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin - 24) {
      doc.addPage();
      y = margin;
    }
  };

  // Document Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(32, 37, 43);
  const docTitleLines = doc.splitTextToSize(documentTitle, maxW);
  doc.text(docTitleLines, margin, y);
  y += docTitleLines.length * 22 + 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(102, 112, 133);
  doc.text(
    `M.A.T.E. Reader Study Notes  ·  Exported ${new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })}`,
    margin,
    y
  );
  y += 14;

  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  for (const note of notes) {
    ensureSpace(64);

    // Note title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(32, 37, 43);
    const titleLines = doc.splitTextToSize(note.title || 'Untitled Note', maxW);
    doc.text(titleLines, margin, y);
    y += titleLines.length * 16 + 4;

    // Source reference pill line
    if (note.sourcePage || note.sourceExcerpt) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(73, 111, 150);
      const refText = note.sourcePage
        ? `Source: Page ${note.sourcePage}${note.sourceExcerpt ? ` — "${note.sourceExcerpt.slice(0, 140)}"` : ''}`
        : `"${(note.sourceExcerpt ?? '').slice(0, 140)}"`;
      const refLines = doc.splitTextToSize(refText, maxW);
      doc.text(refLines, margin, y);
      y += refLines.length * 12 + 6;
    }

    // Body lines
    const rawLines = stripMarkdownForPlainText(note.content).split('\n');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(32, 37, 43);

    for (const rawLine of rawLines) {
      if (!rawLine.trim()) {
        y += 8;
        ensureSpace(14);
        continue;
      }
      const wrapped = doc.splitTextToSize(rawLine, maxW);
      for (const wl of wrapped) {
        ensureSpace(16);
        doc.text(wl, margin, y);
        y += 15;
      }
    }

    y += 14;
    ensureSpace(18);
    doc.setDrawColor(235, 237, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 20;
  }

  // Page numbers footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 128, 140);
    doc.text(`M.A.T.E. — Less noise. More knowledge.`, margin, pageHeight - 24);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 24, { align: 'right' });
  }

  doc.save(`${sanitizeFilename(baseName || documentTitle)}-notes.pdf`);
}

export function exportSummaryAsTxt(summary: DocumentSummary, documentTitle: string) {
  const txt = `${documentTitle} — ${summary.style.toUpperCase()} SUMMARY (${summary.scopeLabel})\n${'='.repeat(
    54
  )}\n\n${stripMarkdownForPlainText(summary.content)}\n\nSource pages: ${
    summary.sourcePages.join(', ') || 'N/A'
  }\n`;
  triggerDownload(
    new Blob([txt], { type: 'text/plain;charset=utf-8' }),
    `${sanitizeFilename(documentTitle)}-summary.txt`
  );
}

export function exportSummaryAsPdf(summary: DocumentSummary, documentTitle: string) {
  const fakeNote: DocumentNote = {
    id: summary.id,
    documentId: summary.documentId,
    title: `${summary.style.toUpperCase()} Summary (${summary.scopeLabel})`,
    content: summary.content,
    category: 'ai',
    pinned: false,
    sourcePage: summary.sourcePages[0],
    createdAt: summary.createdAt,
    updatedAt: summary.createdAt,
  };
  exportNotesAsPdf([fakeNote], documentTitle, `${documentTitle}-summary`);
}
