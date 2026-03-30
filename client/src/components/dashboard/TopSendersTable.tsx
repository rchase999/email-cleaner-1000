import { useState } from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Input } from '../common/Input';
import { CATEGORY_COLORS } from '@shared/constants';
import type { SenderStats } from '@shared/types';
import { Search, ArrowUpDown } from 'lucide-react';

export function TopSendersTable({ senders }: { senders: SenderStats[] }) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'count' | 'totalSizeBytes'>('count');
  const [page, setPage] = useState(0);
  const perPage = 10;

  const filtered = senders.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => b[sortBy] - a[sortBy]);

  const paged = filtered.slice(page * perPage, (page + 1) * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);

  function formatSize(bytes: number) {
    if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
    return `${(bytes / 1024).toFixed(0)} KB`;
  }

  return (
    <Card padding={false}>
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold text-text-primary">Top Senders</h3>
          <button onClick={() => setSortBy(sortBy === 'count' ? 'totalSizeBytes' : 'count')} className="text-xs text-text-tertiary hover:text-text-primary flex items-center gap-1">
            <ArrowUpDown className="w-3 h-3" /> Sort by {sortBy === 'count' ? 'size' : 'count'}
          </button>
        </div>
        <Input placeholder="Search senders..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} icon={<Search className="w-4 h-4" />} />
      </div>
      <div className="divide-y divide-border">
        {paged.map((s, i) => (
          <div key={s.email} className="flex items-center gap-3 px-4 py-3 hover:bg-bg-hover transition-colors cursor-pointer">
            <span className="text-xs text-text-tertiary w-6 text-right">{page * perPage + i + 1}</span>
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-xs font-bold text-accent flex-shrink-0">
              {(s.name || s.email)[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">{s.name || s.email}</p>
              <p className="text-xs text-text-tertiary truncate">{s.email}</p>
            </div>
            <Badge color={CATEGORY_COLORS[s.category]}>{s.category}</Badge>
            <div className="text-right flex-shrink-0">
              <p className="text-sm font-semibold text-text-primary">{s.count.toLocaleString()}</p>
              <p className="text-xs text-text-tertiary">{formatSize(s.totalSizeBytes)}</p>
            </div>
          </div>
        ))}
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0} className="text-sm text-accent disabled:text-text-disabled">Previous</button>
          <span className="text-xs text-text-tertiary">Page {page + 1} of {totalPages}</span>
          <button onClick={() => setPage(Math.min(totalPages - 1, page + 1))} disabled={page >= totalPages - 1} className="text-sm text-accent disabled:text-text-disabled">Next</button>
        </div>
      )}
    </Card>
  );
}
