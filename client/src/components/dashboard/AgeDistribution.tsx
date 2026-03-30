import { Card } from '../common/Card';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, Line, ComposedChart } from 'recharts';
import type { AgeBucket } from '@shared/types';

export function AgeDistribution({ buckets }: { buckets: AgeBucket[] }) {
  return (
    <Card>
      <h3 className="text-base font-semibold text-text-primary mb-4">Email Age Distribution</h3>
      <ResponsiveContainer width="100%" height={250}>
        <ComposedChart data={buckets} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <defs>
            <linearGradient id="ageGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-accent-primary)" stopOpacity={0.5} />
              <stop offset="95%" stopColor="var(--color-accent-primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }} />
          <YAxis yAxisId="left" tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }} unit="%" />
          <Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)', borderRadius: 8, color: 'var(--color-text-primary)' }} />
          <Area yAxisId="left" type="monotone" dataKey="count" stroke="var(--color-accent-primary)" fill="url(#ageGrad)" />
          <Line yAxisId="right" type="monotone" dataKey="cumulativePercent" stroke="#fff" strokeDasharray="5 5" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
      {buckets.length > 0 && (
        <p className="mt-3 text-xs text-text-tertiary text-center">
          Deleting emails older than 1 year would remove {buckets.filter(b => b.minDays > 365).reduce((s, b) => s + b.count, 0).toLocaleString()} emails ({Math.round(buckets.filter(b => b.minDays > 365).reduce((s, b) => s + b.percentOfTotal, 0))}% of total).
        </p>
      )}
    </Card>
  );
}
