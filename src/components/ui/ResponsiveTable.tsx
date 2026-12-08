import React from 'react';

export interface ColumnDef<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
}

export function ResponsiveTable<T>({
  data,
  columns,
  rowKey,
}: {
  data: T[];
  columns: ColumnDef<T>[];
  rowKey: (item: T) => string;
}) {
  return (
    <div>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-[#E5E0D5] bg-white md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5E0D5] bg-[#F6EBD3]/45 text-xs font-bold uppercase tracking-wide text-[#12372A]">
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-3.5">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D5]">
            {data.map((item) => (
              <tr key={rowKey(item)} className="hover:bg-[#FBF9F4]">
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3.5 align-top text-[#1E2420]">
                    {col.render(item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked cards */}
      <div className="space-y-3 md:hidden">
        {data.map((item) => (
          <div key={rowKey(item)} className="card-surface space-y-2 p-4">
            {columns.map((col) => (
              <div key={col.key} className="flex items-start justify-between gap-3 text-sm">
                <span className="font-semibold text-[#555F59]">{col.header}</span>
                <div className="text-right text-[#1E2420]">{col.render(item)}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
