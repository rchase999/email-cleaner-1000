import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { Badge } from '../common/Badge';
import { BellOff } from 'lucide-react';
import { useEmailStore } from '../../stores/emailStore';
import { CATEGORY_COLORS } from '@shared/constants';

export function UnsubscribePage() {
  const analytics = useEmailStore((s) => s.analytics);
  const emails = useEmailStore((s) => s.emails);

  if (!analytics) return <EmptyState icon={<BellOff className="w-12 h-12" />} title="No scan data" description="Scan your mailbox first." />;

  const subsMap = new Map<string, { name: string; email: string; domain: string; count: number; sizeBytes: number; category: string }>();
  for (const e of emails) {
    if (!e.unsubscribe) continue;
    const key = e.from.email.toLowerCase();
    if (!subsMap.has(key)) subsMap.set(key, { name: e.from.name, email: e.from.email, domain: e.from.domain, count: 0, sizeBytes: 0, category: e.category });
    const s = subsMap.get(key)!;
    s.count++;
    s.sizeBytes += e.sizeBytes;
  }
  const subs = Array.from(subsMap.values()).sort((a, b) => b.count - a.count);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div><h1 className="text-2xl font-bold text-text-primary">Subscription Manager</h1>
        <p className="text-sm text-text-secondary mt-1">{subs.length} subscriptions detected</p></div>
      <div className="space-y-2">
        {subs.slice(0, 50).map((sub) => (
          <Card key={sub.email} padding={false} className="hover:bg-bg-hover transition-colors">
            <div className="flex items-center gap-4 px-4 py-3">
              <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center text-sm font-bold text-accent flex-shrink-0">{(sub.name || sub.email)[0]?.toUpperCase()}</div>
              <div className="flex-1 min-w-0"><p className="text-sm font-medium text-text-primary truncate">{sub.name || sub.email}</p><p className="text-xs text-text-tertiary truncate">{sub.email}</p></div>
              <Badge color={CATEGORY_COLORS[sub.category]}>{sub.category}</Badge>
              <div className="text-right"><p className="text-sm font-semibold text-text-primary">{sub.count.toLocaleString()}</p><p className="text-xs text-text-tertiary">emails</p></div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
