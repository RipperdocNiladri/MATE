import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathTextProps {
  text: string;
  onPageClick?: (page: number) => void;
  className?: string;
}

function renderLatex(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr, { displayMode, throwOnError: false });
  } catch {
    return expr;
  }
}

/**
 * Lightweight, safe renderer for Markdown-style notes/summaries with KaTeX math
 * ($inline$ and $$display$$) and clickable [Page X] references.
 */
export const MathText: React.FC<MathTextProps> = ({ text, onPageClick, className = '' }) => {
  const renderInline = (line: string, keyPrefix: string) => {
    // Split on display math, inline math, bold, inline code, and [Page N]
    const tokens = line.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$|\*\*[^*]+\*\*|`[^`]+`|\[Page\s+\d+\])/g);
    return tokens.map((tok, i) => {
      const k = `${keyPrefix}-${i}`;
      if (tok.startsWith('$$') && tok.endsWith('$$')) {
        return (
          <span
            key={k}
            className="block my-2 overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: renderLatex(tok.slice(2, -2), true) }}
          />
        );
      }
      if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
        return (
          <span
            key={k}
            dangerouslySetInnerHTML={{ __html: renderLatex(tok.slice(1, -1), false) }}
          />
        );
      }
      if (tok.startsWith('**') && tok.endsWith('**')) {
        return (
          <strong key={k} className="font-semibold text-ink">
            {tok.slice(2, -2)}
          </strong>
        );
      }
      if (tok.startsWith('`') && tok.endsWith('`')) {
        return (
          <code key={k} className="font-mono text-[0.9em] px-1 py-0.5 rounded bg-surface-secondary text-ink">
            {tok.slice(1, -1)}
          </code>
        );
      }
      const pageMatch = tok.match(/^\[Page\s+(\d+)\]$/);
      if (pageMatch && onPageClick) {
        const pNum = Number(pageMatch[1]);
        return (
          <button
            key={k}
            type="button"
            onClick={() => onPageClick(pNum)}
            className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded bg-pastel-sky-soft text-pastel-sky-ink font-mono text-[11px] font-medium hover:opacity-80 transition-opacity"
          >
            p.{pNum}
          </button>
        );
      }
      return <React.Fragment key={k}>{tok}</React.Fragment>;
    });
  };

  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return (
    <div className={`space-y-1.5 leading-relaxed ${className}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-display font-semibold text-xs text-ink pt-1.5">
              {renderInline(trimmed.slice(4), `h3-${idx}`)}
            </h4>
          );
        }
        if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
          return (
            <h3 key={idx} className="font-display font-bold text-sm text-ink pt-2">
              {renderInline(trimmed.replace(/^#{1,2}\s+/, ''), `h2-${idx}`)}
            </h3>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote key={idx} className="border-l-2 border-pastel-lavender pl-3 italic text-ink-muted">
              {renderInline(trimmed.slice(2), `bq-${idx}`)}
            </blockquote>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="text-ink-muted select-none">•</span>
              <span className="flex-1">{renderInline(trimmed.replace(/^[-*•]\s+/, ''), `li-${idx}`)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line, `p-${idx}`)}</p>;
      })}
    </div>
  );
};
