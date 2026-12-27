import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { DocumentOutlineItem, DocumentKind } from '../types/reader';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export { pdfjsLib };

export const MAX_UPLOAD_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB limit
export const TXT_CHARS_PER_PAGE = 2600;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateStudyFile(file: File): { ok: true; kind: DocumentKind } | { ok: false; error: string } {
  const lower = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
  const isTxt = file.type === 'text/plain' || lower.endsWith('.txt');

  if (!isPdf && !isTxt) {
    return {
      ok: false,
      error: `"${file.name}" is not supported. Please upload PDF (.pdf) or Plain Text (.txt) files.`,
    };
  }
  if (file.size === 0) {
    return { ok: false, error: `"${file.name}" appears to be empty.` };
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return {
      ok: false,
      error: `"${file.name}" exceeds the ${formatFileSize(MAX_UPLOAD_SIZE_BYTES)} size limit.`,
    };
  }
  return { ok: true, kind: isPdf ? 'pdf' : 'txt' };
}

export function splitTextIntoPages(fullText: string, charsPerPage = TXT_CHARS_PER_PAGE): string[] {
  const normalized = fullText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [''];

  const paragraphs = normalized.split(/\n{2,}/);
  const pages: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if (!current) {
      current = para;
    } else if (current.length + para.length + 2 <= charsPerPage) {
      current += `\n\n${para}`;
    } else {
      pages.push(current);
      current = para;
    }
  }
  if (current) pages.push(current);
  return pages.length > 0 ? pages : [normalized];
}

export function extractTxtOutline(pages: string[]): DocumentOutlineItem[] {
  const outline: DocumentOutlineItem[] = [];
  pages.forEach((pageText, idx) => {
    const lines = pageText.split('\n');
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.length > 90) continue;
      const isMarkdownHeading = /^#{1,3}\s+\S/.test(line);
      const isChapterHeading = /^(chapter|section|unit|module|lecture)\s+[\divx]+/i.test(line);
      const isNumberedHeading = /^\d+(\.\d+)?\s+[A-Z][A-Za-z0-9\s\-:,()]{2,60}$/.test(line);
      if (isMarkdownHeading || isChapterHeading || isNumberedHeading) {
        outline.push({
          title: line.replace(/^#{1,3}\s+/, ''),
          page: idx + 1,
        });
      }
    }
  });
  return outline.slice(0, 80);
}

export async function processUploadedDocument(
  file: File,
  kind: DocumentKind,
  onProgress?: (pct: number) => void
): Promise<{
  buffer: ArrayBuffer;
  pageCount: number;
  pages: string[];
  thumbnailDataUrl?: string;
  txtPreview?: string;
  isScannedLikely: boolean;
}> {
  onProgress?.(10);
  const buffer = await file.arrayBuffer();
  onProgress?.(25);

  if (kind === 'txt') {
    const decoder = new TextDecoder('utf-8');
    const text = decoder.decode(buffer);
    const pages = splitTextIntoPages(text);
    onProgress?.(90);
    return {
      buffer,
      pageCount: pages.length,
      pages,
      txtPreview: text.replace(/\r\n/g, '\n').trim().slice(0, 260),
      isScannedLikely: false,
    };
  }

  // PDF processing with Mozilla PDF.js
  const copyForPdf = buffer.slice(0);
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(copyForPdf) });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;

  // Render first-page thumbnail
  let thumbnailDataUrl: string | undefined;
  try {
    const firstPage = await pdf.getPage(1);
    const baseVp = firstPage.getViewport({ scale: 1 });
    const targetWidth = 320;
    const scale = targetWidth / baseVp.width;
    const vp = firstPage.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await firstPage.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
      thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.72);
    }
  } catch {
    thumbnailDataUrl = undefined;
  }
  onProgress?.(45);

  // Extract text per page (cap extraction loop smoothly for huge PDFs)
  const pages: string[] = [];
  let totalChars = 0;
  for (let i = 1; i <= pageCount; i++) {
    try {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      const str = tc.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      pages.push(str);
      totalChars += str.length;
    } catch {
      pages.push('');
    }
    if (i % 3 === 0 || i === pageCount) {
      onProgress?.(45 + Math.round((i / pageCount) * 50));
    }
  }

  const avgCharsPerPage = pageCount > 0 ? totalChars / pageCount : 0;
  const isScannedLikely = avgCharsPerPage < 25;

  await loadingTask.destroy();
  onProgress?.(100);

  return {
    buffer,
    pageCount,
    pages,
    thumbnailDataUrl,
    isScannedLikely,
  };
}

export async function extractPdfOutline(
  pdfDoc: pdfjsLib.PDFDocumentProxy
): Promise<DocumentOutlineItem[]> {
  try {
    const rawOutline = await pdfDoc.getOutline();
    if (!rawOutline || rawOutline.length === 0) return [];

    const mapNodes = async (
      nodes: Awaited<ReturnType<pdfjsLib.PDFDocumentProxy['getOutline']>>
    ): Promise<DocumentOutlineItem[]> => {
      if (!nodes) return [];
      const result: DocumentOutlineItem[] = [];
      for (const node of nodes) {
        let page = 1;
        try {
          if (typeof node.dest === 'string') {
            const dest = await pdfDoc.getDestination(node.dest);
            if (dest && dest[0]) {
              const idx = await pdfDoc.getPageIndex(dest[0]);
              page = idx + 1;
            }
          } else if (Array.isArray(node.dest) && node.dest[0]) {
            const idx = await pdfDoc.getPageIndex(node.dest[0]);
            page = idx + 1;
          }
        } catch {
          page = 1;
        }
        const children = node.items && node.items.length > 0 ? await mapNodes(node.items) : undefined;
        result.push({ title: node.title || 'Untitled section', page, items: children });
      }
      return result;
    };

    return mapNodes(rawOutline);
  } catch {
    return [];
  }
}
