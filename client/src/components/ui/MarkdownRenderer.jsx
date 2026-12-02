import React from 'react';

export function MarkdownRenderer({ content = '' }) {
  if (!content) return null;

  const blocks = content.split(/```([\s\S]*?)```/g);

  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-zinc-300">
      {blocks.map((block, idx) => {
        if (idx % 2 === 1) {
          const lines = block.split('\n');
          const codeBody = lines.slice(lines[0]?.match(/^[a-zA-Z]+$/) ? 1 : 0).join('\n');
          return (
            <pre
              key={idx}
              className="p-4 rounded-xl bg-slate-950 text-emerald-300 text-xs font-mono overflow-x-auto border border-zinc-800"
            >
              <code>{codeBody}</code>
            </pre>
          );
        }

        return block.split('\n').map((line, lineIdx) => {
          const trimmed = line.trim();
          if (!trimmed) return null;
          if (trimmed.startsWith('### ')) {
            return (
              <h3 key={`${idx}-${lineIdx}`} className="text-base font-semibold text-slate-900 dark:text-zinc-100 pt-2">
                {renderInline(trimmed.slice(4))}
              </h3>
            );
          }
          if (trimmed.startsWith('## ')) {
            return (
              <h2 key={`${idx}-${lineIdx}`} className="text-lg font-bold text-slate-900 dark:text-zinc-100 pt-2">
                {renderInline(trimmed.slice(3))}
              </h2>
            );
          }
          if (trimmed.startsWith('# ')) {
            return (
              <h1 key={`${idx}-${lineIdx}`} className="text-xl font-bold text-slate-900 dark:text-zinc-100 pt-1">
                {renderInline(trimmed.slice(2))}
              </h1>
            );
          }
          if (trimmed.startsWith('- ') || trimmed.match(/^\d+\.\s/)) {
            const text = trimmed.startsWith('- ') ? trimmed.slice(2) : trimmed.replace(/^\d+\.\s/, '');
            return (
              <div key={`${idx}-${lineIdx}`} className="flex items-start gap-2 pl-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                <span>{renderInline(text)}</span>
              </div>
            );
          }
          return <p key={`${idx}-${lineIdx}`}>{renderInline(trimmed)}</p>;
        });
      })}
    </div>
  );
}

function renderInline(text) {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-zinc-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-indigo-600 dark:text-indigo-300 text-xs font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
