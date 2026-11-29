import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from './Button';
import { EmptyState } from './Misc';
import { useI18n } from '../../i18n/I18nProvider';

/**
 * columns: [{ key, header, render?(row) }]
 * searchText(row) -> string used by the search box (optional; hides box if omitted)
 */
export function DataTable({ columns, rows, pageSize = 10, searchText, emptyTitle, emptyDescription }) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchText) return rows;
    return rows.filter((r) => searchText(r).toLowerCase().includes(q));
  }, [rows, query, searchText]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const slice = filtered.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div className="space-y-3">
      {searchText && (
        <div className="relative max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t('common.search')}
            className="h-10 w-full rounded-lg border border-line bg-card pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      )}
      {filtered.length === 0 ? (
        <EmptyState title={emptyTitle || t('common.noData')} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-muted">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className="px-3 py-2 font-medium">
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slice.map((row, i) => (
                <tr key={row.id ?? i} className="border-t border-line">
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-2">
                      {c.render ? c.render(row) : row[c.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted">
          <span>{t('common.page', { page: current, pages })}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={current === 1} onClick={() => setPage(current - 1)}>
              {t('common.previous')}
            </Button>
            <Button size="sm" variant="outline" disabled={current === pages} onClick={() => setPage(current + 1)}>
              {t('common.next')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
