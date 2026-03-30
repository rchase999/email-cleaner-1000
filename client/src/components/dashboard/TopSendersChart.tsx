import { Card } from '../common/Card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { CATEGORY_COLORS } from '@shared/constants';
import type { SenderStats } from '@shared/types';

export function TopSendersChart({ senders }: { senders: SenderStats[] }) {
  const data = senders.map((s) => ({
    name: s.name || s.email.split('@')[0],
    count: s.count,
    category: s.category,
  }));

  return (
    <Card>
      <h3 className="text-base font-semibold text-text-primary mb-4">Top Senders</h3>
      <ResponsiveContainer width="100%" height={Math.max(300, data.length * 28)}>
        <BarChart data={data} layout="vertical" margin={{ left: 80, right: 20, top: 5, bottom: 5 }}>
          <XAxis type="number" tick={{ fill: 'var(--color-text-tertiary)', fontSize: 12 }} />
          <YAxis type="category" dataKey="name" tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }} width={80} />
          <Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)', borderRadius: 8, color: 'var(--color-text-primary)' }} />
          <Bar dataKey="count" radius={[0, 4, 4, 0]}>
            {data.map((d, i) => <Cell key={i} fill={CATEGORY_COLORS[d.category] || 'var(--color-accent-primary)'} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
