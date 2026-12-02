import React from 'react';
import { EmptyState } from './EmptyState';

export function DataTable({ columns, data, keyField = '_id', emptyTitle = 'No records found', emptyDescription = '' }) {
  if (!data || data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900">
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
          {data.map((row) => (
            <tr key={row[keyField]} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3.5 text-sm text-slate-700 dark:text-zinc-300">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
