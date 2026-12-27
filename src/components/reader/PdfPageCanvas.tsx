import React, { useEffect, useRef, useState } from 'react';
import { pdfjsLib } from '../../services/pdfProcessor';
import { DocumentAnnotation, DrawingAnnotation, ReaderTool } from '../../types/reader';

interface PdfPageCanvasProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  rotation: number;
  tool: ReaderTool;
  showAnnotations: boolean;
  annotations: DocumentAnnotation[];
  onAddDrawing: (page: number, points: { x: number; y: number }[]) => void;
  onEraseAnnotation: (id: string) => void;
  highlightColor?: string;
}

export const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  pdfDoc,
  pageNumber,
  scale,
  rotation,
  tool,
  showAnnotations,
  annotations,
  onAddDrawing,
  onEraseAnnotation,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(pageNumber <= 2);
  const [size, setSize] = useState({ width: 612 * scale, height: 792 * scale });
  const [activeStroke, setActiveStroke] = useState<{ x: number; y: number }[] | null>(null);

  // Lazy load pages when approaching viewport
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || visible) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '600px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible]);

  // Render PDF page canvas + text layer
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const viewport = page.getViewport({ scale, rotation });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.round(viewport.width * dpr);
        canvas.height = Math.round(viewport.height * dpr);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        setSize({ width: viewport.width, height: viewport.height });

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({ canvas, canvasContext: ctx, viewport });
        await renderTask.promise;

        // Render selectable text spans aligned with the page
        const textContainer = textLayerRef.current;
        if (!textContainer || cancelled) return;
        textContainer.innerHTML = '';
        textContainer.style.width = `${viewport.width}px`;
        textContainer.style.height = `${viewport.height}px`;

        const textContent = await page.getTextContent();
        if (cancelled) return;

        for (const item of textContent.items) {
          if (!('str' in item) || !item.str) continue;
          const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
          const fontHeight = Math.hypot(tx[2], tx[3]);
          const span = document.createElement('span');
          span.textContent = item.str;
          span.style.position = 'absolute';
          span.style.left = `${tx[4]}px`;
          span.style.top = `${tx[5] - fontHeight}px`;
          span.style.fontSize = `${fontHeight}px`;
          span.style.fontFamily = 'sans-serif';
          span.style.color = 'transparent';
          span.style.whiteSpace = 'pre';
          span.style.transformOrigin = '0% 0%';
          span.style.lineHeight = '1';
          if (item.width && item.width > 0) {
            span.style.width = `${item.width * scale}px`;
          }
          textContainer.appendChild(span);
        }
      } catch {
        // ignore cancelled render tasks
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber, scale, rotation, visible]);

  const toNormalized = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const pageAnns = annotations.filter((a) => a.page === pageNumber);

  const polylinePoints = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x * 100},${p.y * 100}`).join(' ');

  return (
    <div
      ref={wrapperRef}
      data-page-number={pageNumber}
      style={{ width: size.width, height: size.height }}
      className="relative mx-auto bg-white shadow-popover rounded-[4px] overflow-hidden select-text"
    >
      <canvas ref={canvasRef} className="block" />

      {/* Selectable PDF text overlay */}
      <div
        ref={textLayerRef}
        className={`absolute inset-0 overflow-hidden selection:bg-[#EBCB7A]/50 ${
          tool === 'draw' || tool === 'eraser' ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      />

      {/* Document-relative SVG Annotation Layer */}
      {showAnnotations && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          onPointerDown={(e) => {
            if (tool !== 'draw') return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setActiveStroke([toNormalized(e)]);
          }}
          onPointerMove={(e) => {
            if (tool !== 'draw' || !activeStroke) return;
            setActiveStroke((prev) => (prev ? [...prev, toNormalized(e)] : null));
          }}
          onPointerUp={() => {
            if (tool === 'draw' && activeStroke && activeStroke.length > 1) {
              onAddDrawing(pageNumber, activeStroke);
            }
            setActiveStroke(null);
          }}
          className={`absolute inset-0 w-full h-full ${
            tool === 'draw'
              ? 'cursor-crosshair pointer-events-auto'
              : tool === 'eraser'
                ? 'cursor-pointer pointer-events-auto'
                : 'pointer-events-none'
          }`}
        >
          {pageAnns.map((ann) => {
            if (ann.kind === 'highlight' && ann.rects) {
              return ann.rects.map((r, i) => (
                <rect
                  key={`${ann.id}-${i}`}
                  x={r.x * 100}
                  y={r.y * 100}
                  width={r.w * 100}
                  height={r.h * 100}
                  fill={ann.color}
                  fillOpacity={0.35}
                  className={tool === 'eraser' ? 'pointer-events-auto cursor-pointer' : ''}
                  onClick={() => tool === 'eraser' && onEraseAnnotation(ann.id)}
                />
              ));
            }
            if (ann.kind === 'draw') {
              const d = ann as DrawingAnnotation;
              return (
                <polyline
                  key={d.id}
                  points={polylinePoints(d.points)}
                  fill="none"
                  stroke={d.color}
                  strokeWidth={0.45 * d.strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={tool === 'eraser' ? 'pointer-events-auto cursor-pointer' : ''}
                  onClick={() => tool === 'eraser' && onEraseAnnotation(d.id)}
                />
              );
            }
            return null;
          })}

          {activeStroke && (
            <polyline
              points={polylinePoints(activeStroke)}
              fill="none"
              stroke="#496F96"
              strokeWidth={0.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      )}
    </div>
  );
};

interface PdfThumbnailProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  active: boolean;
  onClick: () => void;
}

export const PdfThumbnail: React.FC<PdfThumbnailProps> = ({
  pdfDoc,
  pageNumber,
  active,
  onClick,
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(pageNumber <= 6);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const base = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: 140 / base.width });
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNumber, visible]);

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className={`w-full flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-colors ${
        active
          ? 'border-secondary bg-pastel-sky-soft/60'
          : 'border-transparent hover:bg-surface-secondary'
      }`}
    >
      <div className="w-[120px] min-h-[150px] bg-white rounded border border-border overflow-hidden shadow-subtle flex items-center justify-center">
        <canvas ref={canvasRef} className="w-full h-auto block" />
      </div>
      <span className={`text-[11px] font-mono tabular-nums ${active ? 'font-semibold text-pastel-sky-ink' : 'text-ink-muted'}`}>
        {pageNumber}
      </span>
    </button>
  );
};
